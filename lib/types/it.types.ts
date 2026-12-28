import type { SystemRole } from "./org.types";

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
  completedAt: string | null;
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

export type IncidentSeverity = "SEV1" | "SEV2" | "SEV3";
export type IncidentStatus = "INVESTIGATING" | "MITIGATED" | "RESOLVED";

export interface ItIncidentRecord {
  id: string;
  incidentNumber: string;
  title: string;
  severity: IncidentSeverity;
  status: IncidentStatus;
  serviceArea: "B2B_SAAS" | "B2C_APP" | "ORACLE_DB" | "INFRA_SECURITY";
  projectId: string | null;
  commanderId: string;
  reportedById: string;
  summary: string;
  resolvedAt: string | null;
  createdAt: string;
  updatedAt: string;
}
