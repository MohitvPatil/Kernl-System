import {
  auditRepo,
  employeePositionsRepo,
  positionsRepo,
  reportingRelationshipsRepo,
  roleAssignmentsRepo,
  rolesEntityRepo,
  userRolesRepo,
  usersRepo,
} from "@/lib/db/repositories";
import type { PositionRecord, SystemRole } from "@/lib/org-types";
import { AppError } from "@/src/common/errors/AppError";
import type { AuthContext } from "@/src/middleware/authContext";
import { assertAuthorized } from "@/src/middleware/policyGuard";

const ROLE_ID_BY_SYSTEM: Record<SystemRole, string> = {
  ADMIN: "rol-super-admin",
  CEO: "rol-ceo",
  CXO: "rol-cxo",
  DIRECTOR: "rol-dept-head",
  AUDITOR: "rol-auditor",
  SENIOR_MANAGER: "rol-sr-mgr",
  MANAGER: "rol-mgr",
  TEAM_LEAD: "rol-tl",
  SENIOR: "rol-senior",
  MID: "rol-emp",
  JUNIOR: "rol-emp",
  INTERN: "rol-intern",
};

export async function syncUserRoleToPosition(
  actor: { id: string; name: string; systemRole: SystemRole },
  targetUserId: string,
  position: PositionRecord,
  options?: { departmentCode?: string; branchId?: string | null }
) {
  const targetUser = await usersRepo.findById(targetUserId);
  if (!targetUser) throw new AppError("Employee not found", 404, "NOT_FOUND");

  const nextRole = position.defaultSystemRole;

  // Enforce strict rule: CEO cannot be Admin and CEO cannot assign Admin role
  if (actor.systemRole === "CEO" && nextRole === "ADMIN") {
    throw new AppError(
      "Forbidden: CEO cannot assign System Admin privileges or position",
      403,
      "CEO_CANNOT_BE_ADMIN"
    );
  }
  if (targetUser.systemRole === "CEO" && nextRole === "ADMIN") {
    throw new AppError(
      "Forbidden: CEO and System Admin are mutually exclusive roles",
      403,
      "CEO_CANNOT_BE_ADMIN"
    );
  }
  if (targetUser.systemRole === "ADMIN" && nextRole === "CEO") {
    throw new AppError(
      "Forbidden: System Admin cannot be promoted into CEO role",
      403,
      "CEO_CANNOT_BE_ADMIN"
    );
  }

  const nextDept = (options?.departmentCode || targetUser.departmentCode || position.departmentCode).toUpperCase();
  const nextManaged =
    nextRole === "ADMIN" || nextRole === "CEO"
      ? ["*"]
      : nextRole === "CXO"
        ? [nextDept]
        : [];

  await usersRepo.update(targetUser.id, {
    position: position.title,
    positionId: position.id,
    systemRole: nextRole,
    departmentCode: nextDept,
    managedDepartments: nextManaged,
    ...(options?.branchId !== undefined ? { branchId: options.branchId } : {}),
  });

  // Synchronize primary USER_ROLES grant cleanly to the position's role
  const [roles, userRoles] = await Promise.all([
    rolesEntityRepo.list(),
    userRolesRepo.list(),
  ]);
  const targetRoleId = ROLE_ID_BY_SYSTEM[nextRole] ?? "rol-emp";
  const matchedRole =
    roles.find((r) => r.id === targetRoleId) ??
    roles.find((r) => r.mappedSystemRole === nextRole && r.isSystem) ??
    roles[0];

  if (matchedRole) {
    const now = new Date().toISOString();
    for (const ur of userRoles) {
      if (ur.userId === targetUser.id && ur.active && !ur.isTemporary) {
        await userRolesRepo.update(ur.id, { active: false, revokedAt: now });
      }
    }
    await userRolesRepo.create({
      userId: targetUser.id,
      roleId: matchedRole.id,
      scopeDepartmentCode:
        nextRole === "ADMIN" || nextRole === "CEO" || nextRole === "AUDITOR" ? null : nextDept,
      scopeBranchId: options?.branchId ?? null,
      isTemporary: false,
      delegatedById: null,
      expiresAt: null,
      active: true,
      grantedById: actor.id,
      grantedAt: now,
      revokedAt: null,
    });
    await roleAssignmentsRepo.create({
      userId: targetUser.id,
      roleId: matchedRole.id,
      roleCode: matchedRole.code,
      eventType: "TRANSFERRED",
      actorId: actor.id,
      notes: `Role automatically synced to position '${position.title}' (${position.code})`,
      createdAt: now,
    });
  }

  return nextRole;
}

export class PositionsService {
  static async listPositions(includeInactive: boolean) {
    const list = await positionsRepo.list();
    return includeInactive ? list : list.filter((p) => p.active);
  }

  static async assignEmployeePosition(
    ctx: AuthContext,
    input: {
      userId: string;
      positionId: string;
      departmentCode?: string;
      branchId?: string | null;
      divisionId?: string | null;
      isPrimary?: boolean;
      changeReason: string;
    }
  ) {
    assertAuthorized(ctx, "positions:assignments:assign", {
      departmentCode: input.departmentCode,
    });

    const [user, position, history] = await Promise.all([
      usersRepo.findById(input.userId),
      positionsRepo.findById(input.positionId),
      employeePositionsRepo.list(),
    ]);

    if (!user) throw new AppError("Employee not found", 404, "NOT_FOUND");
    if (!position || !position.active) {
      throw new AppError("Active position not found", 404, "NOT_FOUND");
    }

    const now = new Date().toISOString();
    const isPrimary = input.isPrimary ?? true;

    if (isPrimary) {
      await syncUserRoleToPosition(ctx.user, user.id, position, {
        departmentCode: input.departmentCode,
        branchId: input.branchId,
      });

      for (const ep of history) {
        if (ep.userId === user.id && ep.isPrimary && ep.effectiveTo === null) {
          await employeePositionsRepo.update(ep.id, { effectiveTo: now });
        }
      }
    }

    const created = await employeePositionsRepo.create({
      userId: user.id,
      positionId: position.id,
      positionTitle: position.title,
      departmentCode: (input.departmentCode || position.departmentCode).toUpperCase(),
      branchId: input.branchId ?? user.branchId ?? null,
      divisionId: input.divisionId ?? null,
      teamId: null,
      isPrimary,
      effectiveFrom: now,
      effectiveTo: null,
      assignedById: ctx.user.id,
      changeReason: input.changeReason,
    });

    await auditRepo.log({
      action: "EMPLOYEE_POSITION_ASSIGNED",
      entity: "EMPLOYEE_POSITION",
      entityId: created.id,
      departmentCode: created.departmentCode,
      metadata: {
        userId: user.id,
        positionCode: position.code,
        positionTitle: position.title,
        syncedRole: isPrimary ? position.defaultSystemRole : undefined,
      },
      userId: ctx.user.id,
      actorName: ctx.user.name,
      actorRole: ctx.user.systemRole,
    });

    return created;
  }

  /**
   * Enforces acyclic reporting hierarchies across all active PRIMARY relations.
   */
  static async setReportingManager(
    ctx: AuthContext,
    input: {
      employeeId: string;
      managerId: string;
      relationshipType?: "PRIMARY" | "DOTTED_LINE";
    }
  ) {
    if (input.employeeId === input.managerId) {
      throw new AppError("An employee cannot report to themselves", 400, "CIRCULAR_HIERARCHY");
    }

    const [emp, mgr, allRelations] = await Promise.all([
      usersRepo.findById(input.employeeId),
      usersRepo.findById(input.managerId),
      reportingRelationshipsRepo.list(),
    ]);

    if (!emp || !mgr) throw new AppError("Employee or manager not found", 404, "NOT_FOUND");
    assertAuthorized(ctx, "org:hierarchy:manage", { departmentCode: emp.departmentCode });

    const relType = input.relationshipType ?? "PRIMARY";
    if (relType === "PRIMARY") {
      const managerByEmp = new Map<string, string>();
      for (const rel of allRelations) {
        if (rel.relationshipType === "PRIMARY" && rel.effectiveTo === null) {
          managerByEmp.set(rel.employeeId, rel.managerId);
        }
      }
      let cursor: string | undefined = input.managerId;
      const visited = new Set<string>();
      while (cursor) {
        if (cursor === input.employeeId) {
          throw new AppError(
            "Circular reporting relationship detected: target manager already reports up through this employee",
            400,
            "CIRCULAR_HIERARCHY"
          );
        }
        if (visited.has(cursor)) break;
        visited.add(cursor);
        cursor = managerByEmp.get(cursor);
      }

      const now = new Date().toISOString();
      for (const rel of allRelations) {
        if (rel.employeeId === emp.id && rel.relationshipType === "PRIMARY" && rel.effectiveTo === null) {
          await reportingRelationshipsRepo.update(rel.id, { effectiveTo: now });
        }
      }
      await usersRepo.update(emp.id, { reportsToId: mgr.id });
    }

    const now = new Date().toISOString();
    const created = await reportingRelationshipsRepo.create({
      employeeId: emp.id,
      managerId: mgr.id,
      relationshipType: relType,
      effectiveFrom: now,
      effectiveTo: null,
      createdById: ctx.user.id,
    });

    await auditRepo.log({
      action: "REPORTING_MANAGER_UPDATED",
      entity: "REPORTING_RELATIONSHIP",
      entityId: created.id,
      departmentCode: emp.departmentCode,
      metadata: { employeeId: emp.id, managerId: mgr.id, type: relType },
      userId: ctx.user.id,
      actorName: ctx.user.name,
      actorRole: ctx.user.systemRole,
    });

    return created;
  }

  static async getPositionHistory(userId: string) {
    const [positions, reporting] = await Promise.all([
      employeePositionsRepo.list(),
      reportingRelationshipsRepo.list(),
    ]);
    return {
      positionHistory: positions.filter((p) => p.userId === userId),
      reportingHistory: reporting.filter((r) => r.employeeId === userId),
    };
  }
}
