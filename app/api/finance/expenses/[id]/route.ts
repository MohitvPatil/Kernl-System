import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError, handleApiError, isApiResponse, requireUser } from "@/lib/api";
import { auditRepo, financeExpensesRepo } from "@/lib/db/repositories";
import {
  HIGH_EXPENSE_INR_THRESHOLD,
  canApproveFinanceExpense,
} from "@/lib/rbac";

type Ctx = { params: Promise<{ id: string }> };

const reviewExpenseSchema = z.object({
  action: z.enum(["APPROVE", "MARK_PAID", "REJECT"]),
  reviewNotes: z.string().max(1000).optional().default(""),
});

export async function PATCH(req: Request, ctx: Ctx) {
  try {
    const actor = await requireUser();
    if (isApiResponse(actor)) return actor;

    const { id } = await ctx.params;
    const exp = await financeExpensesRepo.findById(id);
    if (!exp) return apiError("Expense not found", 404);

    if (!canApproveFinanceExpense(actor, exp.amount)) {
      const msg =
        exp.amount > HIGH_EXPENSE_INR_THRESHOLD
          ? `Forbidden: expenses above ₹${HIGH_EXPENSE_INR_THRESHOLD.toLocaleString("en-IN")} require Finance Director, CFO, CEO, or System Admin approval`
          : "Forbidden: insufficient Finance approval authority for this expense";
      return apiError(msg, 403);
    }

    const body = reviewExpenseSchema.parse(await req.json());
    const nextStatus =
      body.action === "APPROVE"
        ? "APPROVED"
        : body.action === "MARK_PAID"
          ? "PAID"
          : "REJECTED";

    const updated = await financeExpensesRepo.update(id, {
      status: nextStatus,
      approvedById: actor.id,
      reviewNotes: body.reviewNotes || `${nextStatus} by ${actor.name}`,
    });

    await auditRepo.log({
      action: `FINANCE_EXPENSE_${nextStatus}`,
      entity: "EXPENSE",
      entityId: id,
      departmentCode: exp.departmentCode,
      metadata: { amount: exp.amount, status: nextStatus },
      userId: actor.id,
      actorName: actor.name,
      actorRole: actor.systemRole,
    });

    return NextResponse.json(updated);
  } catch (error) {
    return handleApiError(error);
  }
}
