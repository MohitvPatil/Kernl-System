import { NextResponse } from "next/server";
import { apiError, handleApiError, isApiResponse, requireUser } from "@/lib/api";
import {
  auditRepo,
  projectMembersRepo,
  projectsRepo,
  tasksRepo,
  usersRepo,
} from "@/lib/db/repositories";
import {
  canManageTeamTasks,
  canViewProject,
  controlsDepartment,
  getRoleRank,
  isGlobalController,
} from "@/lib/rbac";
import { taskSchema } from "@/lib/validations";

export async function GET(req: Request) {
  const actor = await requireUser();
  if (isApiResponse(actor)) return actor;

  const { searchParams } = new URL(req.url);
  const projectId = searchParams.get("projectId") ?? undefined;
  const status = searchParams.get("status") ?? undefined;
  const q = searchParams.get("q")?.trim().toLowerCase();

  const [tasks, projects, members, users] = await Promise.all([
    tasksRepo.list(),
    projectsRepo.list(),
    projectMembersRepo.listAll(),
    usersRepo.listAll(),
  ]);

  const projectMap = new Map(projects.map((p) => [p.id, p]));
  const userMap = new Map(users.map((u) => [u.id, u]));

  const visible = tasks
    .filter((t) => {
      if (projectId && t.projectId !== projectId) return false;
      if (status && t.status !== status) return false;
      if (q && !t.title.toLowerCase().includes(q)) return false;

      const project = projectMap.get(t.projectId);
      if (!project) return false;
      const memberIds = members.filter((m) => m.projectId === project.id).map((m) => m.userId);
      return canViewProject(actor, project, memberIds) || t.assignedToId === actor.id;
    })
    .map((t) => {
      const project = projectMap.get(t.projectId);
      const assignee = t.assignedToId ? userMap.get(t.assignedToId) : null;
      return {
        ...t,
        assignedTo: assignee
          ? {
              id: assignee.id,
              name: assignee.name,
              email: assignee.email,
              systemRole: assignee.systemRole,
              departmentCode: assignee.departmentCode,
              imageUrl: assignee.imageUrl,
            }
          : null,
        project: project ? { id: project.id, title: project.title, departmentCode: project.departmentCode } : null,
      };
    });

  return NextResponse.json(visible);
}

export async function POST(req: Request) {
  try {
    const actor = await requireUser();
    if (isApiResponse(actor)) return actor;

    if (actor.systemRole === "INTERN") {
      return apiError("Forbidden: interns cannot create new tasks; contact your Senior Lead or Manager", 403);
    }

    const body = taskSchema.parse(await req.json());
    const project = await projectsRepo.findById(body.projectId);
    if (!project) return apiError("Project not found", 404);

    const members = await projectMembersRepo.listByProject(project.id);
    const isMember = members.some((m) => m.userId === actor.id);
    const hasDeptAccess =
      isGlobalController(actor) ||
      controlsDepartment(actor, project.departmentCode) ||
      (actor.departmentCode === project.departmentCode &&
        getRoleRank(actor.systemRole) >= getRoleRank("JUNIOR"));

    if (!isMember && !hasDeptAccess) {
      return apiError("Forbidden: you do not have access to add tasks to this project", 403);
    }

    const isTaskManager = canManageTeamTasks(actor, project.departmentCode);

    if (body.assignedToId && !isTaskManager && body.assignedToId !== actor.id) {
      return apiError(
        "Forbidden: only Managers, Senior Managers, CXOs, CEO, or Admin can assign tasks to other employees",
        403
      );
    }

    if (body.status === "COMPLETED" && !isTaskManager) {
      return apiError(
        "Forbidden: developers cannot create already-completed tasks; submit work to REVIEW for Manager verification",
        403
      );
    }

    if (body.priority === "URGENT" && !isTaskManager) {
      return apiError(
        "Forbidden: only Managers, Senior Managers, CXOs, CEO, or Admin can mark tasks URGENT",
        403
      );
    }

    const existingTasks = await tasksRepo.list();
    const task = await tasksRepo.create({
      title: body.title,
      description: body.description ?? null,
      priority: body.priority,
      status: body.status,
      dueDate: body.dueDate ? new Date(body.dueDate).toISOString() : null,
      completedAt: body.status === "COMPLETED" ? new Date().toISOString() : null,
      order: existingTasks.length,
      assignedToId: body.assignedToId ?? null,
      createdById: actor.id,
      projectId: project.id,
      departmentCode: project.departmentCode,
    });

    await auditRepo.log({
      action: "TASK_CREATED",
      entity: "TASK",
      entityId: task.id,
      departmentCode: task.departmentCode,
      metadata: { title: task.title, projectId: project.id },
      userId: actor.id,
      actorName: actor.name,
      actorRole: actor.systemRole,
    });

    const assignee = task.assignedToId ? await usersRepo.findById(task.assignedToId) : null;

    return NextResponse.json(
      {
        ...task,
        assignedTo: assignee
          ? {
              id: assignee.id,
              name: assignee.name,
              email: assignee.email,
              systemRole: assignee.systemRole,
              departmentCode: assignee.departmentCode,
              imageUrl: assignee.imageUrl,
            }
          : null,
        project: { id: project.id, title: project.title, departmentCode: project.departmentCode },
        comments: [],
        attachments: [],
      },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
