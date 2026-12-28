export type DepartmentCode = "IT" | "HR" | "LAW" | "FINANCE" | "ADMIN";

export type SystemRole =
  | "ADMIN"
  | "CEO"
  | "CXO"
  | "DIRECTOR"
  | "MANAGER"
  | "SENIOR"
  | "MID"
  | "JUNIOR"
  | "INTERN";

export type EmployeeStatus = "ACTIVE" | "INVITED" | "SUSPENDED" | "OFFBOARDED";

export type Permission =
  | "org:manage_all"
  | "org:manage_departments"
  | "org:manage_roles"
  | "employees:view_directory"
  | "employees:view_sensitive"
  | "employees:create"
  | "employees:edit_role"
  | "employees:remove"
  | "employees:invite"
  | "projects:view"
  | "projects:create"
  | "projects:edit"
  | "projects:delete"
  | "projects:manage_members"
  | "tasks:view"
  | "tasks:create"
  | "tasks:assign"
  | "tasks:update_any"
  | "tasks:update_own"
  | "tasks:delete"
  | "audit:view"
  | "settings:manage"
  | "finance:view"
  | "hr:manage";

export interface DepartmentRecord {
  code: DepartmentCode | string;
  name: string;
  description: string;
  cxoTitle: string;
  headUserId: string | null;
  costCenter: string;
  createdAt: string;
  updatedAt: string;
}

export interface TeamHistoryEntry {
  projectId: string;
  projectTitle: string;
  position: string;
  joinedAt: string;
  leftAt: string | null;
  removedBy: string | null;
}

/** Normalized row stored in data/hr/team_history.json (mirrors EMPLOYEE_TEAM_HISTORY) */
export interface EmployeeTeamHistoryRow extends TeamHistoryEntry {
  id: string;
  userId: string;
}

/** Normalized row stored in data/core/user_managed_departments.json (mirrors USER_MANAGED_DEPARTMENTS) */
export interface UserManagedDepartmentRow {
  userId: string;
  departmentCode: string;
}

/** Flat relational user row stored in data/core/users.json (mirrors USERS table) */
export interface UserRow {
  id: string;
  employeeId: string;
  name: string;
  email: string;
  passwordHash: string | null;
  imageUrl: string | null;
  systemRole: SystemRole;
  departmentCode: DepartmentCode | string;
  position: string;
  availability: string;
  /** Null when employee is unassigned / removed from a team (available for managers to pick). */
  teamStatus: string | null;
  currentProjectId: string | null;
  currentTeamPosition: string | null;
  resumeFileName: string | null;
  resumePath: string | null;
  resumeUploadedAt: string | null;
  phone: string;
  address: string;
  salary: string;
  joinedDate: string;
  reportsToId: string | null;
  status: EmployeeStatus;
  emailVerifiedAt: string | null;
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Composed user object returned by repositories with joined managedDepartments & teamHistory */
export interface UserRecord extends UserRow {
  managedDepartments: string[];
  teamHistory: TeamHistoryEntry[];
}

export interface PublicUser {
  id: string;
  employeeId: string;
  name: string;
  email: string;
  imageUrl: string | null;
  systemRole: SystemRole;
  role: SystemRole;
  departmentCode: string;
  managedDepartments: string[];
  position: string;
  availability: string;
  status: EmployeeStatus;
  permissions: Permission[];
}

export interface InviteRecord {
  id: string;
  email: string;
  employeeId: string | null;
  projectId: string | null;
  departmentCode: string;
  role: SystemRole;
  position: string | null;
  token: string;
  accepted: boolean;
  invitedById: string;
  expiresAt: string;
  createdAt: string;
}

export interface RefreshTokenRecord {
  id: string;
  tokenHash: string;
  userId: string;
  expiresAt: string;
  revokedAt: string | null;
  createdAt: string;
}

export interface AuditLogRecord {
  id: string;
  action: string;
  entity: string;
  entityId: string;
  departmentCode: string | null;
  metadata: Record<string, unknown> | null;
  userId: string | null;
  actorName: string | null;
  actorRole: SystemRole | null;
  createdAt: string;
}

export interface OrgSettingsRecord {
  id: string;
  companyName: string;
  domain: string;
  databaseTarget: "JSON_DATA_STORE" | "ORACLE_FREE_TIER";
  enforceDepartmentIsolation: boolean;
  restrictInternDeletes: boolean;
  updatedAt: string;
  updatedById: string | null;
}

export interface EmployeeView {
  id: string;
  employeeId: string;
  name: string;
  email: string;
  systemRole: SystemRole;
  role: SystemRole;
  departmentCode: string;
  department: string;
  managedDepartments: string[];
  position: string;
  availability: string;
  status: EmployeeStatus;
  reportsToId: string | null;
  phone: string | null;
  joinedDate: string;
  salary: string | null;
  address: string | null;
  sensitiveRestricted: boolean;
  projects: string[];
  imageUrl: string | null;
  teamStatus: string | null;
  currentProjectId: string | null;
  currentTeamPosition: string | null;
  teamHistory: TeamHistoryEntry[];
  resumeFileName: string | null;
  resumeUploadedAt: string | null;
  taskStats?: {
    completed: number;
    onIt: number;
    scheduled: number;
  };
}
