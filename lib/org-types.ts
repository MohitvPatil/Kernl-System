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

export interface UserRecord {
  id: string;
  employeeId: string;
  name: string;
  email: string;
  passwordHash: string | null;
  imageUrl: string | null;
  systemRole: SystemRole;
  departmentCode: DepartmentCode | string;
  /** Departments controlled by a CXO (or ["*"] for ADMIN/CEO). */
  managedDepartments: string[];
  position: string;
  availability: string;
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

export interface PublicUser {
  id: string;
  employeeId: string;
  name: string;
  email: string;
  imageUrl: string | null;
  systemRole: SystemRole;
  /** Backwards-compatible role alias for legacy UI checks */
  role: SystemRole;
  departmentCode: string;
  managedDepartments: string[];
  position: string;
  availability: string;
  status: EmployeeStatus;
  permissions: Permission[];
}

export type ProjectState = "PLANNING" | "ONGOING" | "ON_HOLD" | "COMPLETED";
export type ProjectHealth = "On Track" | "At Risk" | "Completed";

export interface ProjectRecord {
  id: string;
  title: string;
  description: string | null;
  departmentCode: string;
  assignedAt: string;
  deadline: string | null;
  completedAt: string | null;
  state: ProjectState;
  health: ProjectHealth;
  progress: number;
  ownerId: string;
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectMemberRecord {
  id: string;
  userId: string;
  projectId: string;
  role: SystemRole;
  position: string | null;
  createdAt: string;
}

export type TaskStatus = "TODO" | "IN_PROGRESS" | "REVIEW" | "COMPLETED";
export type Priority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";

export interface TaskRecord {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: Priority;
  dueDate: string | null;
  order: number;
  assignedToId: string | null;
  createdById: string;
  projectId: string;
  departmentCode: string;
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CommentRecord {
  id: string;
  body: string;
  taskId: string;
  userId: string;
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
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
}
