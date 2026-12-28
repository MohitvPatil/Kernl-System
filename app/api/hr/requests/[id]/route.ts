import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError, handleApiError, isApiResponse, requireUser } from "@/lib/api";
import {
  assignEmployeeToProjectTeam,
  auditRepo,
  projectsRepo,
  removeEmployeeFromProjectTeam,
  staffingRequestsRepo,
  usersRepo,
} from "@/lib/db/repositories";
import { canApproveStaffingRequests } from "@/lib/rbac";
import { SYSTEM_ROLE_VALUES } from "@/lib/validations";

type Ctx = { params: Promise<{ id: string }> };

const actionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("REJECT"),
    reviewNotes: z.string().max(1000).optional().default(""),
  }),
  z.object({
    action: z.literal("APPROVE_TRANSFER"),
    reviewNotes: z.string().max(1000).optional().default(""),
  }),
  z.object({
    action: z.literal("FULFILL_NEW_HIRE"),
    reviewNotes: z.string().max(1000).optional().default(""),
    assignImmediately: z.boolean().optional().default(true),
    hire: z.object({
      employeeId: z.string().min(3).max(32),
      name: z.string().min(2).max(160),
      email: z.string().email(),
      password: z.string().min(8).optional(),
      systemRole: z.enum(SYSTEM_ROLE_VALUES),
      departmentCode: z.string().min(2).max(32).default("IT"),
      position: z.string().min(2).max(160),
      salary: z.string().max(64).optional().default("₹12,00,000"),
      phone: z.string().max(40).optional().default("+91 98200 00000"),
      address: z.string().max(500).optional().default("Corporate HQ"),
    }),
  }),
]);

export async function PATCH(req: Request, ctx: Ctx) {
  try {
    const actor = await requireUser();
    if (isApiResponse(actor)) return actor;

    if (!canApproveStaffingRequests(actor)) {
      return apiError(
        "Forbidden: only HR Senior, HR Manager, HR Director, CHRO, CEO, or System Admin can approve staffing requests",
        403
      );
    }

    const { id } = await ctx.params;
    const request = await staffingRequestsRepo.findById(id);
    if (!request) return apiError("Staffing request not found", 404);
    if (request.status === "COMPLETED" || request.status === "REJECTED") {
      return apiError(`Request is already ${request.status}`, 400);
    }

    const body = actionSchema.parse(await req.json());
    const project = await projectsRepo.findById(request.targetProjectId);
    if (!project) return apiError("Target project no longer exists", 404);

    if (body.action === "REJECT") {
      const updated = await staffingRequestsRepo.update(id, {
        status: "REJECTED",
        reviewedById: actor.id,
        reviewNotes: body.reviewNotes,
      });

      await auditRepo.log({
        action: "HR_STAFFING_REQUEST_REJECTED",
        entity: "STAFFING_REQUEST",
        entityId: id,
        departmentCode: request.departmentCode,
        metadata: { reviewNotes: body.reviewNotes },
        userId: actor.id,
        actorName: actor.name,
        actorRole: actor.systemRole,
      });

      return NextResponse.json(updated);
    }

    if (body.action === "APPROVE_TRANSFER") {
      if (request.type !== "TRANSFER" || !request.targetUserId) {
        return apiError("Invalid transfer request", 400);
      }
      const targetUser = await usersRepo.findById(request.targetUserId);
      if (!targetUser) return apiError("Employee to transfer not found", 404);

      if (targetUser.currentProjectId && targetUser.currentProjectId !== project.id) {
        await removeEmployeeFromProjectTeam({
          userId: targetUser.id,
          projectId: targetUser.currentProjectId,
          removedBy: actor.id,
        });
      }

      await assignEmployeeToProjectTeam({
        userId: targetUser.id,
        projectId: project.id,
        projectTitle: project.title,
        role: targetUser.systemRole,
        position: request.requestedPosition,
      });

      const updated = await staffingRequestsRepo.update(id, {
        status: "COMPLETED",
        reviewedById: actor.id,
        reviewNotes: body.reviewNotes || "Transfer approved and executed by HR",
        fulfilledUserId: targetUser.id,
      });

      await auditRepo.log({
        action: "HR_TRANSFER_APPROVED",
        entity: "STAFFING_REQUEST",
        entityId: id,
        departmentCode: request.departmentCode,
        metadata: {
          employeeId: targetUser.employeeId,
          targetProjectId: project.id,
          position: request.requestedPosition,
        },
        userId: actor.id,
        actorName: actor.name,
        actorRole: actor.systemRole,
      });

      return NextResponse.json(updated);
    }

    // FULFILL_NEW_HIRE
    if (request.type !== "NEW_HIRE") {
      return apiError("Request is not a NEW_HIRE request", 400);
    }

    const passwordHash = body.hire.password
      ? await bcrypt.hash(body.hire.password, 10)
      : null;

    const newEmployee = await usersRepo.create({
      employeeId: body.hire.employeeId,
      name: body.hire.name,
      email: body.hire.email,
      passwordHash,
      imageUrl: null,
      systemRole: body.hire.systemRole,
      departmentCode: body.hire.departmentCode.toUpperCase(),
      managedDepartments: [],
      position: body.hire.position,
      availability: "Available",
      phone: body.hire.phone,
      address: body.hire.address,
      salary: body.hire.salary,
      joinedDate: new Date().toISOString().slice(0, 10),
      reportsToId: request.requestedById,
      status: passwordHash ? "ACTIVE" : "INVITED",
      emailVerifiedAt: passwordHash ? new Date().toISOString() : null,
    });

    if (body.assignImmediately) {
      await assignEmployeeToProjectTeam({
        userId: newEmployee.id,
        projectId: project.id,
        projectTitle: project.title,
        role: newEmployee.systemRole,
        position: request.requestedPosition || newEmployee.position,
      });
    }

    const updated = await staffingRequestsRepo.update(id, {
      status: "COMPLETED",
      reviewedById: actor.id,
      reviewNotes: body.reviewNotes || "New hire onboarded by HR",
      fulfilledUserId: newEmployee.id,
    });

    await auditRepo.log({
      action: "HR_NEW_HIRE_FULFILLED",
      entity: "STAFFING_REQUEST",
      entityId: id,
      departmentCode: newEmployee.departmentCode,
      metadata: {
        newEmployeeId: newEmployee.employeeId,
        targetProjectId: project.id,
        assignedImmediately: body.assignImmediately,
      },
      userId: actor.id,
      actorName: actor.name,
      actorRole: actor.systemRole,
    });

    return NextResponse.json({ request: updated, employee: newEmployee });
  } catch (error) {
    return handleApiError(error);
  }
}
