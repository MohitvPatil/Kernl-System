import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError, handleApiError, isApiResponse, requireUser } from "@/lib/api";
import { auditRepo, departmentBudgetsRepo } from "@/lib/db/repositories";
import { canViewFullFinanceLedger, isGlobalController } from "@/lib/rbac";

const updateBudgetSchema = z.object({
  departmentCode: z.string().min(2).max(32),
  annualBudget: z.number().positive(),
  notes: z.string().max(500).optional().default(""),
});

export async function GET() {
  const actor = await requireUser();
  if (isApiResponse(actor)) return actor;

  const budgets = await departmentBudgetsRepo.list();
  if (canViewFullFinanceLedger(actor)) {
    return NextResponse.json(budgets);
  }
  return NextResponse.json(budgets.filter((b) => b.departmentCode === actor.departmentCode));
}

export async function PATCH(req: Request) {
  try {
    const actor = await requireUser();
    if (isApiResponse(actor)) return actor;

    const isCFO = actor.departmentCode === "FINANCE" && actor.systemRole === "CXO";
    const isFinDirector = actor.departmentCode === "FINANCE" && actor.systemRole === "DIRECTOR";
    if (!isGlobalController(actor) && !isCFO && !isFinDirector) {
      return apiError(
        "Forbidden: only Finance Director, CFO, CEO, or System Admin can update annual department budgets",
        403
      );
    }

    const body = updateBudgetSchema.parse(await req.json());
    const updated = await departmentBudgetsRepo.upsert(
      body.departmentCode,
      body.annualBudget,
      body.notes,
      actor.id
    );

    await auditRepo.log({
      action: "DEPARTMENT_BUDGET_UPDATED",
      entity: "BUDGET",
      entityId: updated.departmentCode,
      departmentCode: updated.departmentCode,
      metadata: { annualBudget: updated.annualBudget },
      userId: actor.id,
      actorName: actor.name,
      actorRole: actor.systemRole,
    });

    return NextResponse.json(updated);
  } catch (error) {
    return handleApiError(error);
  }
}
