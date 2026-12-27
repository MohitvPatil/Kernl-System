import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError, handleApiError, isApiResponse, requireUser } from "@/lib/api";
import {
  auditRepo,
  projectMembersRepo,
  projectsRepo,
  usersRepo,
} from "@/lib/db/repositories";
import { canManageProject } from "@/lib/rbac";
import { SYSTEM_ROLE_VALUES } from "@/lib/validations";

type Ctx = { params: Promise<{ id: string }> };

const memberSchema = z.object({
  userId: z.string().min(1),
  role: z.enum(SYSTEM_ROLE_VALUES).optional(),
  position: z.string().min(1).max(160).optional(),
});

export async function POST(req: Request, ctx: Ctx) {
  try {
    const actor = await requireUser();
    if (isApiResponse(actor)) return actor;

    const { id } = await ctx.params;
    const project = await projectsRepo.findById(id);
    if (!project) return apiError("Project not found", 404);

    if (!canManageProject(actor, project)) {
      return apiError("Forbidden: insufficient permissions to manage project members", 403);
    }

    const body = memberSchema.parse(await req.json());
    const targetUser = await usersRepo.findById(body.userId);
    if (!targetUser) return apiError("User not found", 404);

    const record = await projectMembersRepo.upsert(
      id,
      body.userId,
      body.role ?? targetUser.systemRole,
      body.position ?? targetUser.position
    );

    await auditRepo.log({
      action: "PROJECT_MEMBER_UPDATED",
      entity: "PROJECT",
      entityId: id,
      departmentCode: project.departmentCode,
      metadata: { targetUserId: body.userId, role: record.role, position: record.position },
      userId: actor.id,
      actorName: actor.name,
      actorRole: actor.systemRole,
    });

    return NextResponse.json({ ...record, user: targetUser });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(req: Request, ctx: Ctx) {
  const actor = await requireUser();
  if (isApiResponse(actor)) return actor;

  const { id } = await ctx.params;
  const project = await projectsRepo.findById(id);
  if (!project) return apiError("Project not found", 404);

  if (!canManageProject(actor, project)) {
    return apiError("Forbidden: insufficient permissions to remove project members", 403);
  }

  const { searchParams } = new URL(req.url);
  const userId = searchParams.get("userId");
  if (!userId) return apiError("userId query parameter is required", 400);

  await projectMembersRepo.remove(id, userId);
  return NextResponse.json({ message: "Member removed" });
}
