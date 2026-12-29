import { NextResponse } from "next/server";
import { apiError, handleApiError, isApiResponse, requireUser } from "@/lib/api";
import { auditRepo, positionsRepo } from "@/lib/db/repositories";
import { hasPermission, isAuditor } from "@/lib/rbac";
import { positionUpdateSchema } from "@/lib/validations";

export async function PATCH(
  req: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  try {
    const actor = await requireUser();
    if (isApiResponse(actor)) return actor;

    if (isAuditor(actor) || !hasPermission(actor, "positions:manage")) {
      return apiError("Forbidden: insufficient permissions to modify positions", 403);
    }

    const { id } = await ctx.params;
    const body = positionUpdateSchema.parse(await req.json());
    const updated = await positionsRepo.update(id, {
      ...body,
      ...(body.departmentCode ? { departmentCode: body.departmentCode.toUpperCase() } : {}),
      updatedAt: new Date().toISOString(),
    });

    if (!updated) return apiError("Position not found", 404);

    await auditRepo.log({
      action: "POSITION_UPDATED",
      entity: "POSITION",
      entityId: updated.id,
      departmentCode: updated.departmentCode,
      metadata: { title: updated.title, active: updated.active },
      userId: actor.id,
      actorName: actor.name,
      actorRole: actor.systemRole,
    });

    return NextResponse.json(updated);
  } catch (error) {
    return handleApiError(error);
  }
}
