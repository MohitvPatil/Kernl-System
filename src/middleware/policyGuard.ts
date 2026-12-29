import type { AuthContext } from "./authContext";
import { AppError } from "@/src/common/errors/AppError";
import { HIGH_EXPENSE_INR_THRESHOLD } from "@/lib/rbac";

export interface AbacResourceContext {
  departmentCode?: string;
  branchId?: string | null;
  ownerId?: string | null;
  employeeId?: string | null;
  reportingManagerId?: string | null;
  amountInr?: number | null;
  employmentStatus?: string;
  classification?: "PUBLIC" | "INTERNAL" | "CONFIDENTIAL" | "RESTRICTED";
}

export function hasGranularPermission(ctx: AuthContext, key: string): boolean {
  if (ctx.permissionKeys.has("*:*:*")) return true;
  if (ctx.permissionKeys.has(key)) return true;

  // Support wildcard prefix checks like "finance:*:*" or "finance:expense_claims:*"
  const parts = key.split(":");
  if (parts.length === 3) {
    const [mod, res] = parts;
    if (ctx.permissionKeys.has(`${mod}:*:*`) || ctx.permissionKeys.has(`${mod}:${res}:*`)) {
      return true;
    }
  }
  return false;
}

export function evaluateAbac(
  ctx: AuthContext,
  permissionKey: string,
  resource?: AbacResourceContext
): boolean {
  if (!hasGranularPermission(ctx, permissionKey)) {
    // Allow owner read access for own employee records / requests
    if (
      resource?.ownerId &&
      resource.ownerId === ctx.user.id &&
      permissionKey.endsWith(":view")
    ) {
      return true;
    }
    return false;
  }

  if (ctx.isGlobalAdminOrCeo) {
    // Super Admin without financial approval role must not self-approve own requests
    if (
      resource?.ownerId === ctx.user.id &&
      (permissionKey.endsWith(":approve") || permissionKey.endsWith(":reject"))
    ) {
      return false;
    }
    return true;
  }

  if (!resource) return true;

  // Self-approval / separation of duties guard
  if (
    resource.ownerId &&
    resource.ownerId === ctx.user.id &&
    (permissionKey.endsWith(":approve") || permissionKey.endsWith(":reject"))
  ) {
    return false;
  }

  // Auditor is strictly read-only
  if (
    ctx.isAuditor &&
    !permissionKey.endsWith(":view") &&
    !permissionKey.endsWith(":export") &&
    !permissionKey.endsWith(":download")
  ) {
    return false;
  }

  // Department-level scope check (checks both user primary dept and any scoped active role grants)
  if (resource.departmentCode) {
    const hasGlobalRole = ctx.activeRoles.some(
      (g) => g.role.scope === "GLOBAL" && !g.assignment.scopeDepartmentCode
    );
    const hasDeptScope =
      ctx.user.departmentCode === resource.departmentCode ||
      ctx.user.managedDepartments.includes(resource.departmentCode) ||
      ctx.activeRoles.some(
        (g) =>
          g.assignment.scopeDepartmentCode === resource.departmentCode ||
          (g.role.scope === "DEPARTMENT" && ctx.user.departmentCode === resource.departmentCode)
      );

    if (!hasGlobalRole && !hasDeptScope && !ctx.isAuditor) {
      return false;
    }
  }

  // Monetary delegated limit check
  if (
    typeof resource.amountInr === "number" &&
    resource.amountInr > HIGH_EXPENSE_INR_THRESHOLD &&
    permissionKey.endsWith(":approve")
  ) {
    const maxRank = Math.max(0, ...ctx.activeRoles.map((g) => g.role.rank));
    if (maxRank < 75) return false;
  }

  // Confidential/Restricted record protection
  if (
    resource.classification === "CONFIDENTIAL" ||
    resource.classification === "RESTRICTED"
  ) {
    if (resource.ownerId === ctx.user.id) return true;
    const isConfAuthorized =
      ctx.permissionKeys.has("hr:sensitive_pii:view") ||
      ctx.permissionKeys.has("legal:confidential_docs:view") ||
      ctx.permissionKeys.has("employees:view_sensitive") ||
      ctx.permissionKeys.has("*:*:*");
    if (!isConfAuthorized) return false;
  }

  return true;
}

export function assertAuthorized(
  ctx: AuthContext,
  permissionKey: string,
  resource?: AbacResourceContext,
  customMessage?: string
): void {
  if (!evaluateAbac(ctx, permissionKey, resource)) {
    throw new AppError(
      customMessage ?? `Forbidden: missing authorization for '${permissionKey}'`,
      403,
      "FORBIDDEN"
    );
  }
}
