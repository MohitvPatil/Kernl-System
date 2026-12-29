import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError, handleApiError, isApiResponse, requireUser } from "@/lib/api";
import { supportTicketsRepo } from "@/lib/db/repositories";
import { canManageDepartmentModule, isAuditor, isGlobalController } from "@/lib/rbac";

const supportSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("CREATE_TICKET"),
    customerName: z.string().min(2).max(160),
    customerTier: z.enum(["ENTERPRISE_B2B", "PRO_B2C", "FREE_B2C"]).default("ENTERPRISE_B2B"),
    subject: z.string().min(3).max(240),
    priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]).default("HIGH"),
  }),
  z.object({
    action: z.literal("UPDATE_TICKET"),
    id: z.string().min(1),
    status: z.enum(["OPEN", "IN_PROGRESS", "ESCALATED", "RESOLVED", "CLOSED"]),
    csatScore: z.number().int().min(1).max(5).nullable().optional(),
  }),
]);

export async function GET() {
  const actor = await requireUser();
  if (isApiResponse(actor)) return actor;

  if (
    !isGlobalController(actor) &&
    !isAuditor(actor) &&
    actor.departmentCode !== "SUPPORT" &&
    actor.departmentCode !== "IT"
  ) {
    return apiError("Forbidden: Customer Support desk restricted to Support, IT, Execs, and Auditors", 403);
  }

  const tickets = await supportTicketsRepo.list();
  return NextResponse.json({ tickets });
}

export async function POST(req: Request) {
  try {
    const actor = await requireUser();
    if (isApiResponse(actor)) return actor;
    if (isAuditor(actor)) return apiError("Forbidden: read-only auditor", 403);

    if (!canManageDepartmentModule(actor, "SUPPORT", "MID") && !canManageDepartmentModule(actor, "IT", "SENIOR")) {
      return apiError("Forbidden: only Customer Support staff or IT Senior+ can manage customer tickets", 403);
    }

    const body = supportSchema.parse(await req.json());
    const now = new Date().toISOString();

    if (body.action === "CREATE_TICKET") {
      const existing = await supportTicketsRepo.list();
      const created = await supportTicketsRepo.create({
        ticketNumber: `SUP-2026-${882 + existing.length}`,
        customerName: body.customerName,
        customerTier: body.customerTier,
        subject: body.subject,
        priority: body.priority,
        status: "OPEN",
        slaBreached: false,
        assignedToId: actor.id,
        csatScore: null,
        createdAt: now,
        updatedAt: now,
      });
      return NextResponse.json(created, { status: 201 });
    }

    const updated = await supportTicketsRepo.update(body.id, {
      status: body.status,
      ...(body.csatScore !== undefined ? { csatScore: body.csatScore } : {}),
      updatedAt: now,
    });
    return NextResponse.json(updated);
  } catch (error) {
    return handleApiError(error);
  }
}
