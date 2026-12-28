import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError, handleApiError, isApiResponse, requireUser } from "@/lib/api";
import {
  auditRepo,
  parseInrAmount,
  payrollRunsRepo,
  usersRepo,
} from "@/lib/db/repositories";
import {
  canManageInvoicesAndPayroll,
  canViewFullFinanceLedger,
} from "@/lib/rbac";

const runPayrollSchema = z.object({
  month: z.string().regex(/^\d{4}-\d{2}$/, "Month must be YYYY-MM"),
});

export async function GET() {
  const actor = await requireUser();
  if (isApiResponse(actor)) return actor;

  if (!canViewFullFinanceLedger(actor)) {
    return apiError("Forbidden: payroll ledger is restricted to Finance Senior+, CEO, and Admin", 403);
  }

  const [users, runs] = await Promise.all([
    usersRepo.listActive(),
    payrollRunsRepo.list(),
  ]);

  const roster = users.map((u) => {
    const annual = parseInrAmount(u.salary);
    return {
      userId: u.id,
      employeeId: u.employeeId,
      name: u.name,
      departmentCode: u.departmentCode,
      systemRole: u.systemRole,
      position: u.position,
      salary: u.salary,
      annualSalaryNum: annual,
      monthlyGross: Math.round(annual / 12),
    };
  });

  return NextResponse.json({ roster, runs });
}

export async function POST(req: Request) {
  try {
    const actor = await requireUser();
    if (isApiResponse(actor)) return actor;

    if (!canManageInvoicesAndPayroll(actor)) {
      return apiError("Forbidden: only Finance Manager+, CFO, CEO, or Admin can process payroll runs", 403);
    }

    const body = runPayrollSchema.parse(await req.json());
    const existingRuns = await payrollRunsRepo.list();
    if (existingRuns.some((r) => r.month === body.month)) {
      return apiError(`Payroll for ${body.month} has already been processed`, 409);
    }

    const users = await usersRepo.listActive();
    const entries = users.map((u) => {
      const annualSalaryNum = parseInrAmount(u.salary);
      return {
        userId: u.id,
        employeeId: u.employeeId,
        name: u.name,
        departmentCode: u.departmentCode,
        annualSalaryNum,
        monthlyGross: Math.round(annualSalaryNum / 12),
      };
    });

    const run = await payrollRunsRepo.create({
      month: body.month,
      totalAnnualCommitment: entries.reduce((s, e) => s + e.annualSalaryNum, 0),
      totalMonthlyDisbursement: entries.reduce((s, e) => s + e.monthlyGross, 0),
      employeeCount: entries.length,
      status: "PROCESSED",
      processedById: actor.id,
      entries,
    });

    await auditRepo.log({
      action: "PAYROLL_RUN_PROCESSED",
      entity: "PAYROLL",
      entityId: run.id,
      departmentCode: "FINANCE",
      metadata: {
        month: run.month,
        employeeCount: run.employeeCount,
        totalMonthlyDisbursement: run.totalMonthlyDisbursement,
      },
      userId: actor.id,
      actorName: actor.name,
      actorRole: actor.systemRole,
    });

    return NextResponse.json(run, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
