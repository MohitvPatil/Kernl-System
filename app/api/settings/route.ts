import { NextResponse } from "next/server";
import {
  handleApiError,
  isApiResponse,
  requirePermission,
  requireUser,
} from "@/lib/api";
import { auditRepo, settingsRepo } from "@/lib/db/repositories";
import { orgSettingsUpdateSchema } from "@/lib/validations";

export async function GET() {
  const actor = await requireUser();
  if (isApiResponse(actor)) return actor;

  const settings = await settingsRepo.get();
  return NextResponse.json(settings);
}

export async function PATCH(req: Request) {
  try {
    const actor = await requirePermission("settings:manage");
    if (isApiResponse(actor)) return actor;

    const body = orgSettingsUpdateSchema.parse(await req.json());
    const updated = await settingsRepo.update(body, actor.id);

    await auditRepo.log({
      action: "ORG_SETTINGS_UPDATED",
      entity: "SETTINGS",
      entityId: updated.id,
      departmentCode: "ADMIN",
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
