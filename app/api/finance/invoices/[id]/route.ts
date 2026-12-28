import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError, handleApiError, isApiResponse, requireUser } from "@/lib/api";
import { auditRepo, financeInvoicesRepo } from "@/lib/db/repositories";
import { canManageInvoicesAndPayroll } from "@/lib/rbac";

type Ctx = { params: Promise<{ id: string }> };

const updateInvoiceSchema = z.object({
  status: z.enum(["DRAFT", "SENT", "PAID", "OVERDUE"]),
  notes: z.string().max(2000).optional(),
});

export async function PATCH(req: Request, ctx: Ctx) {
  try {
    const actor = await requireUser();
    if (isApiResponse(actor)) return actor;

    if (!canManageInvoicesAndPayroll(actor)) {
      return apiError("Forbidden: only Finance Manager+, CFO, CEO, or Admin can update invoices", 403);
    }

    const { id } = await ctx.params;
    const inv = await financeInvoicesRepo.findById(id);
    if (!inv) return apiError("Invoice not found", 404);

    const body = updateInvoiceSchema.parse(await req.json());
    const updated = await financeInvoicesRepo.update(id, {
      status: body.status,
      paidAt: body.status === "PAID" ? inv.paidAt ?? new Date().toISOString() : null,
      ...(body.notes !== undefined ? { notes: body.notes } : {}),
    });

    await auditRepo.log({
      action: "FINANCE_INVOICE_UPDATED",
      entity: "INVOICE",
      entityId: id,
      departmentCode: inv.departmentCode,
      metadata: { invoiceNumber: inv.invoiceNumber, status: body.status },
      userId: actor.id,
      actorName: actor.name,
      actorRole: actor.systemRole,
    });

    return NextResponse.json(updated);
  } catch (error) {
    return handleApiError(error);
  }
}
