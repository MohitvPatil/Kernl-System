import type {
  DepartmentCode,
  ProjectRecord,
  SystemRole,
  TaskRecord,
  UserRecord,
} from "@/lib/org-types";
import {
  type ActorLike,
  controlsDepartment,
  getRoleRank,
  isGlobalController,
} from "./roles";

export const LARGE_INCREMENT_PCT_THRESHOLD = 20;
export const HIGH_EXPENSE_INR_THRESHOLD = 200000;

export function canViewSensitiveEmployeeData(
  actor: ActorLike,
  target: Pick<UserRecord, "id" | "departmentCode" | "systemRole">
): boolean {
  if (actor.id === target.id) return true;
  if (isGlobalController(actor)) return true;

  if (actor.systemRole === "CXO" && controlsDepartment(actor, target.departmentCode)) {
    return true;
  }

  if (actor.departmentCode === "HR" && getRoleRank(actor.systemRole) >= getRoleRank("SENIOR")) {
    return target.systemRole !== "CEO" && target.systemRole !== "ADMIN";
  }

  if (actor.departmentCode === "FINANCE" && getRoleRank(actor.systemRole) >= getRoleRank("SENIOR")) {
    return target.systemRole !== "ADMIN";
  }

  return false;
}

export function canManageEmployee(
  actor: ActorLike,
  target: Pick<UserRecord, "id" | "departmentCode" | "systemRole">
): boolean {
  if (isGlobalController(actor)) return true;
  if (actor.id === target.id) return false;

  const actorRank = getRoleRank(actor.systemRole);
  const targetRank = getRoleRank(target.systemRole);

  if (targetRank >= getRoleRank("CXO")) return false;

  if (actor.systemRole === "CXO") {
    return controlsDepartment(actor, target.departmentCode) && actorRank > targetRank;
  }

  if (actor.systemRole === "DIRECTOR" || actor.systemRole === "MANAGER") {
    return actor.departmentCode === target.departmentCode && actorRank > targetRank;
  }

  if (actor.departmentCode === "HR" && actor.systemRole === "SENIOR") {
    return targetRank < getRoleRank("SENIOR");
  }

  return false;
}

export function canViewProject(
  actor: ActorLike,
  project: Pick<ProjectRecord, "ownerId" | "departmentCode">,
  memberUserIds: string[]
): boolean {
  if (isGlobalController(actor)) return true;
  if (controlsDepartment(actor, project.departmentCode)) return true;
  if (project.ownerId === actor.id) return true;
  if (memberUserIds.includes(actor.id)) return true;
  if (actor.systemRole !== "INTERN" && project.departmentCode === actor.departmentCode) {
    return true;
  }
  return false;
}

export function canManageProject(
  actor: ActorLike,
  project: Pick<ProjectRecord, "ownerId" | "departmentCode">
): boolean {
  if (isGlobalController(actor)) return true;
  if (controlsDepartment(actor, project.departmentCode)) return true;
  if (
    (actor.systemRole === "DIRECTOR" || actor.systemRole === "MANAGER") &&
    actor.departmentCode === project.departmentCode
  ) {
    return true;
  }
  return project.ownerId === actor.id && getRoleRank(actor.systemRole) >= getRoleRank("SENIOR");
}

export function canCreateProjectInDepartment(
  actor: ActorLike,
  departmentCode: DepartmentCode | string
): boolean {
  if (isGlobalController(actor)) return true;
  if (controlsDepartment(actor, departmentCode)) return true;
  if (
    getRoleRank(actor.systemRole) >= getRoleRank("SENIOR") &&
    actor.departmentCode === departmentCode
  ) {
    return true;
  }
  return false;
}

export function canUpdateTask(
  actor: ActorLike,
  task: Pick<TaskRecord, "assignedToId" | "createdById" | "departmentCode">
): boolean {
  if (isGlobalController(actor)) return true;
  if (controlsDepartment(actor, task.departmentCode)) return true;
  if (
    (actor.systemRole === "DIRECTOR" ||
      actor.systemRole === "MANAGER" ||
      actor.systemRole === "SENIOR") &&
    actor.departmentCode === task.departmentCode
  ) {
    return true;
  }
  return task.assignedToId === actor.id || task.createdById === actor.id;
}

export function canDeleteTask(
  actor: ActorLike,
  task: Pick<TaskRecord, "createdById" | "departmentCode">
): boolean {
  if (isGlobalController(actor)) return true;
  if (controlsDepartment(actor, task.departmentCode)) return true;
  if (
    (actor.systemRole === "DIRECTOR" || actor.systemRole === "MANAGER") &&
    actor.departmentCode === task.departmentCode
  ) {
    return true;
  }
  return (
    getRoleRank(actor.systemRole) >= getRoleRank("SENIOR") &&
    task.createdById === actor.id
  );
}

// ── HR RBAC ──────────────────────────────────────────────────────────────────
export function canApproveStaffingRequests(actor: ActorLike): boolean {
  if (isGlobalController(actor)) return true;
  return (
    actor.departmentCode === "HR" &&
    getRoleRank(actor.systemRole) >= getRoleRank("SENIOR")
  );
}

export function canRequestStaffingFromHR(actor: ActorLike): boolean {
  if (isGlobalController(actor)) return true;
  return getRoleRank(actor.systemRole) >= getRoleRank("MANAGER");
}

export function canApproveLeaveRequest(
  actor: ActorLike,
  targetDeptCode: string,
  targetUserId: string
): boolean {
  if (actor.id === targetUserId) return false;
  if (isGlobalController(actor)) return true;
  if (actor.departmentCode === "HR" && getRoleRank(actor.systemRole) >= getRoleRank("SENIOR")) {
    return true;
  }
  if (controlsDepartment(actor, targetDeptCode)) return true;
  return (
    (actor.systemRole === "DIRECTOR" || actor.systemRole === "MANAGER") &&
    actor.departmentCode === targetDeptCode
  );
}

// ── Finance RBAC ─────────────────────────────────────────────────────────────
export function canViewFullFinanceLedger(actor: ActorLike): boolean {
  if (isGlobalController(actor)) return true;
  return (
    actor.departmentCode === "FINANCE" &&
    getRoleRank(actor.systemRole) >= getRoleRank("SENIOR")
  );
}

export function canProposeSalaryIncrement(
  actor: ActorLike,
  target: Pick<UserRecord, "departmentCode" | "systemRole">
): boolean {
  if (isGlobalController(actor)) return true;
  if (
    actor.departmentCode === "HR" &&
    getRoleRank(actor.systemRole) >= getRoleRank("SENIOR")
  ) {
    return target.systemRole !== "CEO" && target.systemRole !== "ADMIN";
  }
  if (actor.systemRole === "CXO" && controlsDepartment(actor, target.departmentCode)) {
    return target.systemRole !== "CXO";
  }
  return false;
}

export function canApproveSalaryIncrement(
  actor: ActorLike,
  incrementPercent: number,
  targetRole: SystemRole
): boolean {
  if (isGlobalController(actor)) return true;
  if (actor.departmentCode !== "FINANCE") return false;

  const rank = getRoleRank(actor.systemRole);
  if (actor.systemRole === "CXO" || actor.systemRole === "DIRECTOR") {
    return targetRole !== "CEO" && targetRole !== "ADMIN";
  }
  if (rank >= getRoleRank("MANAGER")) {
    return (
      incrementPercent <= LARGE_INCREMENT_PCT_THRESHOLD &&
      getRoleRank(targetRole) < getRoleRank("CXO")
    );
  }
  return false;
}

export function canApproveFinanceExpense(actor: ActorLike, amount: number): boolean {
  if (isGlobalController(actor)) return true;
  if (actor.departmentCode !== "FINANCE") return false;
  if (actor.systemRole === "CXO" || actor.systemRole === "DIRECTOR") return true;
  if (actor.systemRole === "MANAGER") return amount <= HIGH_EXPENSE_INR_THRESHOLD;
  return false;
}

export function canManageInvoicesAndPayroll(actor: ActorLike): boolean {
  if (isGlobalController(actor)) return true;
  return (
    actor.departmentCode === "FINANCE" &&
    getRoleRank(actor.systemRole) >= getRoleRank("MANAGER")
  );
}

export function canViewProjectFinance(
  actor: ActorLike,
  project: Pick<ProjectRecord, "departmentCode" | "ownerId">
): boolean {
  if (isGlobalController(actor)) return true;
  if (canViewFullFinanceLedger(actor)) return true;
  if (controlsDepartment(actor, project.departmentCode)) return true;
  return (
    (actor.systemRole === "DIRECTOR" || actor.systemRole === "MANAGER") &&
    actor.departmentCode === project.departmentCode
  );
}

// ── Law, Admin Ops, IT Incidents & Announcements RBAC ────────────────────────
export function canManageLegalAndCompliance(actor: ActorLike): boolean {
  if (isGlobalController(actor)) return true;
  return (
    actor.departmentCode === "LAW" &&
    getRoleRank(actor.systemRole) >= getRoleRank("SENIOR")
  );
}

export function canManageAdminOps(actor: ActorLike): boolean {
  if (isGlobalController(actor)) return true;
  return (
    actor.departmentCode === "ADMIN" &&
    getRoleRank(actor.systemRole) >= getRoleRank("SENIOR")
  );
}

export function canManageItIncidents(actor: ActorLike): boolean {
  if (isGlobalController(actor)) return true;
  return (
    actor.departmentCode === "IT" &&
    getRoleRank(actor.systemRole) >= getRoleRank("SENIOR")
  );
}

export function canPostAnnouncement(actor: ActorLike): boolean {
  if (isGlobalController(actor)) return true;
  return actor.systemRole === "CXO" || actor.systemRole === "DIRECTOR";
}
