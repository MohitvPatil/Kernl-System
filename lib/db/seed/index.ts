import bcrypt from "bcryptjs";
import { writeTableRaw } from "@/lib/db/json-store";
import type { UserRow } from "@/lib/org-types";
import { buildOrgSeedData } from "./org.seed";
import { buildItSeedData } from "./it.seed";
import { buildHrSeedData } from "./hr.seed";
import { buildFinanceSeedData } from "./finance.seed";
import { buildLawSeedData } from "./law.seed";
import { buildAdminAndSystemSeedData } from "./admin.seed";
import { buildEmsSeedData } from "./ems.seed";
import { buildFoundationSeedData } from "./foundation.seed";

export async function seedDataStore() {
  const defaultPasswordHash = await bcrypt.hash("Kernl@2026!", 10);
  const adminPasswordHash = await bcrypt.hash("Mohit@2808", 10);

  const { departments, teams, rawEmployees, managedDepartmentsRows, settings } =
    buildOrgSeedData(defaultPasswordHash, adminPasswordHash);

  const flatRawUsers: UserRow[] = rawEmployees.map(({ managedDepartments: _m, ...row }) => {
    void _m;
    return row;
  });

  const { projects, projectMembers, tasks, comments, itIncidents } =
    buildItSeedData(flatRawUsers);

  const { users, teamHistoryRows, staffingRequests, hrLeaves } = buildHrSeedData(
    flatRawUsers,
    projects,
    projectMembers
  );

  const {
    salaryIncrements,
    financeInvoices,
    financeExpenses,
    departmentBudgets,
    payrollRuns,
    payrollEntries,
  } = buildFinanceSeedData(users);

  const { legalContracts, complianceItems } = buildLawSeedData();
  const { adminAssets, adminTickets, announcements, auditLogs, chatMessages } =
    buildAdminAndSystemSeedData(
      departments.map((d) => d.code),
      users.length
    );

  const ems = buildEmsSeedData(users);
  const foundation = buildFoundationSeedData(users, ems.positions);

  await Promise.all([
    // Core org & identity
    writeTableRaw("departments", departments),
    writeTableRaw("branches", ems.branches),
    writeTableRaw("divisions", foundation.divisions),
    writeTableRaw("positions", ems.positions),
    writeTableRaw("roles", foundation.roles),
    writeTableRaw("permissions", foundation.permissions),
    writeTableRaw("role_permissions", foundation.rolePermissions),
    writeTableRaw("user_roles", foundation.userRoles),
    writeTableRaw("user_permissions", foundation.userPermissions),
    writeTableRaw("employee_positions", foundation.employeePositions),
    writeTableRaw("reporting_relationships", foundation.reportingRelationships),
    writeTableRaw("holidays", ems.holidays),
    writeTableRaw("teams", teams),
    writeTableRaw("users", users),
    writeTableRaw("user_managed_departments", managedDepartmentsRows),
    writeTableRaw("invites", []),
    writeTableRaw("settings", settings),

    // IT & delivery
    writeTableRaw("projects", projects),
    writeTableRaw("project_members", projectMembers),
    writeTableRaw("tasks", tasks),
    writeTableRaw("comments", comments),
    writeTableRaw("it_incidents", itIncidents),
    writeTableRaw("software_licenses", ems.softwareLicenses),

    // HR & workforce history
    writeTableRaw("staffing_requests", staffingRequests),
    writeTableRaw("hr_leaves", hrLeaves),
    writeTableRaw("employee_team_history", teamHistoryRows),
    writeTableRaw("attendance", ems.attendance),
    writeTableRaw("jobs", ems.jobs),
    writeTableRaw("candidates", ems.candidates),
    writeTableRaw("appraisals", ems.appraisals),
    writeTableRaw("grievances", ems.grievances),
    writeTableRaw("policies", ems.policies),

    // Finance & payroll
    writeTableRaw("department_budgets", departmentBudgets),
    writeTableRaw("finance_invoices", financeInvoices),
    writeTableRaw("finance_expenses", financeExpenses),
    writeTableRaw("salary_increments", salaryIncrements),
    writeTableRaw("payroll_runs", payrollRuns),
    writeTableRaw("payroll_entries", payrollEntries),

    // Law & compliance
    writeTableRaw("legal_contracts", legalContracts),
    writeTableRaw("compliance_items", complianceItems),

    // Corporate admin & facilities
    writeTableRaw("admin_assets", adminAssets),
    writeTableRaw("admin_tickets", adminTickets),
    writeTableRaw("announcements", announcements),
    writeTableRaw("meeting_rooms", ems.meetingRooms),
    writeTableRaw("room_bookings", ems.roomBookings),
    writeTableRaw("visitors", ems.visitors),
    writeTableRaw("travel_requests", ems.travelRequests),

    // Operations, Sales, Procurement, QA, Security, Support
    writeTableRaw("sprints", ems.sprints),
    writeTableRaw("timesheets", ems.timesheets),
    writeTableRaw("clients", ems.clients),
    writeTableRaw("leads", ems.leads),
    writeTableRaw("proposals", ems.proposals),
    writeTableRaw("vendors", ems.vendors),
    writeTableRaw("purchase_orders", ems.purchaseOrders),
    writeTableRaw("test_cases", ems.testCases),
    writeTableRaw("defects", ems.defects),
    writeTableRaw("security_incidents", ems.securityIncidents),
    writeTableRaw("vulnerabilities", ems.vulnerabilities),
    writeTableRaw("access_reviews", ems.accessReviews),
    writeTableRaw("support_tickets", ems.supportTickets),

    // System workflows, dashboards, notifications, audit, sessions & chat
    writeTableRaw("approval_workflows", ems.approvalWorkflows),
    writeTableRaw("approval_requests", ems.approvalRequests),
    writeTableRaw("dashboard_layouts", foundation.dashboardLayouts),
    writeTableRaw("user_dashboard_prefs", foundation.userDashboardPrefs),
    writeTableRaw("role_assignments", foundation.roleAssignments),
    writeTableRaw("login_history", foundation.loginHistory),
    writeTableRaw("notifications", ems.notifications),
    writeTableRaw("audit_logs", auditLogs),
    writeTableRaw("refresh_tokens", []),
    writeTableRaw("chat_messages", chatMessages),
  ]);
}
