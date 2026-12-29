import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError, handleApiError, isApiResponse, requireUser } from "@/lib/api";
import {
  approvalRequestsRepo,
  approvalWorkflowsRepo,
  auditRepo,
  purchaseOrdersRepo,
  vendorsRepo,
} from "@/lib/db/repositories";
import { canManageDepartmentModule, getRoleRank, isAuditor, isGlobalController } from "@/lib/rbac";

const procSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("CREATE_VENDOR"),
    vendorCode: z.string().min(3).max(40),
    name: z.string().min(2).max(160),
    category: z.enum(["CLOUD", "HARDWARE", "SAAS", "FACILITIES", "CONSULTING"]),
    gstNumber: z.string().min(5).max(32),
    contactEmail: z.string().email(),
  }),
  z.object({
    action: z.literal("CREATE_PO"),
    vendorId: z.string().min(1),
    itemSummary: z.string().min(3).max(400),
    amountInr: z.number().positive(),
  }),
  z.object({
    action: z.literal("UPDATE_PO_STATUS"),
    id: z.string().min(1),
    status: z.enum(["APPROVED", "ORDERED", "GOODS_RECEIVED", "INVOICED", "CANCELLED"]),
  }),
]);

export async function GET() {
  const actor = await requireUser();
  if (isApiResponse(actor)) return actor;

  const canSeeAll =
    isGlobalController(actor) ||
    isAuditor(actor) ||
    actor.departmentCode === "PROCUREMENT" ||
    actor.departmentCode === "FINANCE" ||
    getRoleRank(actor.systemRole) >= getRoleRank("MANAGER");

  const [vendors, pos] = await Promise.all([vendorsRepo.list(), purchaseOrdersRepo.list()]);
  return NextResponse.json({
    vendors,
    purchaseOrders: canSeeAll ? pos : pos.filter((p) => p.requestedById === actor.id),
  });
}

export async function POST(req: Request) {
  try {
    const actor = await requireUser();
    if (isApiResponse(actor)) return actor;
    if (isAuditor(actor)) return apiError("Forbidden: read-only auditor", 403);

    const body = procSchema.parse(await req.json());
    const now = new Date().toISOString();

    if (body.action === "CREATE_VENDOR") {
      if (!canManageDepartmentModule(actor, "PROCUREMENT", "SENIOR")) {
        return apiError("Forbidden: only Procurement Senior+ or Head/CEO can onboard vendors", 403);
      }
      const created = await vendorsRepo.create({
        ...body,
        vendorCode: body.vendorCode.toUpperCase(),
        rating: 4,
        status: "ACTIVE",
        createdAt: now,
        updatedAt: now,
      });
      return NextResponse.json(created, { status: 201 });
    }

    if (body.action === "CREATE_PO") {
      const [existingPos, workflows] = await Promise.all([
        purchaseOrdersRepo.list(),
        approvalWorkflowsRepo.list(),
      ]);
      const poNumber = `PO-2026-${String(502 + existingPos.length).padStart(3, "0")}`;
      const wf = workflows.find((w) => w.requestType === "PURCHASE_REQUEST");

      const approval = wf
        ? await approvalRequestsRepo.create({
            requestNumber: `APR-PO-${502 + existingPos.length}`,
            requestType: "PURCHASE_REQUEST",
            title: `${poNumber}: ${body.itemSummary}`,
            description: `Purchase Order created by ${actor.name} (${actor.departmentCode})`,
            requestedById: actor.id,
            departmentCode: actor.departmentCode,
            workflowId: wf.id,
            currentStepOrder: 1,
            status: "SUBMITTED",
            priority: body.amountInr > 200000 ? "HIGH" : "MEDIUM",
            amountInr: body.amountInr,
            referenceEntityId: null,
            attachments: [],
            history: [
              {
                id: `ah-${Date.now()}`,
                stepOrder: 0,
                stepName: "Submitted",
                actorId: actor.id,
                actorName: actor.name,
                actorRole: actor.systemRole,
                decision: "SUBMITTED",
                comments: `PO amount ₹${body.amountInr.toLocaleString("en-IN")}`,
                decidedAt: now,
              },
            ],
            finalDecisionAt: null,
            createdAt: now,
            updatedAt: now,
          })
        : null;

      const createdPo = await purchaseOrdersRepo.create({
        poNumber,
        vendorId: body.vendorId,
        requestedById: actor.id,
        departmentCode: actor.departmentCode,
        itemSummary: body.itemSummary,
        amountInr: body.amountInr,
        status: "REQUESTED",
        approvalRequestId: approval?.id ?? null,
        createdAt: now,
        updatedAt: now,
      });

      await auditRepo.log({
        action: "PURCHASE_ORDER_CREATED",
        entity: "PURCHASE_ORDER",
        entityId: createdPo.id,
        departmentCode: "PROCUREMENT",
        metadata: { poNumber, amountInr: createdPo.amountInr },
        userId: actor.id,
        actorName: actor.name,
        actorRole: actor.systemRole,
      });
      return NextResponse.json(createdPo, { status: 201 });
    }

    if (!canManageDepartmentModule(actor, "PROCUREMENT", "MANAGER") && !canManageDepartmentModule(actor, "FINANCE", "MANAGER")) {
      return apiError("Forbidden: only Procurement Managers+, Finance Managers+, or CEO/Admin can update PO status", 403);
    }
    const existing = await purchaseOrdersRepo.findById(body.id);
    if (existing && existing.requestedById === actor.id && body.status === "APPROVED" && !isGlobalController(actor)) {
      return apiError("Forbidden: separation of duties prevents approving your own PO", 403);
    }
    const updated = await purchaseOrdersRepo.update(body.id, { status: body.status, updatedAt: now });
    return NextResponse.json(updated);
  } catch (error) {
    return handleApiError(error);
  }
}
