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
    label: "System Admin",
    rank: 100,
    description: "Unrestricted platform, security, database, and organizational control.",
    scope: "GLOBAL",
    badgeClass: "bg-gray-900 text-white dark:bg-white dark:text-gray-900",
  },
  CEO: {
    label: "CEO",
    rank: 100,
    description: "Chief Executive Officer with complete authority across every department and user.",
    scope: "GLOBAL",
    badgeClass: "bg-amber-600 text-white dark:bg-amber-500 dark:text-gray-950",
  },
  CXO: {
    label: "CXO (Dept Executive)",
    rank: 80,
    description: "C-Suite leader (CTO, CHRO, CLO, CFO, CAO) with full control over their assigned department.",
    scope: "DEPARTMENT",
    badgeClass: "bg-indigo-600 text-white dark:bg-indigo-500",
  },
  DIRECTOR: {
    label: "VP / Director",
    rank: 65,
    description: "Department head overseeing strategy, projects, staffing, and approvals in their department.",
    scope: "DEPARTMENT",
    badgeClass: "bg-purple-600 text-white dark:bg-purple-500",
  },
  MANAGER: {
    label: "Manager",
    rank: 50,
    description: "Manages projects, sprint execution, task assignments, and team members in their department.",
    scope: "TEAM",
    badgeClass: "bg-blue-600 text-white dark:bg-blue-500",
  },
  SENIOR: {
    label: "Senior / Lead",
    rank: 35,
    description: "Senior specialist (Senior Eng, Senior HR, Senior Analyst); creates & assigns tasks, mentors juniors/interns.",
    scope: "TEAM",
    badgeClass: "bg-emerald-600 text-white dark:bg-emerald-500",
  },
  MID: {
    label: "Mid-Level",
    rank: 25,
    description: "Standard contributor executing projects and tasks within their department.",
    scope: "INDIVIDUAL",
    badgeClass: "bg-slate-600 text-white dark:bg-slate-500",
  },
  JUNIOR: {
    label: "Junior",
    rank: 15,
    description: "Junior staff with task execution rights; cannot delete projects or edit roles.",
    scope: "INDIVIDUAL",
    badgeClass: "bg-zinc-200 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200",
  },
  INTERN: {
    label: "Intern",
    rank: 5,
    description: "Restricted trainee access: view assigned projects, update own assigned tasks and comment only.",
    scope: "INDIVIDUAL",
    badgeClass: "bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-300",
  },
};

export const ALL_ROLES: SystemRole[] = [
  "ADMIN",
  "CEO",
  "CXO",
  "DIRECTOR",
  "MANAGER",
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
    "audit:view",
    "settings:manage",
    "finance:view",
    "hr:manage",
  ],
  CEO: [
    "org:manage_all",
    "org:manage_departments",
    "org:manage_roles",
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
    "audit:view",
    "settings:manage",
    "finance:view",
    "hr:manage",
  ],
  CXO: [
    "org:manage_roles",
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
    "audit:view",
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
    "audit:view",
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
  ],
  SENIOR: [
    "employees:view_directory",
    "projects:view",
    "projects:create",
    "projects:edit",
    "tasks:view",
    "tasks:create",
    "tasks:assign",
    "tasks:update_any",
    "tasks:update_own",
  ],
  MID: [
    "employees:view_directory",
    "projects:view",
    "tasks:view",
    "tasks:create",
    "tasks:update_own",
  ],
  JUNIOR: [
    "employees:view_directory",
    "projects:view",
    "tasks:view",
    "tasks:create",
    "tasks:update_own",
  ],
  INTERN: [
    "employees:view_directory",
    "projects:view",
    "tasks:view",
    "tasks:update_own",
  ],
};

export type ActorLike = Pick<
  UserRecord,
  "id" | "systemRole" | "departmentCode" | "managedDepartments"
>;

export function isGlobalController(actor: ActorLike): boolean {
  return actor.systemRole === "ADMIN" || actor.systemRole === "CEO";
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
    actor.systemRole === "MANAGER" ||
    actor.systemRole === "SENIOR"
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

  if (actor.departmentCode === "HR" && rank >= getRoleRank("SENIOR")) {
    base.add("hr:manage");
    base.add("employees:view_sensitive");
    base.add("employees:create");
    base.add("employees:invite");
  }
  if (actor.departmentCode === "FINANCE" && rank >= getRoleRank("SENIOR")) {
    base.add("finance:view");
    base.add("employees:view_sensitive");
  }
  if (actor.departmentCode === "LAW" && rank >= getRoleRank("SENIOR")) {
    base.add("audit:view");
  }

  return Array.from(base);
}

export function hasPermission(actor: ActorLike, permission: Permission): boolean {
  return getEffectivePermissions(actor).includes(permission);
}

export function canAccessControlConsole(actor: ActorLike): boolean {
  return (
    isGlobalController(actor) ||
    actor.systemRole === "CXO" ||
    actor.systemRole === "DIRECTOR" ||
    actor.systemRole === "MANAGER" ||
    (actor.departmentCode === "HR" && getRoleRank(actor.systemRole) >= getRoleRank("SENIOR"))
  );
}

export function getAssignableRoles(actor: ActorLike): SystemRole[] {
  if (isGlobalController(actor)) return ALL_ROLES;
  if (actor.systemRole === "CXO") {
    return ["DIRECTOR", "MANAGER", "SENIOR", "MID", "JUNIOR", "INTERN"];
  }
  if (actor.systemRole === "DIRECTOR") {
    return ["MANAGER", "SENIOR", "MID", "JUNIOR", "INTERN"];
  }
  if (actor.systemRole === "MANAGER") {
    return ["SENIOR", "MID", "JUNIOR", "INTERN"];
  }
  if (actor.departmentCode === "HR" && actor.systemRole === "SENIOR") {
    return ["MID", "JUNIOR", "INTERN"];
  }
  return [];
}

/** Legacy helper preserved for compatibility */
export function canManage(role: SystemRole | string): boolean {
  return ["ADMIN", "CEO", "CXO", "DIRECTOR", "MANAGER"].includes(role);
}
