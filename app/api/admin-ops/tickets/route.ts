import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError, handleApiError, isApiResponse, requireUser } from "@/lib/api";
import { adminTicketsRepo, auditRepo, usersRepo } from "@/lib/db/repositories";
import { canManageAdminOps } from "@/lib/rbac";

const createTicketSchema = z.object({
  title: z.string().min(3).max(240),
  category: z.enum(["IT_ACCESS", "HARDWARE", "FACILITIES", "TRAVEL_PROCUREMENT", "OFFBOARDING"]),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]).default("MEDIUM"),
  description: z.string().max(2000).optional().default(""),
});

const patchTicketSchema = z.object({
  id: z.string().min(1),
  status: z.enum(["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"]),
  resolutionNotes: z.string().max(2000).optional().nullable(),
});

export async function GET() {
  const actor = await requireUser();
  if (isApiResponse(actor)) return actor;

  const isAdminOps = canManageAdminOps(actor);
  const [tickets, users] = await Promise.all([
    adminTicketsRepo.list(),
    usersRepo.listAll(),
  ]);
  const userMap = new Map(users.map((u) => [u.id, u]));

  const visible = isAdminOps
    ? tickets
    : tickets.filter((t) => t.requesterId === actor.id);

  return NextResponse.json(
    visible.map((t) => ({
      ...t,
      requester: userMap.get(t.requesterId)
        ? {
            id: t.requesterId,
            name: userMap.get(t.requesterId)!.name,
            departmentCode: userMap.get(t.requesterId)!.departmentCode,
          }
        : null,
      assignedTo: t.assignedToId ? userMap.get(t.assignedToId)?.name ?? null : null,
    }))
  );
}

export async function POST(req: Request) {
  try {
    const actor = await requireUser();
    if (isApiResponse(actor)) return actor;

    const body = createTicketSchema.parse(await req.json());
    const existing = await adminTicketsRepo.list();
    const ticketNumber = `ADM-2026-${String(existing.length + 43).padStart(3, "0")}`;

    const created = await adminTicketsRepo.create({
      ticketNumber,
      title: body.title,
      category: body.category,
      priority: body.priority,
      status: "OPEN",
      requesterId: actor.id,
      assignedToId: null,
      departmentCode: actor.departmentCode,
      description: body.description,
      resolutionNotes: null,
      resolvedAt: null,
    });

    await auditRepo.log({
      action: "ADMIN_TICKET_CREATED",
      entity: "TICKET",
      entityId: created.id,
      departmentCode: actor.departmentCode,
      metadata: { ticketNumber: created.ticketNumber, category: created.category },
      userId: actor.id,
      actorName: actor.name,
      actorRole: actor.systemRole,
    });

    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: Request) {
  try {
    const actor = await requireUser();
    if (isApiResponse(actor)) return actor;

    if (!canManageAdminOps(actor)) {
      return apiError("Forbidden: only Admin Ops Senior+, CAO, CEO, or System Admin can resolve service tickets", 403);
    }

    const body = patchTicketSchema.parse(await req.json());
    const updated = await adminTicketsRepo.update(body.id, {
      status: body.status,
      assignedToId: actor.id,
      ...(body.resolutionNotes !== undefined ? { resolutionNotes: body.resolutionNotes } : {}),
      ...(body.status === "RESOLVED" || body.status === "CLOSED"
        ? { resolvedAt: new Date().toISOString() }
        : {}),
    });
    if (!updated) return apiError("Ticket not found", 404);

    return NextResponse.json(updated);
  } catch (error) {
    return handleApiError(error);
  }
}
