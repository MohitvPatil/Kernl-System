import { NextResponse } from "next/server";
import { apiError, isApiResponse, requireUser } from "@/lib/api";
import {
  departmentBudgetsRepo,
  departmentsRepo,
  financeExpensesRepo,
  financeInvoicesRepo,
  parseInrAmount,
  payrollRunsRepo,
  salaryIncrementsRepo,
  usersRepo,
} from "@/lib/db/repositories";
import {
  canViewFullFinanceLedger,
  controlsDepartment,
  getRoleRank,
} from "@/lib/rbac";

export async function GET() {
  const actor = await requireUser();
  if (isApiResponse(actor)) return actor;

  const fullAccess = canViewFullFinanceLedger(actor);
  const deptLead = getRoleRank(actor.systemRole) >= getRoleRank("MANAGER");
  if (!fullAccess && !deptLead) {
    return apiError("Forbidden: Finance overview is restricted to Finance staff and Management", 403);
  }

  const [departments, budgets, invoices, expenses, users, increments, payrollRuns] =
    await Promise.all([
      departmentsRepo.list(),
      departmentBudgetsRepo.list(),
      financeInvoicesRepo.list(),
      financeExpensesRepo.list(),
      usersRepo.listActive(),
      salaryIncrementsRepo.list(),
      payrollRunsRepo.list(),
    ]);

  const visibleDeptCodes = new Set(
    fullAccess
      ? departments.map((d) => d.code)
      : departments
          .filter(
            (d) =>
              controlsDepartment(actor, d.code) || d.code === actor.departmentCode
          )
          .map((d) => d.code)
  );

  const scopedInvoices = invoices.filter((i) => visibleDeptCodes.has(i.departmentCode));
  const scopedExpenses = expenses.filter((e) => visibleDeptCodes.has(e.departmentCode));
  const scopedUsers = users.filter((u) => visibleDeptCodes.has(u.departmentCode));

  const b2bCollected = scopedInvoices
    .filter((i) => i.revenueStream === "B2B_CONTRACT" && i.status === "PAID")
    .reduce((sum, i) => sum + i.amount, 0);
  const b2cCollected = scopedInvoices
    .filter((i) => i.revenueStream === "B2C_SUBSCRIPTION" && i.status === "PAID")
    .reduce((sum, i) => sum + i.amount, 0);
  const totalNetRevenue = b2bCollected + b2cCollected;

  const pendingReceivables = scopedInvoices
    .filter((i) => i.status === "SENT" || i.status === "OVERDUE")
    .reduce((sum, i) => sum + i.amount, 0);

  const approvedExpensesTotal = scopedExpenses
    .filter((e) => e.status === "APPROVED" || e.status === "PAID")
    .reduce((sum, e) => sum + e.amount, 0);
  const pendingExpensesTotal = scopedExpenses
    .filter((e) => e.status === "PENDING")
    .reduce((sum, e) => sum + e.amount, 0);

  const annualPayrollCommitment = scopedUsers.reduce(
    (sum, u) => sum + parseInrAmount(u.salary),
    0
  );
  const monthlyPayrollBurn = Math.round(annualPayrollCommitment / 12);
  const netProfitLossYtd = totalNetRevenue - approvedExpensesTotal - monthlyPayrollBurn;

  const departmentBreakdown = departments
    .filter((d) => visibleDeptCodes.has(d.code))
    .map((d) => {
      const budgetRec = budgets.find((b) => b.departmentCode === d.code);
      const deptUsers = scopedUsers.filter((u) => u.departmentCode === d.code);
      const deptAnnualPayroll = deptUsers.reduce((s, u) => s + parseInrAmount(u.salary), 0);
      const deptOpEx = scopedExpenses
        .filter(
          (e) =>
            e.departmentCode === d.code &&
            (e.status === "APPROVED" || e.status === "PAID")
        )
        .reduce((s, e) => s + e.amount, 0);
      const deptRevenue = scopedInvoices
        .filter((i) => i.departmentCode === d.code && i.status === "PAID")
        .reduce((s, i) => s + i.amount, 0);

      return {
        departmentCode: d.code,
        departmentName: d.name,
        headcount: deptUsers.length,
        annualBudget: budgetRec?.annualBudget ?? 0,
        annualPayroll: deptAnnualPayroll,
        approvedExpenses: deptOpEx,
        totalCommittedAnnual: deptAnnualPayroll + deptOpEx,
        revenueCollected: deptRevenue,
      };
    });

  return NextResponse.json({
    scope: fullAccess ? "ENTERPRISE" : "DEPARTMENT",
    summary: {
      b2bCollected,
      b2cCollected,
      totalNetRevenue,
      pendingReceivables,
      approvedExpensesTotal,
      pendingExpensesTotal,
      annualPayrollCommitment,
      monthlyPayrollBurn,
      netProfitLossYtd,
      pendingIncrementsCount: increments.filter(
        (i) => i.status === "PENDING" && visibleDeptCodes.has(i.departmentCode)
      ).length,
      pendingExpensesCount: scopedExpenses.filter((e) => e.status === "PENDING").length,
      lastPayrollMonth: payrollRuns[0]?.month ?? null,
    },
    departmentBreakdown,
  });
}
