import type {
  ApprovalRequestRecord,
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
  isAuditor,
  isGlobalController,
} from "./roles";

export const LARGE_INCREMENT_PCT_THRESHOLD = 20;
export const HIGH_EXPENSE_INR_THRESHOLD = 200000;

export type EmsDashboardPersona =
  | "SUPER_ADMIN"
  | "CHAIRMAN"
  | "CEO"
  | "COO"
  | "CTO"
  | "CFO"
  | "CHRO"
  | "CISO"
  | "CLO"
  | "CMO"
  | "DEPT_HEAD"
  | "MANAGER"
  | "TEAM_LEAD"
  | "SENIOR_EMPLOYEE"
  | "EMPLOYEE"
  | "INTERN"
  | "AUDITOR";

export function getEmsPersona(actor: ActorLike): EmsDashboardPersona {
  const pos = (actor.position ?? "").toLowerCase();

  if (actor.systemRole === "ADMIN") return "SUPER_ADMIN";
  if (actor.systemRole === "CEO") {
    if (pos.includes("chairman") || pos.includes("owner")) return "CHAIRMAN";
    return "CEO";
  }
  if (actor.systemRole === "AUDITOR") return "AUDITOR";
  if (actor.systemRole === "CXO") {
    if (actor.departmentCode === "OPERATIONS" || pos.includes("coo") || pos.includes("operating")) {
      return "COO";
    }
    if (actor.departmentCode === "IT" || pos.includes("cto") || pos.includes("technology")) {
      return "CTO";
    }
    if (actor.departmentCode === "FINANCE" || pos.includes("cfo") || pos.includes("financial")) {
      return "CFO";
    }
    if (actor.departmentCode === "HR" || pos.includes("chro") || pos.includes("human resource")) {
      return "CHRO";
    }
    if (actor.departmentCode === "SECURITY" || pos.includes("ciso") || pos.includes("security")) {
      return "CISO";
    }
    if (actor.departmentCode === "LAW" || pos.includes("clo") || pos.includes("legal")) {
      return "CLO";
    }
    if (actor.departmentCode === "SALES" || pos.includes("cmo") || pos.includes("marketing")) {
      return "CMO";
    }
    return "DEPT_HEAD";
  }
  if (actor.systemRole === "DIRECTOR") return "DEPT_HEAD";
  if (actor.systemRole === "SENIOR_MANAGER" || actor.systemRole === "MANAGER") return "MANAGER";
  if (actor.systemRole === "TEAM_LEAD") return "TEAM_LEAD";
  if (actor.systemRole === "SENIOR") return "SENIOR_EMPLOYEE";
  if (actor.systemRole === "INTERN") return "INTERN";
  return "EMPLOYEE";
}

export function getDashboardTier(
  actor: ActorLike
): "EXECUTIVE" | "MANAGER" | "DEVELOPER" {
  if (isGlobalController(actor) || actor.systemRole === "CXO" || actor.systemRole === "AUDITOR") {
    return "EXECUTIVE";
  }
  if (
    actor.systemRole === "DIRECTOR" ||
    actor.systemRole === "SENIOR_MANAGER" ||
    actor.systemRole === "MANAGER"
  ) {
    return "MANAGER";
  }
  return "DEVELOPER";
}

export function canViewSensitiveEmployeeData(
  actor: ActorLike,
  target: Pick<UserRecord, "id" | "departmentCode" | "systemRole">
): boolean {
  if (actor.id === target.id) return true;
  if (isAuditor(actor)) return false;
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
  if (isAuditor(actor)) return false;
  if (actor.id === target.id) return false;
  // CEO cannot manage or suspend System Admin accounts
  if (target.systemRole === "ADMIN" && actor.systemRole !== "ADMIN") return false;
  if (isGlobalController(actor)) return true;

  const actorRank = getRoleRank(actor.systemRole);
  const targetRank = getRoleRank(target.systemRole);

  if (targetRank >= getRoleRank("CXO")) return false;

  if (actor.systemRole === "CXO") {
    return controlsDepartment(actor, target.departmentCode) && actorRank > targetRank;
  }

  if (
    actor.systemRole === "DIRECTOR" ||
    actor.systemRole === "SENIOR_MANAGER" ||
    actor.systemRole === "MANAGER"
  ) {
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
  if (isGlobalController(actor) || isAuditor(actor)) return true;
  if (controlsDepartment(actor, project.departmentCode)) return true;
  if (actor.departmentCode === "OPERATIONS" && getRoleRank(actor.systemRole) >= getRoleRank("MANAGER")) {
    return true;
  }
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
  if (isAuditor(actor)) return false;
  if (isGlobalController(actor)) return true;
  if (controlsDepartment(actor, project.departmentCode)) return true;
  if (
    (actor.systemRole === "DIRECTOR" ||
      actor.systemRole === "SENIOR_MANAGER" ||
      actor.systemRole === "MANAGER") &&
    (actor.departmentCode === project.departmentCode || actor.departmentCode === "OPERATIONS")
  ) {
    return true;
  }
  return false;
}

export function canCreateProjectInDepartment(
  actor: ActorLike,
  departmentCode: DepartmentCode | string
): boolean {
  if (isAuditor(actor)) return false;
  if (isGlobalController(actor)) return true;
  if (controlsDepartment(actor, departmentCode)) return true;
  if (
    getRoleRank(actor.systemRole) >= getRoleRank("MANAGER") &&
    (actor.departmentCode === departmentCode || actor.departmentCode === "OPERATIONS")
  ) {
    return true;
  }
  return false;
}

export function canManageTeamTasks(
  actor: ActorLike,
  departmentCode: string
): boolean {
  if (isAuditor(actor)) return false;
  if (isGlobalController(actor)) return true;
  if (controlsDepartment(actor, departmentCode)) return true;
  return (
    getRoleRank(actor.systemRole) >= getRoleRank("TEAM_LEAD") &&
    actor.departmentCode === departmentCode
  );
}

export function canVerifyTaskCompletion(
  actor: ActorLike,
  task: Pick<TaskRecord, "departmentCode">
): boolean {
  if (isAuditor(actor)) return false;
  if (isGlobalController(actor)) return true;
  if (controlsDepartment(actor, task.departmentCode)) return true;
  // Managers, Senior Managers, Directors verify completion; Team Leads supervise & assign but Managers+ approve COMPLETED
  return (
    getRoleRank(actor.systemRole) >= getRoleRank("MANAGER") &&
    actor.departmentCode === task.departmentCode
  );
}

export function canUpdateTask(
  actor: ActorLike,
  task: Pick<TaskRecord, "assignedToId" | "createdById" | "departmentCode">
): boolean {
  if (isAuditor(actor)) return false;
  if (canManageTeamTasks(actor, task.departmentCode)) return true;
  return task.assignedToId === actor.id || task.createdById === actor.id;
}

export function canDeleteTask(
  actor: ActorLike,
  task: Pick<TaskRecord, "createdById" | "departmentCode">
): boolean {
  if (isAuditor(actor)) return false;
  if (canManageTeamTasks(actor, task.departmentCode)) return true;
  return (
    getRoleRank(actor.systemRole) >= getRoleRank("SENIOR") &&
    task.createdById === actor.id
  );
}

// ── HR RBAC ──────────────────────────────────────────────────────────────────
export function canApproveStaffingRequests(actor: ActorLike): boolean {
  if (isAuditor(actor)) return false;
  if (isGlobalController(actor)) return true;
  return (
    actor.departmentCode === "HR" &&
    getRoleRank(actor.systemRole) >= getRoleRank("SENIOR")
  );
}

export function canRequestStaffingFromHR(actor: ActorLike): boolean {
  if (isAuditor(actor)) return false;
  if (isGlobalController(actor)) return true;
  return getRoleRank(actor.systemRole) >= getRoleRank("MANAGER");
}

export function canApproveLeaveRequest(
  actor: ActorLike,
  targetDeptCode: string,
  targetUserId: string
): boolean {
  if (isAuditor(actor)) return false;
  if (actor.id === targetUserId) return false;
  if (isGlobalController(actor)) return true;
  if (actor.departmentCode === "HR" && getRoleRank(actor.systemRole) >= getRoleRank("SENIOR")) {
    return true;
  }
  if (controlsDepartment(actor, targetDeptCode)) return true;
  return (
    getRoleRank(actor.systemRole) >= getRoleRank("MANAGER") &&
    actor.departmentCode === targetDeptCode
  );
}

// ── Finance RBAC ─────────────────────────────────────────────────────────────
export function canViewFullFinanceLedger(actor: ActorLike): boolean {
  if (isGlobalController(actor) || isAuditor(actor)) return true;
  return (
    actor.departmentCode === "FINANCE" &&
    getRoleRank(actor.systemRole) >= getRoleRank("SENIOR")
  );
}

export function canProposeSalaryIncrement(
  actor: ActorLike,
  target: Pick<UserRecord, "departmentCode" | "systemRole">
): boolean {
  if (isAuditor(actor)) return false;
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
  if (isAuditor(actor)) return false;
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
  if (isAuditor(actor)) return false;
  if (isGlobalController(actor)) return true;
  if (actor.departmentCode !== "FINANCE") return false;
  if (actor.systemRole === "CXO" || actor.systemRole === "DIRECTOR") return true;
  if (actor.systemRole === "SENIOR_MANAGER" || actor.systemRole === "MANAGER") {
    return amount <= HIGH_EXPENSE_INR_THRESHOLD;
  }
  return false;
}

export function canManageInvoicesAndPayroll(actor: ActorLike): boolean {
  if (isAuditor(actor)) return false;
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
  if (isGlobalController(actor) || isAuditor(actor)) return true;
  if (canViewFullFinanceLedger(actor)) return true;
  if (controlsDepartment(actor, project.departmentCode)) return true;
  return (
    getRoleRank(actor.systemRole) >= getRoleRank("MANAGER") &&
    actor.departmentCode === project.departmentCode
  );
}

// ── Department Specialists & EMS Modules RBAC ────────────────────────────────
export function canManageLegalAndCompliance(actor: ActorLike): boolean {
  if (isAuditor(actor)) return false;
  if (isGlobalController(actor)) return true;
  return (
    actor.departmentCode === "LAW" &&
    getRoleRank(actor.systemRole) >= getRoleRank("SENIOR")
  );
}

export function canManageAdminOps(actor: ActorLike): boolean {
  if (isAuditor(actor)) return false;
  if (isGlobalController(actor)) return true;
  return (
    actor.departmentCode === "ADMIN" &&
    getRoleRank(actor.systemRole) >= getRoleRank("SENIOR")
  );
}

export function canManageItIncidents(actor: ActorLike): boolean {
  if (isAuditor(actor)) return false;
  if (isGlobalController(actor)) return true;
  return (
    actor.departmentCode === "IT" &&
    getRoleRank(actor.systemRole) >= getRoleRank("SENIOR")
  );
}

export function canManageDepartmentModule(
  actor: ActorLike,
  moduleDept: DepartmentCode,
  minRole: SystemRole = "SENIOR"
): boolean {
  if (isAuditor(actor)) return false;
  if (isGlobalController(actor)) return true;
  if (controlsDepartment(actor, moduleDept)) return true;
  return (
    actor.departmentCode === moduleDept &&
    getRoleRank(actor.systemRole) >= getRoleRank(minRole)
  );
}

export function canViewReports(actor: ActorLike): boolean {
  if (isGlobalController(actor) || isAuditor(actor)) return true;
  return (
    getRoleRank(actor.systemRole) >= getRoleRank("TEAM_LEAD") ||
    (["HR", "FINANCE", "LAW", "SECURITY", "OPERATIONS"].includes(actor.departmentCode) &&
      getRoleRank(actor.systemRole) >= getRoleRank("SENIOR"))
  );
}

export function canApproveWorkflowRequest(
  actor: ActorLike,
  request: Pick<ApprovalRequestRecord, "requestedById" | "departmentCode" | "amountInr">,
  stepApproverDepartment: string,
  stepMinRole: SystemRole
): boolean {
  if (isAuditor(actor)) return false;
  // Separation of duties: never approve your own request!
  if (actor.id === request.requestedById) return false;
  if (isGlobalController(actor)) return true;

  const actorRank = getRoleRank(actor.systemRole);
  const minRank = getRoleRank(stepMinRole);

  if (stepApproverDepartment === "REPORTING_MANAGER") {
    return (
      (actor.departmentCode === request.departmentCode ||
        controlsDepartment(actor, request.departmentCode)) &&
      actorRank >= getRoleRank("MANAGER")
    );
  }

  if (stepApproverDepartment === "FINANCE" && request.amountInr && request.amountInr > HIGH_EXPENSE_INR_THRESHOLD) {
    return (
      actor.departmentCode === "FINANCE" &&
      (actor.systemRole === "CXO" || actor.systemRole === "DIRECTOR")
    );
  }

  return (
    (actor.departmentCode === stepApproverDepartment ||
      controlsDepartment(actor, stepApproverDepartment)) &&
    actorRank >= minRank
  );
}

export function canPostAnnouncement(actor: ActorLike): boolean {
  if (isAuditor(actor)) return false;
  if (isGlobalController(actor)) return true;
  return (
    actor.systemRole === "CXO" ||
    actor.systemRole === "DIRECTOR" ||
    actor.systemRole === "SENIOR_MANAGER"
  );
}
