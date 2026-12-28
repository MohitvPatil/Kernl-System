import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError, handleApiError, isApiResponse, requireUser } from "@/lib/api";
import {
  auditRepo,
  financeExpensesRepo,
  projectsRepo,
  usersRepo,
} from "@/lib/db/repositories";
import {
  HIGH_EXPENSE_INR_THRESHOLD,
  canViewFullFinanceLedger,
  controlsDepartment,
  getRoleRank,
} from "@/lib/rbac";

const createExpenseSchema = z.object({
  title: z.string().min(2).max(200),
  category: z.enum([
    "CLOUD_INFRA",
    "SAAS_LICENSE",
    "VENDOR_PAYOUT",
    "REIMBURSEMENT",
    "MARKETING",
    "LEGAL_ADMIN",
  ]),
  departmentCode: z.string().min(2).max(32),
  projectId: z.string().optional().nullable(),
  vendorName: z.string().min(2).max(160),
  amount: z.number().positive(),
  incurredAt: z.string().min(4),
  notes: z.string().max(2000).optional().default(""),
});

export async function GET() {
  const actor = await requireUser();
  if (isApiResponse(actor)) return actor;

  const fullFinance = canViewFullFinanceLedger(actor);
  const deptLead = getRoleRank(actor.systemRole) >= getRoleRank("MANAGER");
  if (!fullFinance && !deptLead) {
    return apiError("Forbidden: expenses are restricted to Finance and Department Management", 403);
  }

  const [expenses, users, projects] = await Promise.all([
    financeExpensesRepo.list(),
    usersRepo.listAll(),
    projectsRepo.list(),
  ]);
  const userMap = new Map(users.map((u) => [u.id, u]));
  const projectMap = new Map(projects.map((p) => [p.id, p]));

  const visible = expenses.filter((exp) => {
    if (fullFinance) return true;
    return (
      controlsDepartment(actor, exp.departmentCode) ||
      exp.departmentCode === actor.departmentCode ||
      exp.requestedById === actor.id
    );
  });

  return NextResponse.json(
    visible.map((exp) => {
      const reqBy = userMap.get(exp.requestedById);
      const appBy = exp.approvedById ? userMap.get(exp.approvedById) : null;
      return {
        ...exp,
        projectTitle: exp.projectId ? projectMap.get(exp.projectId)?.title ?? exp.projectId : null,
        requestedBy: reqBy ? { id: reqBy.id, name: reqBy.name } : null,
        approvedBy: appBy ? { id: appBy.id, name: appBy.name } : null,
      };
    })
  );
}

export async function POST(req: Request) {
  try {
    const actor = await requireUser();
    if (isApiResponse(actor)) return actor;

    const isHRSenior =
      actor.departmentCode === "HR" &&
      getRoleRank(actor.systemRole) >= getRoleRank("SENIOR");
    if (getRoleRank(actor.systemRole) < getRoleRank("MANAGER") && !isHRSenior) {
      return apiError("Forbidden: only Managers+, HR Senior+, CXOs, CEO, or Admin can submit expenses", 403);
    }

    const body = createExpenseSchema.parse(await req.json());
    const created = await financeExpensesRepo.create({
      title: body.title,
      category: body.category,
      departmentCode: body.departmentCode.toUpperCase(),
      projectId: body.projectId ?? null,
      vendorName: body.vendorName,
      amount: body.amount,
      requiresExecutiveApproval: body.amount > HIGH_EXPENSE_INR_THRESHOLD,
      requestedById: actor.id,
      incurredAt: body.incurredAt,
    });

    await auditRepo.log({
      action: "FINANCE_EXPENSE_SUBMITTED",
      entity: "EXPENSE",
      entityId: created.id,
      departmentCode: created.departmentCode,
      metadata: {
        title: created.title,
        amount: created.amount,
        requiresExecutiveApproval: created.requiresExecutiveApproval,
      },
      userId: actor.id,
      actorName: actor.name,
      actorRole: actor.systemRole,
    });

    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
