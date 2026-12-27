import { NextResponse } from "next/server";
import { apiError, handleApiError, isApiResponse, requireUser } from "@/lib/api";
import {
  commentsRepo,
  projectMembersRepo,
  projectsRepo,
  tasksRepo,
  usersRepo,
} from "@/lib/db/repositories";
import { canViewProject } from "@/lib/rbac";
import { commentSchema } from "@/lib/validations";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, ctx: Ctx) {
  const actor = await requireUser();
  if (isApiResponse(actor)) return actor;

  const { id } = await ctx.params;
  const task = await tasksRepo.findById(id);
  if (!task) return apiError("Task not found", 404);

  const [comments, users] = await Promise.all([
    commentsRepo.listByTask(id),
    usersRepo.listAll(),
  ]);
  const userMap = new Map(users.map((u) => [u.id, u]));

  return NextResponse.json(
    comments.map((c) => ({
      ...c,
      user: userMap.get(c.userId)
        ? {
            id: c.userId,
            name: userMap.get(c.userId)!.name,
            imageUrl: userMap.get(c.userId)!.imageUrl,
          }
        : null,
    }))
  );
}

export async function POST(req: Request, ctx: Ctx) {
  try {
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

    const body = commentSchema.parse(await req.json());
    const comment = await commentsRepo.create({
      body: body.body,
      taskId: id,
      userId: actor.id,
    });

    return NextResponse.json(
      {
        ...comment,
        user: { id: actor.id, name: actor.name, imageUrl: actor.imageUrl },
      },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
