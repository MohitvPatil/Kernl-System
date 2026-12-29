import type {
  DashboardLayoutRecord,
  DivisionRecord,
  EmployeePositionHistoryRecord,
  LoginHistoryRecord,
  PermissionAction,
  PermissionEntityRecord,
  PositionRecord,
  ReportingRelationshipRecord,
  RoleAssignmentAuditRecord,
  RoleEntityRecord,
  RolePermissionRecord,
  UserDashboardPreferenceRecord,
  UserPermissionOverrideRecord,
  UserRoleAssignmentRecord,
  UserRow,
} from "@/lib/org-types";
import { NOW_ISO, addSeedDays } from "./shared";

export function buildFoundationSeedData(
  users: UserRow[],
  positions: PositionRecord[]
): {
  divisions: DivisionRecord[];
  roles: RoleEntityRecord[];
  permissions: PermissionEntityRecord[];
  rolePermissions: RolePermissionRecord[];
  userRoles: UserRoleAssignmentRecord[];
  userPermissions: UserPermissionOverrideRecord[];
  employeePositions: EmployeePositionHistoryRecord[];
  reportingRelationships: ReportingRelationshipRecord[];
  roleAssignments: RoleAssignmentAuditRecord[];
  dashboardLayouts: DashboardLayoutRecord[];
  userDashboardPrefs: UserDashboardPreferenceRecord[];
  loginHistory: LoginHistoryRecord[];
} {
  const divisions: DivisionRecord[] = [
    { id: "div-it-b2b", code: "DIV-IT-B2B", name: "Enterprise B2B SaaS Engineering", departmentCode: "IT", leadUserId: "usr-it-sr-008", description: "Multi-tenant B2B platforms & Oracle DB clusters.", active: true, createdAt: NOW_ISO, updatedAt: NOW_ISO },
    { id: "div-it-b2c", code: "DIV-IT-B2C", name: "Consumer B2C Web & Mobile Apps", departmentCode: "IT", leadUserId: "usr-it-mgr-010", description: "Consumer checkout, Android/iOS, & growth systems.", active: true, createdAt: NOW_ISO, updatedAt: NOW_ISO },
    { id: "div-it-infra", code: "DIV-IT-INFRA", name: "Cloud Infrastructure & SRE", departmentCode: "IT", leadUserId: "usr-it-mgr-009", description: "OCI Kubernetes, CI/CD, & observability.", active: true, createdAt: NOW_ISO, updatedAt: NOW_ISO },
    { id: "div-hr-ta", code: "DIV-HR-TA", name: "Talent Acquisition & People Operations", departmentCode: "HR", leadUserId: "usr-hr-dir-017", description: "ATS recruiting, onboarding, & employee lifecycle.", active: true, createdAt: NOW_ISO, updatedAt: NOW_ISO },
    { id: "div-fin-fpa", code: "DIV-FIN-FPA", name: "FP&A, Treasury & Tax", departmentCode: "FINANCE", leadUserId: "usr-fin-dir-029", description: "General ledger, GST/TDS, payroll, & budgets.", active: true, createdAt: NOW_ISO, updatedAt: NOW_ISO },
  ];

  const roles: RoleEntityRecord[] = [
    { id: "rol-super-admin", code: "SUPER_ADMIN", name: "Super Administrator", description: "Platform architecture, hierarchy, custom roles, permissions & workflow configuration.", rank: 100, scope: "GLOBAL", mappedSystemRole: "ADMIN", isSystem: true, active: true, createdAt: NOW_ISO, updatedAt: NOW_ISO },
    { id: "rol-ceo", code: "EXECUTIVE_CEO", name: "Executive / Chairman / CEO", description: "Company-wide strategic leadership & final escalation authority.", rank: 100, scope: "GLOBAL", mappedSystemRole: "CEO", isSystem: true, active: true, createdAt: NOW_ISO, updatedAt: NOW_ISO },
    { id: "rol-cxo", code: "EXECUTIVE_CXO", name: "C-Suite Executive (CXO)", description: "Department executive (CTO/CFO/CHRO/COO/CISO/CLO/CMO).", rank: 95, scope: "DEPARTMENT", mappedSystemRole: "CXO", isSystem: true, active: true, createdAt: NOW_ISO, updatedAt: NOW_ISO },
    { id: "rol-dept-head", code: "DEPARTMENT_HEAD", name: "Department Head", description: "Leads divisions, teams, budgets & approvals inside a department.", rank: 75, scope: "DEPARTMENT", mappedSystemRole: "DIRECTOR", isSystem: true, active: true, createdAt: NOW_ISO, updatedAt: NOW_ISO },
    { id: "rol-auditor", code: "AUDITOR", name: "Auditor", description: "Independent read-only audit & compliance inspection role.", rank: 70, scope: "GLOBAL", mappedSystemRole: "AUDITOR", isSystem: true, active: true, createdAt: NOW_ISO, updatedAt: NOW_ISO },
    { id: "rol-sr-mgr", code: "SENIOR_MANAGER", name: "Senior Manager", description: "Multi-team engineering/ops manager.", rank: 60, scope: "DEPARTMENT", mappedSystemRole: "SENIOR_MANAGER", isSystem: true, active: true, createdAt: NOW_ISO, updatedAt: NOW_ISO },
    { id: "rol-mgr", code: "DEPARTMENT_MANAGER", name: "Department Manager", description: "Manages department operations, task assignments & delegated approvals.", rank: 50, scope: "TEAM", mappedSystemRole: "MANAGER", isSystem: true, active: true, createdAt: NOW_ISO, updatedAt: NOW_ISO },
    { id: "rol-tl", code: "TEAM_LEADER", name: "Team Leader", description: "Daily team supervision, task distribution & work review.", rank: 42, scope: "TEAM", mappedSystemRole: "TEAM_LEAD", isSystem: true, active: true, createdAt: NOW_ISO, updatedAt: NOW_ISO },
    { id: "rol-senior", code: "SENIOR_SPECIALIST", name: "Senior Specialist", description: "Senior developer / HR Admin / Finance / Legal / QA specialist.", rank: 35, scope: "INDIVIDUAL", mappedSystemRole: "SENIOR", isSystem: true, active: true, createdAt: NOW_ISO, updatedAt: NOW_ISO },
    { id: "rol-emp", code: "EMPLOYEE", name: "Employee", description: "Standard contributor workspace & Employee Self-Service Portal.", rank: 25, scope: "INDIVIDUAL", mappedSystemRole: "MID", isSystem: true, active: true, createdAt: NOW_ISO, updatedAt: NOW_ISO },
    { id: "rol-intern", code: "INTERN", name: "Intern / Trainee", description: "Restricted project & training tasks plus Employee Portal.", rank: 5, scope: "INDIVIDUAL", mappedSystemRole: "INTERN", isSystem: true, active: true, createdAt: NOW_ISO, updatedAt: NOW_ISO },
    { id: "rol-fin-approver", code: "FINANCE_APPROVER", name: "Finance Approver", description: "Dedicated role for approving expense claims & invoices without changing position.", rank: 55, scope: "DEPARTMENT", mappedSystemRole: "MANAGER", isSystem: false, active: true, createdAt: NOW_ISO, updatedAt: NOW_ISO },
  ];

  const permSpecs: Array<[string, string, string, PermissionAction, string]> = [
    ["org:divisions:view", "org", "divisions", "view", "View company divisions and org tree"],
    ["org:divisions:configure", "org", "divisions", "configure", "Create and configure organizational divisions"],
    ["org:transfers:manage", "org", "transfers", "manage", "Transfer employees across departments and branches"],
    ["org:hierarchy:manage", "org", "hierarchy", "manage", "Update reporting manager relationships"],
    ["positions:catalog:view", "positions", "catalog", "view", "View organizational position catalog"],
    ["positions:catalog:configure", "positions", "catalog", "configure", "Create, edit, or deactivate positions"],
    ["positions:assignments:assign", "positions", "assignments", "assign", "Assign positions to employees"],
    ["roles:custom:configure", "roles", "custom", "configure", "Create custom application roles"],
    ["roles:assignments:assign", "roles", "assignments", "assign", "Assign or revoke roles on user accounts"],
    ["permissions:overrides:manage", "permissions", "overrides", "manage", "Grant or deny granular permission overrides"],
    ["approvals:workflows:configure", "approvals", "workflows", "configure", "Configure multi-stage approval workflows"],
    ["approvals:requests:approve", "approvals", "requests", "approve", "Approve pending workflow steps"],
    ["approvals:requests:reject", "approvals", "requests", "reject", "Reject pending workflow steps"],
    ["finance:expense_claims:view", "finance", "expense_claims", "view", "View expense claims"],
    ["finance:expense_claims:create", "finance", "expense_claims", "create", "Create expense claims"],
    ["finance:expense_claims:approve", "finance", "expense_claims", "approve", "Approve submitted expense claims"],
    ["finance:ledger:view", "finance", "ledger", "view", "View enterprise financial ledger"],
    ["finance:ledger:export", "finance", "ledger", "export", "Export financial ledgers and payroll"],
    ["hr:sensitive_pii:view", "hr", "sensitive_pii", "view", "View sensitive employee PII and salary compensation"],
    ["hr:records:upload", "hr", "records", "upload", "Upload employee resumes and HR documents"],
    ["legal:confidential_docs:view", "legal", "confidential_docs", "view", "View confidential MSA/NDA legal records"],
    ["legal:contracts:approve", "legal", "contracts", "approve", "Sign off and approve legal contracts"],
    ["audit:logs:view", "audit", "logs", "view", "Inspect immutable security & compliance audit logs"],
    ["audit:logs:export", "audit", "logs", "export", "Export compliance audit history"],
    ["dashboards:preferences:configure", "dashboards", "preferences", "configure", "Customize authorized dashboard widgets"],
  ];

  const permissions: PermissionEntityRecord[] = permSpecs.map(([key, mod, resource, action, description], i) => ({
    id: `prm-${i + 1}`,
    key,
    module: mod,
    resource,
    action,
    description,
  }));

  const permIdByKey = new Map(permissions.map((p) => [p.key, p.id]));
  const rolePermissions: RolePermissionRecord[] = [];
  const bind = (roleId: string, keys: string[]) => {
    for (const k of keys) {
      const pid = permIdByKey.get(k);
      if (pid) {
        rolePermissions.push({
          id: `rp-${rolePermissions.length + 1}`,
          roleId,
          permissionId: pid,
          createdAt: NOW_ISO,
        });
      }
    }
  };

  bind("rol-super-admin", permissions.map((p) => p.key));
  bind("rol-ceo", [
    "org:divisions:view", "org:transfers:manage", "org:hierarchy:manage",
    "positions:catalog:view", "positions:assignments:assign",
    "approvals:workflows:configure", "approvals:requests:approve", "approvals:requests:reject",
    "finance:expense_claims:view", "finance:expense_claims:approve", "finance:ledger:view", "finance:ledger:export",
    "hr:sensitive_pii:view", "hr:records:upload",
    "legal:confidential_docs:view", "legal:contracts:approve",
    "audit:logs:view", "audit:logs:export",
    "dashboards:preferences:configure",
  ]);
  bind("rol-cxo", [
    "org:divisions:view", "org:divisions:configure", "org:transfers:manage", "org:hierarchy:manage",
    "positions:catalog:view", "positions:catalog:configure", "positions:assignments:assign",
    "roles:assignments:assign", "approvals:requests:approve", "approvals:requests:reject",
    "finance:expense_claims:view", "finance:expense_claims:approve", "finance:ledger:view",
    "audit:logs:view", "dashboards:preferences:configure",
  ]);
  bind("rol-dept-head", [
    "org:divisions:view", "org:hierarchy:manage", "positions:catalog:view",
    "positions:assignments:assign", "approvals:requests:approve", "approvals:requests:reject",
    "finance:expense_claims:view", "audit:logs:view", "dashboards:preferences:configure",
  ]);
  bind("rol-auditor", [
    "org:divisions:view", "positions:catalog:view", "finance:expense_claims:view",
    "finance:ledger:view", "finance:ledger:export", "audit:logs:view", "audit:logs:export",
    "legal:confidential_docs:view", "dashboards:preferences:configure",
  ]);
  bind("rol-sr-mgr", [
    "org:divisions:view", "positions:catalog:view", "approvals:requests:approve",
    "approvals:requests:reject", "finance:expense_claims:view", "dashboards:preferences:configure",
  ]);
  bind("rol-mgr", [
    "org:divisions:view", "positions:catalog:view", "approvals:requests:approve",
    "approvals:requests:reject", "finance:expense_claims:view", "dashboards:preferences:configure",
  ]);
  bind("rol-tl", ["positions:catalog:view", "finance:expense_claims:create", "dashboards:preferences:configure"]);
  bind("rol-senior", ["positions:catalog:view", "finance:expense_claims:create", "dashboards:preferences:configure"]);
  bind("rol-emp", ["positions:catalog:view", "finance:expense_claims:create", "dashboards:preferences:configure"]);
  bind("rol-intern", ["dashboards:preferences:configure"]);
  bind("rol-fin-approver", ["finance:expense_claims:view", "finance:expense_claims:approve", "finance:ledger:view", "finance:ledger:export", "approvals:requests:approve"]);

  const roleIdBySystem: Record<string, string> = {
    ADMIN: "rol-super-admin",
    CEO: "rol-ceo",
    CXO: "rol-cxo",
    DIRECTOR: "rol-dept-head",
    AUDITOR: "rol-auditor",
    SENIOR_MANAGER: "rol-sr-mgr",
    MANAGER: "rol-mgr",
    TEAM_LEAD: "rol-tl",
    SENIOR: "rol-senior",
    MID: "rol-emp",
    JUNIOR: "rol-emp",
    INTERN: "rol-intern",
  };

  const userRoles: UserRoleAssignmentRecord[] = [];
  const roleAssignments: RoleAssignmentAuditRecord[] = [];

  for (const u of users) {
    const roleId = roleIdBySystem[u.systemRole] ?? "rol-emp";
    userRoles.push({
      id: `ur-${userRoles.length + 1}`,
      userId: u.id,
      roleId,
      scopeDepartmentCode: u.systemRole === "ADMIN" || u.systemRole === "CEO" || u.systemRole === "AUDITOR" ? null : u.departmentCode,
      scopeBranchId: null,
      isTemporary: false,
      delegatedById: null,
      expiresAt: null,
      active: true,
      grantedById: "usr-admin-001",
      grantedAt: u.createdAt,
      revokedAt: null,
    });
    roleAssignments.push({
      id: `ra-${roleAssignments.length + 1}`,
      userId: u.id,
      roleId,
      roleCode: roleId.replace("rol-", "").toUpperCase(),
      eventType: "GRANTED",
      actorId: "usr-admin-001",
      notes: "Initial organizational role binding",
      createdAt: u.createdAt,
    });
  }

  // Example multi-role temporary delegation: Finance Manager also delegated temporary FINANCE_APPROVER role
  userRoles.push({
    id: `ur-${userRoles.length + 1}`,
    userId: "usr-fin-mgr-030",
    roleId: "rol-fin-approver",
    scopeDepartmentCode: "FINANCE",
    scopeBranchId: null,
    isTemporary: true,
    delegatedById: "usr-cfo-006",
    expiresAt: addSeedDays(30),
    active: true,
    grantedById: "usr-cfo-006",
    grantedAt: NOW_ISO,
    revokedAt: null,
  });

  const posByTitle = new Map(positions.map((p) => [p.title.toLowerCase(), p]));
  const employeePositions: EmployeePositionHistoryRecord[] = users.map((u, idx) => {
    const matchedPos =
      posByTitle.get(u.position.toLowerCase()) ??
      positions.find((p) => p.departmentCode === u.departmentCode) ??
      positions[0];
    return {
      id: `ep-${idx + 1}`,
      userId: u.id,
      positionId: matchedPos.id,
      positionTitle: u.position,
      departmentCode: u.departmentCode,
      branchId: u.departmentCode === "FINANCE" ? "brn-mum" : "brn-blr",
      divisionId: u.departmentCode === "IT" ? "div-it-b2b" : null,
      teamId: null,
      isPrimary: true,
      effectiveFrom: u.joinedDate ? `${u.joinedDate}T00:00:00.000Z` : NOW_ISO,
      effectiveTo: null,
      assignedById: "usr-admin-001",
      changeReason: "Initial organizational placement",
    };
  });

  const reportingRelationships: ReportingRelationshipRecord[] = users
    .filter((u) => Boolean(u.reportsToId))
    .map((u, idx) => ({
      id: `rep-${idx + 1}`,
      employeeId: u.id,
      managerId: u.reportsToId!,
      relationshipType: "PRIMARY",
      effectiveFrom: u.joinedDate ? `${u.joinedDate}T00:00:00.000Z` : NOW_ISO,
      effectiveTo: null,
      createdById: "usr-admin-001",
    }));

  const dashboardLayouts: DashboardLayoutRecord[] = [
    {
      id: "dl-default",
      layoutKey: "DEFAULT",
      title: "Dynamic Role-Adaptive EMS Dashboard",
      description: "Widgets are dynamically resolved and filtered by active permissions.",
      widgetIds: [
        "stat-summary",
        "dept-performance",
        "pending-approvals",
        "finance-chart",
        "task-verification",
        "reports-summary",
        "audit-timeline",
        "quick-actions",
        "notifications-feed",
        "calendar-schedule",
      ],
      updatedAt: NOW_ISO,
    },
  ];

  const loginHistory: LoginHistoryRecord[] = [
    {
      id: "lh-1",
      userId: "usr-admin-001",
      email: "mohit@kernl.admin",
      success: true,
      ipAddress: "10.10.1.5",
      userAgent: "Chrome/Desktop",
      mfaVerified: true,
      createdAt: addSeedDays(-1),
    },
  ];

  return {
    divisions,
    roles,
    permissions,
    rolePermissions,
    userRoles,
    userPermissions: [],
    employeePositions,
    reportingRelationships,
    roleAssignments,
    dashboardLayouts,
    userDashboardPrefs: [],
    loginHistory,
  };
}
