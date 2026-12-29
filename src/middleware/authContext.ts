import { getSessionUser } from "@/lib/auth";
import {
  employeePositionsRepo,
  permissionsEntityRepo,
  reportingRelationshipsRepo,
  rolePermissionsRepo,
  rolesEntityRepo,
  userPermissionsRepo,
  userRolesRepo,
  usersRepo,
} from "@/lib/db/repositories";
import { getEffectivePermissions } from "@/lib/rbac";
import type {
  EmployeePositionHistoryRecord,
  ReportingRelationshipRecord,
  RoleEntityRecord,
  UserRecord,
  UserRoleAssignmentRecord,
} from "@/lib/org-types";
import { AppError } from "@/src/common/errors/AppError";

export interface ResolvedRoleGrant {
  assignment: UserRoleAssignmentRecord;
  role: RoleEntityRecord;
}

export interface AuthContext {
  user: UserRecord;
  activeRoles: ResolvedRoleGrant[];
  activePositions: EmployeePositionHistoryRecord[];
  reportingRelations: ReportingRelationshipRecord[];
  permissionKeys: Set<string>;
  isGlobalAdminOrCeo: boolean;
  isAuditor: boolean;
}

export async function resolveAuthContext(): Promise<AuthContext | null> {
  const session = await getSessionUser();
  if (!session) return null;

  const user = await usersRepo.findById(session.id);
  if (!user || user.status !== "ACTIVE" || user.deletedAt) return null;

  const nowIso = new Date().toISOString();

  const [roles, perms, rolePerms, userRoles, userPerms, empPositions, repRelations] =
    await Promise.all([
      rolesEntityRepo.list(),
      permissionsEntityRepo.list(),
      rolePermissionsRepo.list(),
      userRolesRepo.list(),
      userPermissionsRepo.list(),
      employeePositionsRepo.list(),
      reportingRelationshipsRepo.list(),
    ]);

  const roleMap = new Map(roles.filter((r) => r.active).map((r) => [r.id, r]));
  const permMap = new Map(perms.map((p) => [p.id, p]));

  const activeUserRoles = userRoles.filter(
    (ur) =>
      ur.userId === user.id &&
      ur.active &&
      !ur.revokedAt &&
      (!ur.expiresAt || ur.expiresAt > nowIso)
  );

  const activeRoles: ResolvedRoleGrant[] = activeUserRoles
    .map((assignment) => {
      const role = roleMap.get(assignment.roleId);
      return role ? { assignment, role } : null;
    })
    .filter((x): x is ResolvedRoleGrant => Boolean(x));

  const permissionKeys = new Set<string>(getEffectivePermissions(user));

  // Hydrate permissions dynamically bound to every active role held by the user
  for (const grant of activeRoles) {
    if (grant.role.code === "SUPER_ADMIN" || grant.role.code === "CEO") {
      permissionKeys.add("*:*:*");
    }
    for (const rp of rolePerms) {
      if (rp.roleId === grant.role.id) {
        const perm = permMap.get(rp.permissionId);
        if (perm) permissionKeys.add(perm.key);
      }
    }
  }

  // Apply explicit user-level ALLOW / DENY overrides
  const activeOverrides = userPerms.filter(
    (up) => up.userId === user.id && (!up.expiresAt || up.expiresAt > nowIso)
  );
  for (const ov of activeOverrides) {
    const perm = permMap.get(ov.permissionId);
    if (!perm) continue;
    if (ov.effect === "ALLOW") permissionKeys.add(perm.key);
  }
  for (const ov of activeOverrides) {
    const perm = permMap.get(ov.permissionId);
    if (!perm) continue;
    if (ov.effect === "DENY") permissionKeys.delete(perm.key);
  }

  const activePositions = empPositions.filter(
    (ep) => ep.userId === user.id && ep.effectiveTo === null
  );
  const reportingRelations = repRelations.filter(
    (rr) => rr.employeeId === user.id && rr.effectiveTo === null
  );

  const isGlobalAdminOrCeo =
    user.systemRole === "ADMIN" ||
    user.systemRole === "CEO" ||
    activeRoles.some((g) => g.role.code === "SUPER_ADMIN" || g.role.code === "EXECUTIVE_CEO");

  const isAuditor =
    user.systemRole === "AUDITOR" ||
    (activeRoles.length > 0 && activeRoles.every((g) => g.role.code === "AUDITOR"));

  return {
    user,
    activeRoles,
    activePositions,
    reportingRelations,
    permissionKeys,
    isGlobalAdminOrCeo,
    isAuditor,
  };
}

export async function requireAuthContext(): Promise<AuthContext> {
  const ctx = await resolveAuthContext();
  if (!ctx) {
    throw new AppError("Authentication required", 401, "UNAUTHORIZED");
  }
  return ctx;
}
