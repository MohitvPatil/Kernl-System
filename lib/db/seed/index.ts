import bcrypt from "bcryptjs";
import { writeTableRaw } from "@/lib/db/json-store";
import type { UserRow } from "@/lib/org-types";
import { buildOrgSeedData } from "./org.seed";
import { buildItSeedData } from "./it.seed";
import { buildHrSeedData } from "./hr.seed";
import { buildFinanceSeedData } from "./finance.seed";
import { buildLawSeedData } from "./law.seed";
import { buildAdminAndSystemSeedData } from "./admin.seed";

export async function seedDataStore() {
  const defaultPasswordHash = await bcrypt.hash("Kernl@2026!", 10);
  const adminPasswordHash = await bcrypt.hash("Mohit@2808", 10);

  const { departments, rawEmployees, managedDepartmentsRows, settings } =
    buildOrgSeedData(defaultPasswordHash, adminPasswordHash);
  const { projects, projectMembers, tasks, comments, itIncidents } = buildItSeedData();

  // Strip managedDepartments so data/core/users.json remains purely flat & relational
  const flatRawUsers: UserRow[] = rawEmployees.map(({ managedDepartments: _m, ...row }) => {
    void _m;
    return row;
  });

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

  await Promise.all([
    // Core org & identity
    writeTableRaw("departments", departments),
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

    // HR & workforce history
    writeTableRaw("staffing_requests", staffingRequests),
    writeTableRaw("hr_leaves", hrLeaves),
    writeTableRaw("employee_team_history", teamHistoryRows),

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

    // Corporate admin & ops
    writeTableRaw("admin_assets", adminAssets),
    writeTableRaw("admin_tickets", adminTickets),
    writeTableRaw("announcements", announcements),

    // System audit, sessions & chat
    writeTableRaw("audit_logs", auditLogs),
    writeTableRaw("refresh_tokens", []),
    writeTableRaw("chat_messages", chatMessages),
  ]);
}
