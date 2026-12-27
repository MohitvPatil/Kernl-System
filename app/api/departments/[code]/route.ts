import { NextResponse } from "next/server";
import { apiError, handleApiError, isApiResponse, requirePermission } from "@/lib/api";
import { auditRepo, departmentsRepo } from "@/lib/db/repositories";
import { departmentUpdateSchema } from "@/lib/validations";

type Ctx = { params: Promise<{ code: string }> };

export async function PATCH(req: Request, ctx: Ctx) {
  try {
    const actor = await requirePermission("org:manage_departments");
    if (isApiResponse(actor)) return actor;

    const { code } = await ctx.params;
    const body = departmentUpdateSchema.parse(await req.json());
    const updated = await departmentsRepo.update(code, body);
    if (!updated) return apiError("Department not found", 404);

    await auditRepo.log({
      action: "DEPARTMENT_UPDATED",
      entity: "DEPARTMENT",
      entityId: updated.code,
      departmentCode: updated.code,
      metadata: body as Record<string, unknown>,
      userId: actor.id,
      actorName: actor.name,
      actorRole: actor.systemRole,
    });

    return NextResponse.json(updated);
  } catch (error) {
    return handleApiError(error);
  }
}
