import type { Permission, SystemRole, UserRecord } from "@/lib/org-types";

export const ROLE_META: Record<
  SystemRole,
  {
    label: string;
    rank: number;
    description: string;
    scope: "GLOBAL" | "DEPARTMENT" | "TEAM" | "INDIVIDUAL";
    badgeClass: string;
  }
> = {
  ADMIN: {
    label: "Super Admin",
    rank: 100,
    description: "Technical platform, positions, branches, RBAC, and system configuration governance.",
    scope: "GLOBAL",
    badgeClass: "bg-gray-900 text-white dark:bg-white dark:text-gray-900",
  },
  CEO: {
    label: "Chairman / CEO",
    rank: 100,
    description: "Chief Executive Officer / Chairman with full enterprise visibility and strategic approvals.",
    scope: "GLOBAL",
    badgeClass: "bg-amber-600 text-white dark:bg-amber-500 dark:text-gray-950",
  },
  CXO: {
    label: "CXO (Executive)",
    rank: 95,
    description: "Executive C-Suite (COO, CTO, CFO, CHRO, CISO, CLO, CMO, CAO) with full dept control.",
    scope: "DEPARTMENT",
    badgeClass: "bg-indigo-600 text-white dark:bg-indigo-500",
  },
  DIRECTOR: {
    label: "Department Head",
    rank: 75,
    description: "Head of Department / VP overseeing budgets, staffing, compliance, and approvals in dept.",
    scope: "DEPARTMENT",
    badgeClass: "bg-purple-600 text-white dark:bg-purple-500",
  },
  AUDITOR: {
    label: "Auditor",
    rank: 70,
    description: "Independent read-only audit & compliance reviewer across logs, finance, security, and legal.",
    scope: "GLOBAL",
    badgeClass: "bg-teal-700 text-white dark:bg-teal-600",
  },
  SENIOR_MANAGER: {
    label: "Senior Manager",
    rank: 60,
    description: "Multi-pod engineering/operations manager approving deliverables, workflows, and priorities.",
    scope: "TEAM",
    badgeClass: "bg-sky-600 text-white dark:bg-sky-500",
  },
  MANAGER: {
    label: "Manager",
    rank: 50,
    description: "Department / Project Manager assigning tasks, managing records, and verifying completions.",
    scope: "TEAM",
    badgeClass: "bg-blue-600 text-white dark:bg-blue-500",
  },
  TEAM_LEAD: {
    label: "Team Leader",
    rank: 42,
    description: "Level 4 Technical/Team Lead supervising daily squad work, code reviews, and escalations.",
    scope: "TEAM",
    badgeClass: "bg-cyan-600 text-white dark:bg-cyan-500",
  },
  SENIOR: {
    label: "Senior Specialist",
    rank: 35,
    description: "Level 5 Senior Developer / HR / Finance / QA / Security / Sales specialist.",
    scope: "INDIVIDUAL",
    badgeClass: "bg-emerald-600 text-white dark:bg-emerald-500",
  },
  MID: {
    label: "Associate / Mid",
    rank: 25,
    description: "Level 6 Software Developer, QA, Analyst, or Executive executing assigned workflows.",
    scope: "INDIVIDUAL",
    badgeClass: "bg-slate-600 text-white dark:bg-slate-500",
  },
  JUNIOR: {
    label: "Junior / SDE-1",
    rank: 15,
    description: "Junior contributor completing assigned tasks and submitting work for verification.",
    scope: "INDIVIDUAL",
    badgeClass: "bg-zinc-200 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200",
  },
  INTERN: {
    label: "Intern / Trainee",
    rank: 5,
    description: "Restricted trainee access: assigned tasks/projects, portal leave/tickets, and team chat.",
    scope: "INDIVIDUAL",
    badgeClass: "bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-300",
  },
};

export const ALL_ROLES: SystemRole[] = [
  "ADMIN",
  "CEO",
  "CXO",
  "DIRECTOR",
  "AUDITOR",
  "SENIOR_MANAGER",
  "MANAGER",
  "TEAM_LEAD",
  "SENIOR",
  "MID",
  "JUNIOR",
  "INTERN",
];

export const ROLE_PERMISSIONS: Record<SystemRole, Permission[]> = {
  ADMIN: [
    "org:manage_all",
    "org:manage_departments",
    "org:manage_roles",
    "positions:manage",
    "branches:manage",
    "employees:view_directory",
    "employees:view_sensitive",
    "employees:create",
    "employees:edit_role",
    "employees:remove",
    "employees:invite",
    "projects:view",
    "projects:create",
    "projects:edit",
    "projects:delete",
    "projects:manage_members",
    "tasks:view",
    "tasks:create",
    "tasks:assign",
    "tasks:update_any",
    "tasks:update_own",
    "tasks:delete",
    "approvals:view",
    "approvals:submit",
    "approvals:approve",
    "reports:view",
    "reports:export",
    "portal:view",
    "audit:view",
    "settings:manage",
    "finance:view",
    "hr:manage",
    "operations:manage",
    "sales:manage",
    "procurement:manage",
    "qa:manage",
    "security:manage",
    "support:manage",
  ],
  CEO: [
    "org:manage_departments",
    "employees:view_directory",
    "employees:view_sensitive",
    "employees:create",
    "employees:remove",
    "employees:invite",
    "projects:view",
    "projects:create",
    "projects:edit",
    "projects:delete",
    "projects:manage_members",
    "tasks:view",
    "tasks:create",
    "tasks:assign",
    "tasks:update_any",
    "tasks:update_own",
    "tasks:delete",
    "approvals:view",
    "approvals:submit",
    "approvals:approve",
    "reports:view",
    "reports:export",
    "portal:view",
    "audit:view",
    "finance:view",
    "hr:manage",
    "operations:manage",
    "sales:manage",
    "procurement:manage",
    "qa:manage",
    "security:manage",
    "support:manage",
  ],
  CXO: [
    "org:manage_departments",
    "org:manage_roles",
    "positions:manage",
    "employees:view_directory",
    "employees:view_sensitive",
    "employees:create",
    "employees:edit_role",
    "employees:remove",
    "employees:invite",
    "projects:view",
    "projects:create",
    "projects:edit",
    "projects:delete",
    "projects:manage_members",
    "tasks:view",
    "tasks:create",
    "tasks:assign",
    "tasks:update_any",
    "tasks:update_own",
    "tasks:delete",
    "approvals:view",
    "approvals:submit",
    "approvals:approve",
    "reports:view",
    "reports:export",
    "portal:view",
    "audit:view",
    "finance:view",
    "hr:manage",
  ],
  DIRECTOR: [
    "org:manage_roles",
    "employees:view_directory",
    "employees:create",
    "employees:edit_role",
    "employees:invite",
    "projects:view",
    "projects:create",
    "projects:edit",
    "projects:delete",
    "projects:manage_members",
    "tasks:view",
    "tasks:create",
    "tasks:assign",
    "tasks:update_any",
    "tasks:update_own",
    "tasks:delete",
    "approvals:view",
    "approvals:submit",
    "approvals:approve",
    "reports:view",
    "reports:export",
    "portal:view",
    "audit:view",
  ],
  AUDITOR: [
    "employees:view_directory",
    "projects:view",
    "tasks:view",
    "approvals:view",
    "reports:view",
    "reports:export",
    "portal:view",
    "audit:view",
    "finance:view",
  ],
  SENIOR_MANAGER: [
    "employees:view_directory",
    "employees:invite",
    "employees:edit_role",
    "projects:view",
    "projects:create",
    "projects:edit",
    "projects:manage_members",
    "tasks:view",
    "tasks:create",
    "tasks:assign",
    "tasks:update_any",
    "tasks:update_own",
    "tasks:delete",
    "approvals:view",
    "approvals:submit",
    "approvals:approve",
    "reports:view",
    "reports:export",
    "portal:view",
  ],
  MANAGER: [
    "employees:view_directory",
    "employees:invite",
    "employees:edit_role",
    "projects:view",
    "projects:create",
    "projects:edit",
    "projects:manage_members",
    "tasks:view",
    "tasks:create",
    "tasks:assign",
    "tasks:update_any",
    "tasks:update_own",
    "tasks:delete",
    "approvals:view",
    "approvals:submit",
    "approvals:approve",
    "reports:view",
    "reports:export",
    "portal:view",
  ],
  TEAM_LEAD: [
    "employees:view_directory",
    "projects:view",
    "tasks:view",
    "tasks:create",
    "tasks:assign",
    "tasks:update_any",
    "tasks:update_own",
    "approvals:view",
    "approvals:submit",
    "reports:view",
    "portal:view",
  ],
  SENIOR: [
    "employees:view_directory",
    "projects:view",
    "tasks:view",
    "tasks:create",
    "tasks:update_own",
    "approvals:view",
    "approvals:submit",
    "reports:view",
    "portal:view",
  ],
  MID: [
    "employees:view_directory",
    "projects:view",
    "tasks:view",
    "tasks:create",
    "tasks:update_own",
    "approvals:view",
    "approvals:submit",
    "portal:view",
  ],
  JUNIOR: [
    "employees:view_directory",
    "projects:view",
    "tasks:view",
    "tasks:create",
    "tasks:update_own",
    "approvals:view",
    "approvals:submit",
    "portal:view",
  ],
  INTERN: [
    "employees:view_directory",
    "projects:view",
    "tasks:view",
    "tasks:update_own",
    "approvals:view",
    "approvals:submit",
    "portal:view",
  ],
};

export type ActorLike = Pick<
  UserRecord,
  "id" | "systemRole" | "departmentCode" | "managedDepartments"
> & { position?: string };

export function isSystemAdmin(actor: ActorLike): boolean {
  return actor.systemRole === "ADMIN";
}

export function isExecutiveCeo(actor: ActorLike): boolean {
  return actor.systemRole === "CEO";
}

export function isGlobalController(actor: ActorLike): boolean {
  return actor.systemRole === "ADMIN" || actor.systemRole === "CEO";
}

export function isAuditor(actor: ActorLike): boolean {
  return actor.systemRole === "AUDITOR";
}

export function getRoleRank(role: SystemRole): number {
  return ROLE_META[role]?.rank ?? 0;
}

export function getControlledDepartments(actor: ActorLike): string[] {
  if (isGlobalController(actor)) return ["*"];
  if (actor.systemRole === "CXO") {
    return actor.managedDepartments?.length
      ? Array.from(new Set([actor.departmentCode, ...actor.managedDepartments]))
      : [actor.departmentCode];
  }
  if (
    actor.systemRole === "DIRECTOR" ||
    actor.systemRole === "SENIOR_MANAGER" ||
    actor.systemRole === "MANAGER"
  ) {
    return [actor.departmentCode];
  }
  return [];
}

export function controlsDepartment(actor: ActorLike, departmentCode: string): boolean {
  if (isGlobalController(actor)) return true;
  if (actor.systemRole === "CXO") {
    const depts = getControlledDepartments(actor);
    return depts.includes("*") || depts.includes(departmentCode);
  }
  return false;
}

export function getEffectivePermissions(actor: ActorLike): Permission[] {
  const base = new Set<Permission>(ROLE_PERMISSIONS[actor.systemRole] ?? []);
  const rank = getRoleRank(actor.systemRole);

  if (actor.systemRole === "AUDITOR") {
    return Array.from(base);
  }

  if (actor.departmentCode === "HR" && rank >= getRoleRank("SENIOR")) {
    base.add("hr:manage");
    base.add("employees:view_sensitive");
    base.add("employees:create");
    base.add("employees:invite");
    base.add("positions:manage");
    base.add("reports:view");
    base.add("reports:export");
  }
  if (actor.departmentCode === "FINANCE" && rank >= getRoleRank("SENIOR")) {
    base.add("finance:view");
    base.add("employees:view_sensitive");
    base.add("reports:view");
    base.add("reports:export");
  }
  if (actor.departmentCode === "LAW" && rank >= getRoleRank("SENIOR")) {
    base.add("audit:view");
    base.add("reports:view");
  }
  if (actor.departmentCode === "OPERATIONS" && rank >= getRoleRank("TEAM_LEAD")) {
    base.add("operations:manage");
  }
  if (actor.departmentCode === "SALES" && rank >= getRoleRank("TEAM_LEAD")) {
    base.add("sales:manage");
  }
  if (actor.departmentCode === "PROCUREMENT" && rank >= getRoleRank("SENIOR")) {
    base.add("procurement:manage");
  }
  if (actor.departmentCode === "QA" && rank >= getRoleRank("SENIOR")) {
    base.add("qa:manage");
  }
  if (actor.departmentCode === "SECURITY" && rank >= getRoleRank("SENIOR")) {
    base.add("security:manage");
    base.add("audit:view");
  }
  if (actor.departmentCode === "SUPPORT" && rank >= getRoleRank("TEAM_LEAD")) {
    base.add("support:manage");
  }

  return Array.from(base);
}

export function hasPermission(actor: ActorLike, permission: Permission): boolean {
  return getEffectivePermissions(actor).includes(permission);
}

export function canAccessControlConsole(actor: ActorLike): boolean {
  if (isAuditor(actor)) return true;
  return (
    isGlobalController(actor) ||
    actor.systemRole === "CXO" ||
    actor.systemRole === "DIRECTOR" ||
    actor.systemRole === "SENIOR_MANAGER" ||
    actor.systemRole === "MANAGER" ||
    (actor.departmentCode === "HR" && getRoleRank(actor.systemRole) >= getRoleRank("SENIOR"))
  );
}

export function getAssignableRoles(actor: ActorLike): SystemRole[] {
  // CEO cannot be Admin and cannot assign Admin role
  if (actor.systemRole === "ADMIN") return ALL_ROLES.filter((r) => r !== "CEO");
  if (actor.systemRole === "CEO") return ALL_ROLES.filter((r) => r !== "ADMIN");
  if (actor.systemRole === "CXO") {
    return ["DIRECTOR", "SENIOR_MANAGER", "MANAGER", "TEAM_LEAD", "SENIOR", "MID", "JUNIOR", "INTERN"];
  }
  if (actor.systemRole === "DIRECTOR") {
    return ["SENIOR_MANAGER", "MANAGER", "TEAM_LEAD", "SENIOR", "MID", "JUNIOR", "INTERN"];
  }
  if (actor.systemRole === "SENIOR_MANAGER") {
    return ["MANAGER", "TEAM_LEAD", "SENIOR", "MID", "JUNIOR", "INTERN"];
  }
  if (actor.systemRole === "MANAGER") {
    return ["TEAM_LEAD", "SENIOR", "MID", "JUNIOR", "INTERN"];
  }
  if (actor.departmentCode === "HR" && actor.systemRole === "SENIOR") {
    return ["TEAM_LEAD", "SENIOR", "MID", "JUNIOR", "INTERN"];
  }
  return [];
}

/** Legacy helper preserved for compatibility */
export function canManage(role: SystemRole | string): boolean {
  return ["ADMIN", "CEO", "CXO", "DIRECTOR", "SENIOR_MANAGER", "MANAGER"].includes(role);
}
