import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError, handleApiError, isApiResponse, requireUser } from "@/lib/api";
import { auditRepo, hrLeavesRepo, usersRepo } from "@/lib/db/repositories";
import {
  canApproveLeaveRequest,
  canApproveStaffingRequests,
  controlsDepartment,
  getRoleRank,
  isGlobalController,
} from "@/lib/rbac";

const createLeaveSchema = z.object({
  leaveType: z.enum(["ANNUAL", "SICK", "CASUAL", "PARENTAL", "WFH"]),
  startDate: z.string().min(4),
  endDate: z.string().min(4),
  days: z.number().int().min(1).max(180),
  reason: z.string().min(2).max(1000),
});

const patchLeaveSchema = z.object({
  id: z.string().min(1),
  action: z.enum(["APPROVE", "REJECT"]),
  reviewNotes: z.string().max(1000).optional().default(""),
});

export async function GET() {
  const actor = await requireUser();
  if (isApiResponse(actor)) return actor;

  const isHR = canApproveStaffingRequests(actor);
  const isMgr = getRoleRank(actor.systemRole) >= getRoleRank("MANAGER");

  const [leaves, users] = await Promise.all([
    hrLeavesRepo.list(),
    usersRepo.listAll(),
  ]);
  const userMap = new Map(users.map((u) => [u.id, u]));

  const visible = leaves.filter((l) => {
    if (isGlobalController(actor) || isHR) return true;
    if (isMgr && (controlsDepartment(actor, l.departmentCode) || l.departmentCode === actor.departmentCode)) {
      return true;
    }
    return l.userId === actor.id;
  });

  return NextResponse.json(
    visible.map((l) => ({
      ...l,
      employeeName: userMap.get(l.userId)?.name ?? l.employeeId,
      position: userMap.get(l.userId)?.position ?? "",
      reviewedByName: l.reviewedById ? userMap.get(l.reviewedById)?.name ?? null : null,
    }))
  );
}

export async function POST(req: Request) {
  try {
    const actor = await requireUser();
    if (isApiResponse(actor)) return actor;

    const body = createLeaveSchema.parse(await req.json());
    const created = await hrLeavesRepo.create({
      employeeId: actor.employeeId,
      userId: actor.id,
      departmentCode: actor.departmentCode,
      leaveType: body.leaveType,
      startDate: body.startDate,
      endDate: body.endDate,
      days: body.days,
      reason: body.reason,
    });

    await auditRepo.log({
      action: "HR_LEAVE_APPLIED",
      entity: "LEAVE",
      entityId: created.id,
      departmentCode: actor.departmentCode,
      metadata: { leaveType: created.leaveType, days: created.days },
      userId: actor.id,
      actorName: actor.name,
      actorRole: actor.systemRole,
    });

    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: Request) {
  try {
    const actor = await requireUser();
    if (isApiResponse(actor)) return actor;

    const body = patchLeaveSchema.parse(await req.json());
    const leave = await hrLeavesRepo.findById(body.id);
    if (!leave) return apiError("Leave request not found", 404);

    if (!canApproveLeaveRequest(actor, leave.departmentCode, leave.userId)) {
      return apiError("Forbidden: only your Manager+, HR Senior+, CEO, or Admin can review this leave", 403);
    }

    const nextStatus = body.action === "APPROVE" ? "APPROVED" : "REJECTED";
    const updated = await hrLeavesRepo.update(body.id, {
      status: nextStatus,
      reviewedById: actor.id,
      reviewNotes: body.reviewNotes || `${nextStatus} by ${actor.name}`,
    });

    await auditRepo.log({
      action: `HR_LEAVE_${nextStatus}`,
      entity: "LEAVE",
      entityId: body.id,
      departmentCode: leave.departmentCode,
      metadata: { employeeId: leave.employeeId, status: nextStatus },
      userId: actor.id,
      actorName: actor.name,
      actorRole: actor.systemRole,
    });

    return NextResponse.json(updated);
  } catch (error) {
    return handleApiError(error);
  }
}
