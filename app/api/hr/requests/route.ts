import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError, handleApiError, isApiResponse, requireUser } from "@/lib/api";
import {
  auditRepo,
  projectsRepo,
  staffingRequestsRepo,
  usersRepo,
} from "@/lib/db/repositories";
import {
  canApproveStaffingRequests,
  canRequestStaffingFromHR,
} from "@/lib/rbac";
import { SYSTEM_ROLE_VALUES } from "@/lib/validations";

const createRequestSchema = z.object({
  type: z.enum(["NEW_HIRE", "TRANSFER"]),
  targetProjectId: z.string().min(1),
  targetUserId: z.string().optional().nullable(),
  requestedRole: z.enum(SYSTEM_ROLE_VALUES).default("MID"),
  requestedPosition: z.string().min(2).max(160),
  skills: z.string().max(500).optional().default(""),
  notes: z.string().max(2000).optional().default(""),
});

export async function GET() {
  const actor = await requireUser();
  if (isApiResponse(actor)) return actor;

  const isHRApprover = canApproveStaffingRequests(actor);
  const canRequest = canRequestStaffingFromHR(actor);

  if (!isHRApprover && !canRequest) {
    return apiError("Forbidden: staffing requests are accessible to Managers+ and HR", 403);
  }

  const [requests, users, projects] = await Promise.all([
    staffingRequestsRepo.list(),
    usersRepo.listAll(),
    projectsRepo.list(),
  ]);

  const userMap = new Map(users.map((u) => [u.id, u]));
  const projectMap = new Map(projects.map((p) => [p.id, p]));

  const visible = requests.filter((r) => {
    if (isHRApprover) return true;
    return r.requestedById === actor.id || r.departmentCode === actor.departmentCode;
  });

  const enriched = visible.map((r) => {
    const reqBy = userMap.get(r.requestedById);
    const targetUser = r.targetUserId ? userMap.get(r.targetUserId) : null;
    const revBy = r.reviewedById ? userMap.get(r.reviewedById) : null;
    const fulUser = r.fulfilledUserId ? userMap.get(r.fulfilledUserId) : null;
    const proj = projectMap.get(r.targetProjectId);

    return {
      ...r,
      targetProjectTitle: proj?.title ?? r.targetProjectId,
      requestedBy: reqBy
        ? { id: reqBy.id, name: reqBy.name, position: reqBy.position, departmentCode: reqBy.departmentCode }
        : null,
      targetUser: targetUser
        ? {
            id: targetUser.id,
            employeeId: targetUser.employeeId,
            name: targetUser.name,
            position: targetUser.position,
            departmentCode: targetUser.departmentCode,
            teamStatus: targetUser.teamStatus,
            currentProjectId: targetUser.currentProjectId,
          }
        : null,
      reviewedBy: revBy ? { id: revBy.id, name: revBy.name } : null,
      fulfilledUser: fulUser
        ? { id: fulUser.id, employeeId: fulUser.employeeId, name: fulUser.name }
        : null,
    };
  });

  return NextResponse.json(enriched);
}

export async function POST(req: Request) {
  try {
    const actor = await requireUser();
    if (isApiResponse(actor)) return actor;

    if (!canRequestStaffingFromHR(actor)) {
      return apiError("Forbidden: only Project Managers, Directors, CXOs, CEO, or Admin can request staffing from HR", 403);
    }

    const body = createRequestSchema.parse(await req.json());
    const project = await projectsRepo.findById(body.targetProjectId);
    if (!project) return apiError("Target project not found", 404);

    if (body.type === "TRANSFER") {
      if (!body.targetUserId) {
        return apiError("targetUserId is required for a cross-team transfer request", 400);
      }
      const targetUser = await usersRepo.findById(body.targetUserId);
      if (!targetUser) return apiError("Target employee not found", 404);
    }

    const created = await staffingRequestsRepo.create({
      type: body.type,
      requestedById: actor.id,
      targetProjectId: project.id,
      departmentCode: project.departmentCode,
      targetUserId: body.type === "TRANSFER" ? body.targetUserId ?? null : null,
      requestedRole: body.requestedRole,
      requestedPosition: body.requestedPosition,
      skills: body.skills,
      notes: body.notes,
    });

    await auditRepo.log({
      action: "HR_STAFFING_REQUEST_CREATED",
      entity: "STAFFING_REQUEST",
      entityId: created.id,
      departmentCode: project.departmentCode,
      metadata: {
        type: created.type,
        targetProjectId: project.id,
        requestedPosition: created.requestedPosition,
      },
      userId: actor.id,
      actorName: actor.name,
      actorRole: actor.systemRole,
    });

    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
