import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError, handleApiError, isApiResponse, requireUser } from "@/lib/api";
import { auditRepo, complianceRepo, usersRepo } from "@/lib/db/repositories";
import { canManageLegalAndCompliance } from "@/lib/rbac";

const createComplianceSchema = z.object({
  framework: z.enum(["DPDP", "GDPR", "SOC2", "ISO27001", "IP_TRADEMARK"]),
  title: z.string().min(3).max(240),
  departmentCode: z.string().min(2).max(32).default("LAW"),
  dueDate: z.string().min(4),
  notes: z.string().max(2000).optional().default(""),
});

const patchComplianceSchema = z.object({
  id: z.string().min(1),
  status: z.enum(["COMPLIANT", "IN_PROGRESS", "AT_RISK", "NON_COMPLIANT"]),
  notes: z.string().max(2000).optional(),
});

export async function GET() {
  const actor = await requireUser();
  if (isApiResponse(actor)) return actor;

  const [items, users] = await Promise.all([
    complianceRepo.list(),
    usersRepo.listAll(),
  ]);
  const userMap = new Map(users.map((u) => [u.id, u]));

  return NextResponse.json(
    items.map((item) => ({
      ...item,
      ownerName: userMap.get(item.ownerId)?.name ?? "Legal Counsel",
    }))
  );
}

export async function POST(req: Request) {
  try {
    const actor = await requireUser();
    if (isApiResponse(actor)) return actor;

    if (!canManageLegalAndCompliance(actor)) {
      return apiError("Forbidden: only Law Senior+, CLO, CEO, or System Admin can add compliance controls", 403);
    }

    const body = createComplianceSchema.parse(await req.json());
    const created = await complianceRepo.create({
      framework: body.framework,
      title: body.title,
      departmentCode: body.departmentCode.toUpperCase(),
      ownerId: actor.id,
      status: "IN_PROGRESS",
      dueDate: body.dueDate,
      lastAuditedAt: null,
      notes: body.notes,
    });

    await auditRepo.log({
      action: "COMPLIANCE_CONTROL_CREATED",
      entity: "COMPLIANCE",
      entityId: created.id,
      departmentCode: "LAW",
      metadata: { framework: created.framework, title: created.title },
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

    if (!canManageLegalAndCompliance(actor)) {
      return apiError("Forbidden: only Law Senior+, CLO, CEO, or System Admin can update compliance status", 403);
    }

    const body = patchComplianceSchema.parse(await req.json());
    const updated = await complianceRepo.update(body.id, {
      status: body.status,
      ...(body.status === "COMPLIANT" ? { lastAuditedAt: new Date().toISOString() } : {}),
      ...(body.notes !== undefined ? { notes: body.notes } : {}),
    });
    if (!updated) return apiError("Compliance control not found", 404);

    return NextResponse.json(updated);
  } catch (error) {
    return handleApiError(error);
  }
}
