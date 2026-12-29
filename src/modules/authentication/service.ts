import { loginHistoryRepo } from "@/lib/db/repositories";
import type { AuthContext } from "@/src/middleware/authContext";

export class AuthenticationService {
  static async recordLoginAttempt(input: {
    userId: string;
    email: string;
    success: boolean;
    ipAddress?: string;
    userAgent?: string;
    mfaVerified?: boolean;
  }) {
    return loginHistoryRepo.create({
      userId: input.userId,
      email: input.email,
      success: input.success,
      ipAddress: input.ipAddress ?? "127.0.0.1",
      userAgent: input.userAgent ?? "Kernl-EMS-Client",
      mfaVerified: input.mfaVerified ?? false,
      createdAt: new Date().toISOString(),
    });
  }

  static async getLoginHistory(limit = 50) {
    const rows = await loginHistoryRepo.list();
    return rows.slice(0, limit);
  }

  static serializeAuthContext(ctx: AuthContext) {
    return {
      user: {
        id: ctx.user.id,
        employeeId: ctx.user.employeeId,
        name: ctx.user.name,
        email: ctx.user.email,
        departmentCode: ctx.user.departmentCode,
        position: ctx.user.position,
        systemRole: ctx.user.systemRole,
        status: ctx.user.status,
      },
      activePositions: ctx.activePositions,
      activeRoles: ctx.activeRoles.map((g) => ({
        assignmentId: g.assignment.id,
        roleId: g.role.id,
        roleCode: g.role.code,
        roleName: g.role.name,
        scope: g.role.scope,
        scopeDepartmentCode: g.assignment.scopeDepartmentCode,
        isTemporary: g.assignment.isTemporary,
        delegatedById: g.assignment.delegatedById,
        expiresAt: g.assignment.expiresAt,
      })),
      permissions: Array.from(ctx.permissionKeys),
      reportingRelationships: ctx.reportingRelations,
      isGlobalAdminOrCeo: ctx.isGlobalAdminOrCeo,
      isAuditor: ctx.isAuditor,
    };
  }
}
