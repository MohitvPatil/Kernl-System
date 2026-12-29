import { NextResponse } from "next/server";
import { apiError, handleApiError, isApiResponse, requireUser } from "@/lib/api";
import {
  adminAssetsRepo,
  adminTicketsRepo,
  auditRepo,
  departmentsRepo,
  employeePositionsRepo,
  positionsRepo,
  refreshTokensRepo,
  removeEmployeeFromProjectTeam,
  usersRepo,
} from "@/lib/db/repositories";
import { syncUserRoleToPosition } from "@/src/modules/positions/service";
import {
  canManageEmployee,
  controlsDepartment,
  getAssignableRoles,
  getRoleRank,
  isGlobalController,
} from "@/lib/rbac";
import { employeeUpdateSchema } from "@/lib/validations";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, ctx: Ctx) {
  try {
    const actor = await requireUser();
    if (isApiResponse(actor)) return actor;

    const { id } = await ctx.params;
    const target = await usersRepo.findById(id);
    if (!target) return apiError("Employee not found", 404);

    if (!canManageEmployee(actor, target)) {
      return apiError(
        "Forbidden: you do not have permission to modify this employee's access or profile",
        403
      );
    }

    const body = employeeUpdateSchema.parse(await req.json());

    let matchedPos = null;
    if (body.position !== undefined) {
      const allPositions = await positionsRepo.list();
      matchedPos =
        allPositions.find(
          (p) => p.active && p.title.trim().toLowerCase() === body.position!.trim().toLowerCase()
        ) ?? null;
    }

    const resolvedRole = matchedPos
      ? matchedPos.defaultSystemRole
      : (body.systemRole ?? target.systemRole);

    if (
      (target.systemRole === "CEO" && resolvedRole === "ADMIN") ||
      (target.systemRole === "ADMIN" && resolvedRole === "CEO")
    ) {
      return apiError("Forbidden: CEO and System Admin are mutually exclusive roles", 403);
    }

    if (resolvedRole !== target.systemRole) {
      const assignable = getAssignableRoles(actor);
      if (!assignable.includes(resolvedRole)) {
        return apiError(
          `Forbidden: your role (${actor.systemRole}) cannot assign role '${resolvedRole}'`,
          403
        );
      }
    }

    if (body.departmentCode && body.departmentCode !== target.departmentCode) {
      const nextDept = body.departmentCode.toUpperCase();
      const dept = await departmentsRepo.findByCode(nextDept);
      if (!dept) return apiError(`Department '${nextDept}' does not exist`, 400);

      if (!isGlobalController(actor) && !controlsDepartment(actor, nextDept)) {
        return apiError(
          `Forbidden: you cannot transfer employees into department '${nextDept}'`,
          403
        );
      }
    }

    if (body.managedDepartments !== undefined && !isGlobalController(actor)) {
      return apiError(
        "Forbidden: only System Admin or CEO can change CXO department ownership",
        403
      );
    }

    if (body.salary !== undefined) {
      const canEditComp =
        isGlobalController(actor) ||
        controlsDepartment(actor, target.departmentCode) ||
        (actor.departmentCode === "HR" && getRoleRank(actor.systemRole) >= getRoleRank("SENIOR")) ||
        (actor.departmentCode === "FINANCE" && getRoleRank(actor.systemRole) >= getRoleRank("SENIOR"));
      if (!canEditComp) {
        return apiError("Forbidden: insufficient privileges to update compensation", 403);
      }
    }

    const nextRole = resolvedRole;
    const nextManaged =
      body.managedDepartments !== undefined
        ? body.managedDepartments
        : nextRole === "ADMIN" || nextRole === "CEO"
          ? ["*"]
          : nextRole === "CXO"
            ? target.managedDepartments.length
              ? target.managedDepartments
              : [body.departmentCode?.toUpperCase() ?? target.departmentCode]
            : [];

    const updated = await usersRepo.update(target.id, {
      ...(matchedPos || body.systemRole !== undefined ? { systemRole: resolvedRole } : {}),
      ...(body.departmentCode !== undefined
        ? { departmentCode: body.departmentCode.toUpperCase() }
        : {}),
      managedDepartments: nextManaged,
      ...(body.position !== undefined ? { position: matchedPos ? matchedPos.title : body.position } : {}),
      ...(matchedPos ? { positionId: matchedPos.id } : {}),
      ...(body.availability !== undefined ? { availability: body.availability } : {}),
      ...(body.phone !== undefined ? { phone: body.phone } : {}),
      ...(body.address !== undefined ? { address: body.address } : {}),
      ...(body.salary !== undefined ? { salary: body.salary } : {}),
      ...(body.reportsToId !== undefined ? { reportsToId: body.reportsToId } : {}),
      ...(body.status !== undefined ? { status: body.status } : {}),
    });

    if (!updated) return apiError("Employee not found", 404);

    if (matchedPos) {
      await syncUserRoleToPosition(actor, updated.id, matchedPos, {
        departmentCode: body.departmentCode?.toUpperCase() ?? updated.departmentCode,
      });
      const now = new Date().toISOString();
      const history = await employeePositionsRepo.list();
      for (const ep of history) {
        if (ep.userId === updated.id && ep.isPrimary && ep.effectiveTo === null) {
          await employeePositionsRepo.update(ep.id, { effectiveTo: now });
        }
      }
      await employeePositionsRepo.create({
        userId: updated.id,
        positionId: matchedPos.id,
        positionTitle: matchedPos.title,
        departmentCode: updated.departmentCode,
        branchId: updated.branchId ?? null,
        divisionId: null,
        teamId: null,
        isPrimary: true,
        effectiveFrom: now,
        effectiveTo: null,
        assignedById: actor.id,
        changeReason: "Position updated via employee management",
      });
    }

    if (body.status === "SUSPENDED" || body.status === "OFFBOARDED") {
      await refreshTokensRepo.revokeAllForUser(target.id);
    }

    await auditRepo.log({
      action:
        body.status === "SUSPENDED" && target.status !== "SUSPENDED"
          ? "EMPLOYEE_SUSPENDED"
          : "EMPLOYEE_ACCESS_UPDATED",
      entity: "USER",
      entityId: updated.id,
      departmentCode: updated.departmentCode,
      metadata: {
        previousRole: target.systemRole,
        newRole: updated.systemRole,
        previousDept: target.departmentCode,
        newDept: updated.departmentCode,
        managedDepartments: updated.managedDepartments,
        status: updated.status,
      },
      userId: actor.id,
      actorName: actor.name,
      actorRole: actor.systemRole,
    });

    return NextResponse.json({
      id: updated.id,
      employeeId: updated.employeeId,
      name: updated.name,
      email: updated.email,
      systemRole: updated.systemRole,
      role: updated.systemRole,
      departmentCode: updated.departmentCode,
      managedDepartments: updated.managedDepartments,
      position: updated.position,
      status: updated.status,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(_req: Request, ctx: Ctx) {
  const actor = await requireUser();
  if (isApiResponse(actor)) return actor;

  const { id } = await ctx.params;
  if (actor.id === id) {
    return apiError("You cannot offboard your own account", 400);
  }

  const target = await usersRepo.findById(id);
  if (!target) return apiError("Employee not found", 404);

  if (!canManageEmployee(actor, target)) {
    return apiError("Forbidden: insufficient privileges to remove this employee", 403);
  }

  if (target.currentProjectId) {
    await removeEmployeeFromProjectTeam({
      userId: id,
      projectId: target.currentProjectId,
      removedBy: actor.id,
    });
  }

  await usersRepo.softDelete(id);

  // Auto-create an Admin Ops OFFBOARDING ticket to reclaim devices/badges & revoke SSO/VPN
  const [assets, tickets] = await Promise.all([
    adminAssetsRepo.list(),
    adminTicketsRepo.list(),
  ]);
  const assignedAssets = assets.filter((a) => a.assignedToId === id);
  const ticketNumber = `ADM-2026-${String(tickets.length + 43).padStart(3, "0")}`;
  const assetSummary = assignedAssets.length
    ? `Reclaim assigned assets: ${assignedAssets.map((a) => `${a.assetTag} (${a.name})`).join(", ")}.`
    : "No tracked hardware assets assigned; revoke SSO, VPN, and physical badge access.";

  const offboardTicket = await adminTicketsRepo.create({
    ticketNumber,
    title: `Offboarding Clearance: ${target.name} (${target.employeeId})`,
    category: "OFFBOARDING",
    priority: "HIGH",
    status: "OPEN",
    requesterId: actor.id,
    assignedToId: null,
    departmentCode: target.departmentCode,
    description: `${assetSummary} Triggered automatically on employee offboarding.`,
    resolutionNotes: null,
    resolvedAt: null,
  });

  await auditRepo.log({
    action: "EMPLOYEE_OFFBOARDED",
    entity: "USER",
    entityId: id,
    departmentCode: target.departmentCode,
    metadata: {
      employeeId: target.employeeId,
      name: target.name,
      offboardingTicket: offboardTicket.ticketNumber,
      assetsToReclaim: assignedAssets.map((a) => a.assetTag),
    },
    userId: actor.id,
    actorName: actor.name,
    actorRole: actor.systemRole,
  });

  return NextResponse.json({
    message: "Employee offboarded successfully",
    offboardingTicketNumber: offboardTicket.ticketNumber,
  });
}
