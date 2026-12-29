import type { DepartmentCode, SystemRole } from "./org.types";

// ── Separated Position, Role, Permission & Hierarchy Entities ─────────────────

export type PermissionAction =
  | "create"
  | "view"
  | "edit"
  | "delete"
  | "approve"
  | "reject"
  | "assign"
  | "review"
  | "export"
  | "download"
  | "upload"
  | "manage"
  | "publish"
  | "archive"
  | "configure";

export interface DivisionRecord {
  id: string;
  code: string;
  name: string;
  departmentCode: DepartmentCode | string;
  leadUserId: string | null;
  description: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface RoleEntityRecord {
  id: string;
  code: string; // e.g., SUPER_ADMIN, EXECUTIVE, HR_ADMIN, FINANCE_APPROVER, or custom
  name: string;
  description: string;
  rank: number;
  scope: "GLOBAL" | "DEPARTMENT" | "DIVISION" | "TEAM" | "INDIVIDUAL";
  mappedSystemRole: SystemRole;
  isSystem: boolean;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PermissionEntityRecord {
  id: string;
  key: string; // <module>:<resource>:<action>, e.g., finance:expense_claims:approve
  module: string;
  resource: string;
  action: PermissionAction;
  description: string;
}

export interface RolePermissionRecord {
  id: string;
  roleId: string;
  permissionId: string;
  createdAt: string;
}

export interface UserRoleAssignmentRecord {
  id: string;
  userId: string;
  roleId: string;
  scopeDepartmentCode: string | null;
  scopeBranchId: string | null;
  isTemporary: boolean;
  delegatedById: string | null;
  expiresAt: string | null;
  active: boolean;
  grantedById: string;
  grantedAt: string;
  revokedAt: string | null;
}

export interface UserPermissionOverrideRecord {
  id: string;
  userId: string;
  permissionId: string;
  effect: "ALLOW" | "DENY";
  expiresAt: string | null;
  reason: string;
  grantedById: string;
  createdAt: string;
}

export interface EmployeePositionHistoryRecord {
  id: string;
  userId: string;
  positionId: string;
  positionTitle: string;
  departmentCode: string;
  branchId: string | null;
  divisionId: string | null;
  teamId: string | null;
  isPrimary: boolean;
  effectiveFrom: string;
  effectiveTo: string | null;
  assignedById: string;
  changeReason: string;
}

export interface ReportingRelationshipRecord {
  id: string;
  employeeId: string;
  managerId: string;
  relationshipType: "PRIMARY" | "DOTTED_LINE";
  effectiveFrom: string;
  effectiveTo: string | null;
  createdById: string;
}

export interface RoleAssignmentAuditRecord {
  id: string;
  userId: string;
  roleId: string;
  roleCode: string;
  eventType: "GRANTED" | "DELEGATED" | "REVOKED" | "EXPIRED" | "TRANSFERRED";
  actorId: string;
  notes: string;
  createdAt: string;
}

export interface LoginHistoryRecord {
  id: string;
  userId: string;
  email: string;
  success: boolean;
  ipAddress: string;
  userAgent: string;
  mfaVerified: boolean;
  createdAt: string;
}

// ── Dynamic Dashboard Engine ─────────────────────────────────────────────────
export type WidgetType =
  | "STAT_CARD_GROUP"
  | "PENDING_APPROVALS"
  | "DATA_TABLE"
  | "CHART"
  | "ACTIVITY_TIMELINE"
  | "RECENT_RECORDS"
  | "NOTIFICATIONS"
  | "QUICK_ACTIONS"
  | "REPORTS_SUMMARY"
  | "CALENDAR"
  | "SEARCH"
  | "DEPT_PERFORMANCE";

export interface DashboardWidgetDefinition {
  widgetId: string;
  type: WidgetType;
  title: string;
  moduleKey: string;
  requiredPermissions: string[];
  defaultOrder: number;
  gridSpan: 1 | 2 | 3;
}

export interface DashboardLayoutRecord {
  id: string;
  layoutKey: string; // e.g., SUPER_ADMIN, CEO, CTO, MANAGER, EMPLOYEE
  title: string;
  description: string;
  widgetIds: string[];
  updatedAt: string;
}

export interface UserDashboardPreferenceRecord {
  id: string;
  userId: string;
  widgetOrder: string[];
  hiddenWidgets: string[];
  dateRangePreset: "7D" | "30D" | "QUARTER" | "FY";
  updatedAt: string;
}
