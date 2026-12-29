import { NextResponse } from "next/server";
import { apiError, isApiResponse, requireUser } from "@/lib/api";
import { buildExcelWorkbookXml, buildReportPdfBuffer } from "@/lib/report-export";
import {
  approvalRequestsRepo,
  attendanceRepo,
  clientsRepo,
  complianceRepo,
  defectsRepo,
  departmentBudgetsRepo,
  departmentsRepo,
  financeExpensesRepo,
  financeInvoicesRepo,
  hrLeavesRepo,
  itIncidentsRepo,
  jobsRepo,
  leadsRepo,
  legalContractsRepo,
  payrollRunsRepo,
  projectsRepo,
  purchaseOrdersRepo,
  securityIncidentsRepo,
  sprintsRepo,
  supportTicketsRepo,
  tasksRepo,
  testCasesRepo,
  usersRepo,
  vulnerabilitiesRepo,
} from "@/lib/db/repositories";
import {
  canManageLegalAndCompliance,
  canViewFullFinanceLedger,
  canViewReports,
  controlsDepartment,
  hasPermission,
  isAuditor,
  isGlobalController,
} from "@/lib/rbac";

export async function GET(req: Request) {
  const actor = await requireUser();
  if (isApiResponse(actor)) return actor;

  if (!canViewReports(actor)) {
    return apiError("Forbidden: reporting access requires Team Lead, Senior Specialist, Manager, CXO, Auditor, or CEO/Admin", 403);
  }

  const { searchParams } = new URL(req.url);
  const format = searchParams.get("format");

  const globalOrAudit = isGlobalController(actor) || isAuditor(actor);
  const canFinance = canViewFullFinanceLedger(actor);
  const canLegal = globalOrAudit || isAuditor(actor) || actor.departmentCode === "LAW" || canManageLegalAndCompliance(actor);

  const [
    departments,
    users,
    projects,
    tasks,
    approvals,
    attendance,
    leaves,
    jobs,
    budgets,
    invoices,
    expenses,
    payrollRuns,
    contracts,
    compliance,
    itIncidents,
    sprints,
    clients,
    leads,
    purchaseOrders,
    testCases,
    defects,
    secIncidents,
    vulnerabilities,
    supportTickets,
  ] = await Promise.all([
    departmentsRepo.list(),
    usersRepo.listActive(),
    projectsRepo.list(),
    tasksRepo.list(),
    approvalRequestsRepo.list(),
    attendanceRepo.list(),
    hrLeavesRepo.list(),
    jobsRepo.list(),
    departmentBudgetsRepo.list(),
    canFinance ? financeInvoicesRepo.list() : Promise.resolve([]),
    canFinance ? financeExpensesRepo.list() : Promise.resolve([]),
    canFinance ? payrollRunsRepo.list() : Promise.resolve([]),
    canLegal ? legalContractsRepo.list() : Promise.resolve([]),
    canLegal ? complianceRepo.list() : Promise.resolve([]),
    itIncidentsRepo.list(),
    sprintsRepo.list(),
    clientsRepo.list(),
    leadsRepo.list(),
    purchaseOrdersRepo.list(),
    testCasesRepo.list(),
    defectsRepo.list(),
    securityIncidentsRepo.list(),
    vulnerabilitiesRepo.list(),
    supportTicketsRepo.list(),
  ]);

  const scopeUsers = globalOrAudit
    ? users
    : users.filter(
        (u) =>
          u.departmentCode === actor.departmentCode ||
          controlsDepartment(actor, u.departmentCode)
      );

  const scopeProjects = globalOrAudit
    ? projects
    : projects.filter(
        (p) =>
          p.departmentCode === actor.departmentCode ||
          controlsDepartment(actor, p.departmentCode) ||
          actor.departmentCode === "OPERATIONS"
      );

  const scopeTasks = globalOrAudit
    ? tasks
    : tasks.filter(
        (t) =>
          t.departmentCode === actor.departmentCode ||
          controlsDepartment(actor, t.departmentCode)
      );

  const departmentBreakdown = departments
    .filter(
      (d) =>
        globalOrAudit ||
        d.code === actor.departmentCode ||
        controlsDepartment(actor, d.code)
    )
    .map((d) => {
      const staffCount = users.filter((u) => u.departmentCode === d.code).length;
      const projCount = projects.filter((p) => p.departmentCode === d.code).length;
      const budget = budgets.find((b) => b.departmentCode === d.code)?.annualBudget ?? 0;
      return {
        code: d.code,
        name: d.name,
        headcount: staffCount,
        projectCount: projCount,
        annualBudgetInr: canFinance || d.code === actor.departmentCode ? budget : null,
      };
    });

  const payload = {
    generatedAt: new Date().toISOString(),
    scope: globalOrAudit ? "ENTERPRISE" : actor.departmentCode,
    executive: {
      totalHeadcount: scopeUsers.length,
      departmentsCovered: departmentBreakdown.length,
      activeProjects: scopeProjects.filter((p) => p.state !== "COMPLETED").length,
      completedProjects: scopeProjects.filter((p) => p.state === "COMPLETED").length,
      pendingApprovals: approvals.filter((a) => ["SUBMITTED", "UNDER_REVIEW", "ESCALATED"].includes(a.status)).length,
      departmentBreakdown,
    },
    hr: {
      attendanceLogs: attendance.length,
      openJobs: jobs.filter((j) => j.status === "OPEN" || j.status === "INTERVIEWING").length,
      pendingLeaves: leaves.filter((l) => l.status === "PENDING").length,
      benchHeadcount: scopeUsers.filter((u) => !u.teamStatus).length,
    },
    finance: canFinance
      ? (() => {
          const totalInvoicedInr = invoices.reduce((s, i) => s + i.amount, 0);
          const paidRevenueInr = invoices
            .filter((i) => i.status === "PAID")
            .reduce((s, i) => s + i.amount, 0);
          const approvedExpenseInr = expenses
            .filter((e) => e.status === "APPROVED" || e.status === "PAID")
            .reduce((s, e) => s + e.amount, 0);
          const latestMonthlyPayrollInr = payrollRuns[0]?.totalMonthlyDisbursement ?? 0;
          return {
            totalInvoicedInr,
            paidRevenueInr,
            approvedExpenseInr,
            latestMonthlyPayrollInr,
            receivablesInr: Math.max(0, totalInvoicedInr - paidRevenueInr),
            netOperatingSurplusInr: paidRevenueInr - approvedExpenseInr,
          };
        })()
      : null,
    operationsAndIt: {
      openTasks: scopeTasks.filter((t) => t.status !== "COMPLETED").length,
      inReviewTasks: scopeTasks.filter((t) => t.status === "REVIEW").length,
      completedTasks: scopeTasks.filter((t) => t.status === "COMPLETED").length,
      activeSprints: sprints.filter((s) => s.status === "ACTIVE").length,
      openItIncidents: itIncidents.filter((i) => i.status !== "RESOLVED").length,
    },
    legal: canLegal
      ? {
          totalContracts: contracts.length,
          signedContracts: contracts.filter((c) => c.status === "SIGNED").length,
          complianceControls: compliance.length,
          atRiskCompliance: compliance.filter((c) => c.status !== "COMPLIANT").length,
        }
      : null,
    commercial: {
      activeClients: clients.filter((c) => c.status === "ACTIVE").length,
      pipelineValueInr: leads.filter((l) => l.stage !== "CLOSED_LOST").reduce((s, l) => s + l.estimatedValueInr, 0),
      openPurchaseOrders: purchaseOrders.filter((po) => po.status !== "INVOICED" && po.status !== "CANCELLED").length,
      poSpendInr: purchaseOrders.reduce((s, po) => s + po.amountInr, 0),
    },
    qualitySecuritySupport: {
      testPassRatePct: testCases.length
        ? Math.round((testCases.filter((t) => t.lastResult === "PASSED").length / testCases.length) * 100)
        : 100,
      openDefects: defects.filter((d) => d.status !== "CLOSED" && d.status !== "VERIFIED").length,
      openSecurityIncidents: secIncidents.filter((s) => s.status !== "CLOSED").length,
      openVulnerabilities: vulnerabilities.filter((v) => v.status === "OPEN" || v.status === "PATCHING").length,
      openSupportTickets: supportTickets.filter((s) => s.status !== "RESOLVED" && s.status !== "CLOSED").length,
      slaBreaches: supportTickets.filter((s) => s.slaBreached).length,
    },
  };

  if (format === "csv" || format === "xlsx" || format === "pdf") {
    if (!hasPermission(actor, "reports:export")) {
      return apiError("Forbidden: your role cannot export reports", 403);
    }
    const dateStamp = new Date().toISOString().slice(0, 10);

    if (format === "xlsx") {
      const xml = buildExcelWorkbookXml(payload);
      return new NextResponse(xml, {
        status: 200,
        headers: {
          "Content-Type": "application/vnd.ms-excel; charset=utf-8",
          "Content-Disposition": `attachment; filename="kernl-ems-report-${dateStamp}.xls"`,
        },
      });
    }

    if (format === "pdf") {
      const pdfBytes = buildReportPdfBuffer(payload);
      return new NextResponse(new Uint8Array(pdfBytes), {
        status: 200,
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": `attachment; filename="kernl-ems-report-${dateStamp}.pdf"`,
        },
      });
    }

    const header = "Department Code,Department Name,Headcount,Projects,Annual Budget (INR)";
    const lines = departmentBreakdown.map((d) =>
      [
        `"${d.code}"`,
        `"${d.name.replace(/"/g, '""')}"`,
        d.headcount,
        d.projectCount,
        d.annualBudgetInr ?? "RESTRICTED",
      ].join(",")
    );
    const csv = [header, ...lines].join("\n");
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="kernl-ems-report-${dateStamp}.csv"`,
      },
    });
  }

  return NextResponse.json(payload);
}
