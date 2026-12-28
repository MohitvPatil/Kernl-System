import { NextResponse } from "next/server";
import { apiError, handleApiError, isApiResponse, requireUser } from "@/lib/api";
import {
  auditRepo,
  commentsRepo,
  projectMembersRepo,
  projectsRepo,
  tasksRepo,
  usersRepo,
} from "@/lib/db/repositories";
import {
  canDeleteTask,
  canUpdateTask,
  canViewProject,
  getRoleRank,
} from "@/lib/rbac";
import { taskUpdateSchema } from "@/lib/validations";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, ctx: Ctx) {
  const actor = await requireUser();
  if (isApiResponse(actor)) return actor;

  const { id } = await ctx.params;
  const task = await tasksRepo.findById(id);
  if (!task) return apiError("Task not found", 404);

  const project = await projectsRepo.findById(task.projectId);
  const members = project ? await projectMembersRepo.listByProject(project.id) : [];

  if (
    project &&
    !canViewProject(actor, project, members.map((m) => m.userId)) &&
    task.assignedToId !== actor.id
  ) {
    return apiError("Forbidden", 403);
  }

  const [comments, users] = await Promise.all([
    commentsRepo.listByTask(id),
    usersRepo.listAll(),
  ]);
  const userMap = new Map(users.map((u) => [u.id, u]));

  return NextResponse.json({
    ...task,
    comments: comments.map((c) => ({
      ...c,
      user: userMap.get(c.userId)
        ? {
            id: c.userId,
            name: userMap.get(c.userId)!.name,
            imageUrl: userMap.get(c.userId)!.imageUrl,
          }
        : null,
    })),
  });
}

export async function PUT(req: Request, ctx: Ctx) {
  try {
    const actor = await requireUser();
    if (isApiResponse(actor)) return actor;

    const { id } = await ctx.params;
    const task = await tasksRepo.findById(id);
    if (!task) return apiError("Task not found", 404);

    if (!canUpdateTask(actor, task)) {
      return apiError("Forbidden: you cannot modify this task", 403);
    }

    const body = taskUpdateSchema.parse(await req.json());

    // Interns & Juniors can update status of their own assigned task, not reassign tasks
    if (
      body.assignedToId !== undefined &&
      body.assignedToId !== task.assignedToId &&
      getRoleRank(actor.systemRole) < getRoleRank("SENIOR")
    ) {
      return apiError("Forbidden: only Senior+, Managers, CXOs, or Admin/CEO can reassign tasks", 403);
    }

    const updated = await tasksRepo.update(id, {
      ...(body.title !== undefined ? { title: body.title } : {}),
      ...(body.description !== undefined ? { description: body.description } : {}),
      ...(body.priority !== undefined ? { priority: body.priority } : {}),
      ...(body.status !== undefined
        ? {
            status: body.status,
            completedAt:
              body.status === "COMPLETED"
                ? task.completedAt ?? new Date().toISOString()
                : null,
          }
        : {}),
      ...(body.dueDate !== undefined
        ? { dueDate: body.dueDate ? new Date(body.dueDate).toISOString() : null }
        : {}),
      ...(body.assignedToId !== undefined ? { assignedToId: body.assignedToId } : {}),
      ...(body.order !== undefined ? { order: body.order } : {}),
    });

    if (!updated) return apiError("Task not found", 404);

    await auditRepo.log({
      action: "TASK_UPDATED",
      entity: "TASK",
      entityId: updated.id,
      departmentCode: updated.departmentCode,
      metadata: { status: updated.status, priority: updated.priority },
      userId: actor.id,
      actorName: actor.name,
      actorRole: actor.systemRole,
    });

    return NextResponse.json(updated);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(_req: Request, ctx: Ctx) {
  const actor = await requireUser();
  if (isApiResponse(actor)) return actor;

  const { id } = await ctx.params;
  const task = await tasksRepo.findById(id);
  if (!task) return apiError("Task not found", 404);

  if (!canDeleteTask(actor, task)) {
    return apiError("Forbidden: insufficient role permissions to delete this task", 403);
  }

  await tasksRepo.softDelete(id);

  await auditRepo.log({
    action: "TASK_DELETED",
    entity: "TASK",
    entityId: id,
    departmentCode: task.departmentCode,
    metadata: { title: task.title },
    userId: actor.id,
    actorName: actor.name,
    actorRole: actor.systemRole,
  });

  return NextResponse.json({ message: "Task deleted successfully" });
}
