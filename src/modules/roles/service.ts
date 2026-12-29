import {
  auditRepo,
  permissionsEntityRepo,
  roleAssignmentsRepo,
  rolePermissionsRepo,
  rolesEntityRepo,
  userPermissionsRepo,
  userRolesRepo,
  usersRepo,
} from "@/lib/db/repositories";
import type { PermissionAction, SystemRole } from "@/lib/org-types";
import { AppError } from "@/src/common/errors/AppError";
import type { AuthContext } from "@/src/middleware/authContext";
import { assertAuthorized } from "@/src/middleware/policyGuard";

export class RolesAndPermissionsService {
  static async listCatalog() {
    const [roles, permissions, rolePermissions] = await Promise.all([
      rolesEntityRepo.list(),
      permissionsEntityRepo.list(),
      rolePermissionsRepo.list(),
    ]);

    return {
      roles: roles.map((r) => ({
        ...r,
        permissionIds: rolePermissions
          .filter((rp) => rp.roleId === r.id)
          .map((rp) => rp.permissionId),
      })),
      permissions,
    };
  }

  static async createCustomRole(
    ctx: AuthContext,
    input: {
      code: string;
      name: string;
      description: string;
      rank: number;
      scope: "GLOBAL" | "DEPARTMENT" | "DIVISION" | "TEAM" | "INDIVIDUAL";
      mappedSystemRole?: SystemRole;
      permissionKeys: string[];
    }
  ) {
    assertAuthorized(ctx, "roles:custom:configure");

    const existing = await rolesEntityRepo.list();
    if (existing.some((r) => r.code.toUpperCase() === input.code.toUpperCase())) {
      throw new AppError("Role code already exists", 409, "CONFLICT");
    }

    const now = new Date().toISOString();
    const role = await rolesEntityRepo.create({
      code: input.code.toUpperCase(),
      name: input.name,
      description: input.description,
      rank: input.rank,
      scope: input.scope,
      mappedSystemRole: input.mappedSystemRole ?? "SENIOR",
      isSystem: false,
      active: true,
      createdAt: now,
      updatedAt: now,
    });

    const perms = await permissionsEntityRepo.list();
    const permByKey = new Map(perms.map((p) => [p.key, p]));

    for (const key of input.permissionKeys) {
      let perm = permByKey.get(key);
      if (!perm) {
        const [mod = "system", res = "resource", act = "view"] = key.split(":");
        perm = await permissionsEntityRepo.create({
          key,
          module: mod,
          resource: res,
          action: act as PermissionAction,
          description: `Custom permission ${key}`,
        });
        permByKey.set(key, perm);
      }
      await rolePermissionsRepo.create({
        roleId: role.id,
        permissionId: perm.id,
        createdAt: now,
      });
    }

    await auditRepo.log({
      action: "CUSTOM_ROLE_CREATED",
      entity: "ROLE",
      entityId: role.id,
      departmentCode: null,
      metadata: { code: role.code, permissionCount: input.permissionKeys.length },
      userId: ctx.user.id,
      actorName: ctx.user.name,
      actorRole: ctx.user.systemRole,
    });

    return role;
  }

  static async assignRoleToUser(
    ctx: AuthContext,
    input: {
      userId: string;
      roleId: string;
      scopeDepartmentCode?: string | null;
      scopeBranchId?: string | null;
      isTemporary?: boolean;
      delegatedById?: string | null;
      expiresAt?: string | null;
      notes?: string;
    }
  ) {
    const [targetUser, role] = await Promise.all([
      usersRepo.findById(input.userId),
      rolesEntityRepo.findById(input.roleId),
    ]);

    if (!targetUser) throw new AppError("Target user not found", 404, "NOT_FOUND");
    if (!role || !role.active) throw new AppError("Active role not found", 404, "NOT_FOUND");

    assertAuthorized(ctx, "roles:assignments:assign", {
      departmentCode: input.scopeDepartmentCode ?? targetUser.departmentCode,
    });

    // CEO cannot be Admin and Admin cannot be CEO (strict mutual exclusion)
    if (
      (targetUser.systemRole === "CEO" &&
        (role.code === "SUPER_ADMIN" || role.mappedSystemRole === "ADMIN")) ||
      (targetUser.systemRole === "ADMIN" &&
        (role.code === "EXECUTIVE_CEO" || role.mappedSystemRole === "CEO")) ||
      (ctx.user.systemRole === "CEO" &&
        (role.code === "SUPER_ADMIN" || role.mappedSystemRole === "ADMIN"))
    ) {
      throw new AppError(
        "Forbidden: CEO and System Admin privileges are mutually exclusive",
        403,
        "CEO_CANNOT_BE_ADMIN"
      );
    }

    // Prevent privilege escalation above actor's own rank
    const actorMaxRank = Math.max(
      ctx.isGlobalAdminOrCeo ? 100 : 0,
      ...ctx.activeRoles.map((r) => r.role.rank)
    );
    if (!ctx.isGlobalAdminOrCeo && role.rank >= actorMaxRank) {
      throw new AppError(
        "Forbidden: cannot assign a role equal to or higher than your own rank",
        403,
        "PRIVILEGE_ESCALATION_BLOCKED"
      );
    }

    const now = new Date().toISOString();
    const grant = await userRolesRepo.create({
      userId: targetUser.id,
      roleId: role.id,
      scopeDepartmentCode: input.scopeDepartmentCode ?? null,
      scopeBranchId: input.scopeBranchId ?? null,
      isTemporary: Boolean(input.isTemporary || input.expiresAt),
      delegatedById: input.delegatedById ?? null,
      expiresAt: input.expiresAt ?? null,
      active: true,
      grantedById: ctx.user.id,
      grantedAt: now,
      revokedAt: null,
    });

    await roleAssignmentsRepo.create({
      userId: targetUser.id,
      roleId: role.id,
      roleCode: role.code,
      eventType: input.delegatedById ? "DELEGATED" : "GRANTED",
      actorId: ctx.user.id,
      notes: input.notes ?? `Assigned role ${role.code}`,
      createdAt: now,
    });

    await auditRepo.log({
      action: "USER_ROLE_ASSIGNED",
      entity: "USER_ROLE",
      entityId: grant.id,
      departmentCode: targetUser.departmentCode,
      metadata: {
        userId: targetUser.id,
        roleCode: role.code,
        isTemporary: grant.isTemporary,
        expiresAt: grant.expiresAt,
      },
      userId: ctx.user.id,
      actorName: ctx.user.name,
      actorRole: ctx.user.systemRole,
    });

    return grant;
  }

  static async revokeUserRole(ctx: AuthContext, assignmentId: string, reason = "Revoked") {
    const grant = await userRolesRepo.findById(assignmentId);
    if (!grant) throw new AppError("Role assignment not found", 404, "NOT_FOUND");

    const targetUser = await usersRepo.findById(grant.userId);
    assertAuthorized(ctx, "roles:assignments:assign", {
      departmentCode: targetUser?.departmentCode,
    });

    const role = await rolesEntityRepo.findById(grant.roleId);
    const now = new Date().toISOString();
    const updated = await userRolesRepo.update(grant.id, {
      active: false,
      revokedAt: now,
    });

    await roleAssignmentsRepo.create({
      userId: grant.userId,
      roleId: grant.roleId,
      roleCode: role?.code ?? grant.roleId,
      eventType: "REVOKED",
      actorId: ctx.user.id,
      notes: reason,
      createdAt: now,
    });

    await auditRepo.log({
      action: "USER_ROLE_REVOKED",
      entity: "USER_ROLE",
      entityId: grant.id,
      departmentCode: targetUser?.departmentCode ?? null,
      metadata: { userId: grant.userId, roleCode: role?.code, reason },
      userId: ctx.user.id,
      actorName: ctx.user.name,
      actorRole: ctx.user.systemRole,
    });

    return updated;
  }

  static async grantUserPermissionOverride(
    ctx: AuthContext,
    input: {
      userId: string;
      permissionKey: string;
      effect: "ALLOW" | "DENY";
      expiresAt?: string | null;
      reason: string;
    }
  ) {
    assertAuthorized(ctx, "permissions:overrides:manage");
    const [targetUser, perms] = await Promise.all([
      usersRepo.findById(input.userId),
      permissionsEntityRepo.list(),
    ]);
    if (!targetUser) throw new AppError("User not found", 404, "NOT_FOUND");

    let perm = perms.find((p) => p.key === input.permissionKey);
    if (!perm) {
      const [mod = "system", res = "resource", act = "view"] = input.permissionKey.split(":");
      perm = await permissionsEntityRepo.create({
        key: input.permissionKey,
        module: mod,
        resource: res,
        action: act as PermissionAction,
        description: `Override ${input.permissionKey}`,
      });
    }

    const created = await userPermissionsRepo.create({
      userId: targetUser.id,
      permissionId: perm.id,
      effect: input.effect,
      expiresAt: input.expiresAt ?? null,
      reason: input.reason,
      grantedById: ctx.user.id,
      createdAt: new Date().toISOString(),
    });

    await auditRepo.log({
      action: "USER_PERMISSION_OVERRIDE",
      entity: "USER_PERMISSION",
      entityId: created.id,
      departmentCode: targetUser.departmentCode,
      metadata: { userId: targetUser.id, permissionKey: perm.key, effect: created.effect },
      userId: ctx.user.id,
      actorName: ctx.user.name,
      actorRole: ctx.user.systemRole,
    });

    return created;
  }

  static async listUserAccessDetails(userId: string) {
    const [roles, userRoles, userPerms, perms, assignments] = await Promise.all([
      rolesEntityRepo.list(),
      userRolesRepo.list(),
      userPermissionsRepo.list(),
      permissionsEntityRepo.list(),
      roleAssignmentsRepo.list(),
    ]);
    const roleMap = new Map(roles.map((r) => [r.id, r]));
    const permMap = new Map(perms.map((p) => [p.id, p]));

    return {
      userRoles: userRoles
        .filter((ur) => ur.userId === userId)
        .map((ur) => ({ ...ur, role: roleMap.get(ur.roleId) ?? null })),
      userPermissions: userPerms
        .filter((up) => up.userId === userId)
        .map((up) => ({ ...up, permission: permMap.get(up.permissionId) ?? null })),
      assignmentHistory: assignments.filter((a) => a.userId === userId),
    };
  }
}
