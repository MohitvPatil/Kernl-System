import { NextResponse } from "next/server";
import { apiError, handleApiError, isApiResponse, requireUser } from "@/lib/api";
import { auditRepo, positionsRepo } from "@/lib/db/repositories";
import { hasPermission, isAuditor } from "@/lib/rbac";
import { positionCreateSchema } from "@/lib/validations";

export async function GET() {
  const actor = await requireUser();
  if (isApiResponse(actor)) return actor;

  const list = await positionsRepo.list();
  if (hasPermission(actor, "positions:manage") || isAuditor(actor)) {
    return NextResponse.json(list);
  }
  return NextResponse.json(list.filter((p) => p.active));
}

export async function POST(req: Request) {
  try {
    const actor = await requireUser();
    if (isApiResponse(actor)) return actor;

    if (isAuditor(actor) || !hasPermission(actor, "positions:manage")) {
      return apiError(
        "Forbidden: only Admin, CEO, CXO, or HR Senior+ can configure organizational positions",
        403
      );
    }

    const body = positionCreateSchema.parse(await req.json());
    const existing = await positionsRepo.list();
    if (existing.some((p) => p.code.toUpperCase() === body.code.toUpperCase())) {
      return apiError("Position code already exists", 409);
    }

    const now = new Date().toISOString();
    const created = await positionsRepo.create({
      code: body.code.toUpperCase(),
      title: body.title,
      departmentCode: body.departmentCode.toUpperCase(),
      level: body.level,
      defaultSystemRole: body.defaultSystemRole,
      description: body.description ?? "",
      active: body.active ?? true,
      createdAt: now,
      updatedAt: now,
    });

    await auditRepo.log({
      action: "POSITION_CREATED",
      entity: "POSITION",
      entityId: created.id,
      departmentCode: created.departmentCode,
      metadata: { code: created.code, title: created.title, level: created.level },
      userId: actor.id,
      actorName: actor.name,
      actorRole: actor.systemRole,
    });

    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
