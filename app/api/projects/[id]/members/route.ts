import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError, handleApiError, isApiResponse, requireUser } from "@/lib/api";
import {
  assignEmployeeToProjectTeam,
  auditRepo,
  projectsRepo,
  removeEmployeeFromProjectTeam,
  usersRepo,
} from "@/lib/db/repositories";
import { canManageProject, isGlobalController } from "@/lib/rbac";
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

    // Enforce single active team rule:
    // If employee is already on a DIFFERENT team (teamStatus !== null), manager must request transfer via HR
    if (
      targetUser.teamStatus !== null &&
      targetUser.currentProjectId &&
      targetUser.currentProjectId !== id &&
      !isGlobalController(actor)
    ) {
      return apiError(
        `${targetUser.name} is currently assigned to another project team. Submit a Transfer Request to HR instead.`,
        409
      );
    }

    const assignedPosition = body.position ?? targetUser.position;
    const assignedRole = body.role ?? targetUser.systemRole;

    const updatedUser = await assignEmployeeToProjectTeam({
      userId: targetUser.id,
      projectId: project.id,
      projectTitle: project.title,
      role: assignedRole,
      position: assignedPosition,
    });

    await auditRepo.log({
      action: "PROJECT_MEMBER_ASSIGNED",
      entity: "PROJECT",
      entityId: id,
      departmentCode: project.departmentCode,
      metadata: {
        targetUserId: body.userId,
        employeeId: targetUser.employeeId,
        role: assignedRole,
        position: assignedPosition,
        teamStatus: "ASSIGNED",
      },
      userId: actor.id,
      actorName: actor.name,
      actorRole: actor.systemRole,
    });

    return NextResponse.json({
      userId: targetUser.id,
      projectId: project.id,
      role: assignedRole,
      position: assignedPosition,
      user: updatedUser,
    });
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

  const targetUser = await usersRepo.findById(userId);
  if (!targetUser) return apiError("User not found", 404);

  const updatedUser = await removeEmployeeFromProjectTeam({
    userId,
    projectId: id,
    removedBy: actor.id,
  });

  await auditRepo.log({
    action: "PROJECT_MEMBER_REMOVED",
    entity: "PROJECT",
    entityId: id,
    departmentCode: project.departmentCode,
    metadata: {
      targetUserId: userId,
      employeeId: targetUser.employeeId,
      teamStatusResetTo: updatedUser?.teamStatus ?? null,
    },
    userId: actor.id,
    actorName: actor.name,
    actorRole: actor.systemRole,
  });

  return NextResponse.json({
    message: "Member removed from team; employee teamStatus reset to null",
    teamStatus: updatedUser?.teamStatus ?? null,
  });
}
