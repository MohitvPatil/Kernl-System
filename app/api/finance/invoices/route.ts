import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError, handleApiError, isApiResponse, requireUser } from "@/lib/api";
import {
  auditRepo,
  financeInvoicesRepo,
  projectsRepo,
} from "@/lib/db/repositories";
import {
  canManageInvoicesAndPayroll,
  canViewFullFinanceLedger,
  controlsDepartment,
  getRoleRank,
} from "@/lib/rbac";

const createInvoiceSchema = z.object({
  invoiceNumber: z.string().min(3).max(64),
  projectId: z.string().optional().nullable(),
  departmentCode: z.string().min(2).max(32).default("IT"),
  clientName: z.string().min(2).max(200),
  revenueStream: z.enum(["B2B_CONTRACT", "B2C_SUBSCRIPTION"]).default("B2B_CONTRACT"),
  contractValue: z.number().positive(),
  amount: z.number().positive(),
  status: z.enum(["DRAFT", "SENT", "PAID", "OVERDUE"]).default("SENT"),
  dueDate: z.string().min(4),
  notes: z.string().max(2000).optional().default(""),
});

export async function GET() {
  const actor = await requireUser();
  if (isApiResponse(actor)) return actor;

  const fullFinance = canViewFullFinanceLedger(actor);
  const deptLead = getRoleRank(actor.systemRole) >= getRoleRank("MANAGER");
  if (!fullFinance && !deptLead) {
    return apiError("Forbidden: invoices are restricted to Finance and Department Management", 403);
  }

  const [invoices, projects] = await Promise.all([
    financeInvoicesRepo.list(),
    projectsRepo.list(),
  ]);
  const projectMap = new Map(projects.map((p) => [p.id, p]));

  const visible = invoices.filter((inv) => {
    if (fullFinance) return true;
    return controlsDepartment(actor, inv.departmentCode) || inv.departmentCode === actor.departmentCode;
  });

  return NextResponse.json(
    visible.map((inv) => ({
      ...inv,
      projectTitle: inv.projectId ? projectMap.get(inv.projectId)?.title ?? inv.projectId : null,
    }))
  );
}

export async function POST(req: Request) {
  try {
    const actor = await requireUser();
    if (isApiResponse(actor)) return actor;

    if (!canManageInvoicesAndPayroll(actor)) {
      return apiError("Forbidden: only Finance Manager+, CFO, CEO, or Admin can create invoices", 403);
    }

    const body = createInvoiceSchema.parse(await req.json());
    let deptCode = body.departmentCode.toUpperCase();
    if (body.projectId) {
      const proj = await projectsRepo.findById(body.projectId);
      if (!proj) return apiError("Project not found", 404);
      deptCode = proj.departmentCode;
    }

    const created = await financeInvoicesRepo.create({
      invoiceNumber: body.invoiceNumber.toUpperCase(),
      projectId: body.projectId ?? null,
      departmentCode: deptCode,
      clientName: body.clientName,
      revenueStream: body.revenueStream,
      contractValue: body.contractValue,
      amount: body.amount,
      status: body.status,
      dueDate: body.dueDate,
      paidAt: body.status === "PAID" ? new Date().toISOString() : null,
      notes: body.notes,
      createdById: actor.id,
    });

    await auditRepo.log({
      action: "FINANCE_INVOICE_CREATED",
      entity: "INVOICE",
      entityId: created.id,
      departmentCode: created.departmentCode,
      metadata: { invoiceNumber: created.invoiceNumber, amount: created.amount, status: created.status },
      userId: actor.id,
      actorName: actor.name,
      actorRole: actor.systemRole,
    });

    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
