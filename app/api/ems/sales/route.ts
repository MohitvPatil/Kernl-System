import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError, handleApiError, isApiResponse, requireUser } from "@/lib/api";
import {
  auditRepo,
  clientsRepo,
  leadsRepo,
  proposalsRepo,
} from "@/lib/db/repositories";
import { canManageDepartmentModule, isAuditor, isGlobalController } from "@/lib/rbac";

const salesSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("CREATE_LEAD"),
    companyName: z.string().min(2).max(160),
    contactName: z.string().min(2).max(120),
    source: z.enum(["INBOUND", "PARTNER", "OUTBOUND", "WEBINAR"]).default("INBOUND"),
    estimatedValueInr: z.number().nonnegative(),
    notes: z.string().max(1000).optional().default(""),
  }),
  z.object({
    action: z.literal("UPDATE_LEAD_STAGE"),
    id: z.string().min(1),
    stage: z.enum(["NEW", "QUALIFIED", "PROPOSAL", "NEGOTIATION", "CLOSED_WON", "CLOSED_LOST"]),
  }),
  z.object({
    action: z.literal("CREATE_PROPOSAL"),
    clientName: z.string().min(2).max(160),
    title: z.string().min(3).max(200),
    amountInr: z.number().positive(),
    validUntil: z.string().min(4),
  }),
]);

export async function GET() {
  const actor = await requireUser();
  if (isApiResponse(actor)) return actor;

  if (!isGlobalController(actor) && !isAuditor(actor) && actor.departmentCode !== "SALES") {
    return apiError("Forbidden: Sales & Marketing CRM is restricted to SALES, CEO, Admin, and Auditors", 403);
  }

  const [clients, leads, proposals] = await Promise.all([
    clientsRepo.list(),
    leadsRepo.list(),
    proposalsRepo.list(),
  ]);

  return NextResponse.json({ clients, leads, proposals });
}

export async function POST(req: Request) {
  try {
    const actor = await requireUser();
    if (isApiResponse(actor)) return actor;
    if (isAuditor(actor)) return apiError("Forbidden: read-only auditor", 403);

    if (!canManageDepartmentModule(actor, "SALES", "MID")) {
      return apiError("Forbidden: only Sales staff or CMO/CEO/Admin can update CRM records", 403);
    }

    const body = salesSchema.parse(await req.json());
    const now = new Date().toISOString();

    if (body.action === "CREATE_LEAD") {
      const created = await leadsRepo.create({
        companyName: body.companyName,
        contactName: body.contactName,
        source: body.source,
        stage: "NEW",
        estimatedValueInr: body.estimatedValueInr,
        ownerId: actor.id,
        notes: body.notes,
        createdAt: now,
        updatedAt: now,
      });
      return NextResponse.json(created, { status: 201 });
    }

    if (body.action === "UPDATE_LEAD_STAGE") {
      const updated = await leadsRepo.update(body.id, { stage: body.stage, updatedAt: now });
      return NextResponse.json(updated);
    }

    const existingProps = await proposalsRepo.list();
    const createdProp = await proposalsRepo.create({
      proposalNumber: `PRP-2026-${String(90 + existingProps.length).padStart(3, "0")}`,
      clientName: body.clientName,
      title: body.title,
      amountInr: body.amountInr,
      preparedById: actor.id,
      status: "SENT",
      validUntil: body.validUntil,
      createdAt: now,
    });
    await auditRepo.log({
      action: "SALES_PROPOSAL_CREATED",
      entity: "PROPOSAL",
      entityId: createdProp.id,
      departmentCode: "SALES",
      metadata: { proposalNumber: createdProp.proposalNumber, amountInr: createdProp.amountInr },
      userId: actor.id,
      actorName: actor.name,
      actorRole: actor.systemRole,
    });
    return NextResponse.json(createdProp, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
