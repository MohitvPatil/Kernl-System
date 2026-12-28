import { NextResponse } from "next/server";
import { apiError, handleApiError, isApiResponse, requireUser } from "@/lib/api";
import {
  auditRepo,
  commentsRepo,
  financeExpensesRepo,
  financeInvoicesRepo,
  projectMembersRepo,
  projectsRepo,
  tasksRepo,
  usersRepo,
} from "@/lib/db/repositories";
import {
  canManageProject,
  canViewProject,
  canViewProjectFinance,
} from "@/lib/rbac";
import { projectUpdateSchema } from "@/lib/validations";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, ctx: Ctx) {
  const actor = await requireUser();
  if (isApiResponse(actor)) return actor;

  const { id } = await ctx.params;
  const project = await projectsRepo.findById(id);
  if (!project) return apiError("Project not found", 404);

  const [members, users, allTasks, allComments, allInvoices, allExpenses] = await Promise.all([
    projectMembersRepo.listByProject(id),
    usersRepo.listAll(),
    tasksRepo.list(),
    commentsRepo.listAll(),
    financeInvoicesRepo.list(),
    financeExpensesRepo.list(),
  ]);

  if (!canViewProject(actor, project, members.map((m) => m.userId))) {
    return apiError("Forbidden: you do not have access to this department project", 403);
  }

  const userMap = new Map(users.map((u) => [u.id, u]));
  const projectTasks = allTasks
    .filter((t) => t.projectId === id)
    .map((t) => ({
      ...t,
      assignedTo: t.assignedToId ? userMap.get(t.assignedToId) ?? null : null,
      comments: allComments
        .filter((c) => c.taskId === t.id)
        .map((c) => ({
          ...c,
          user: userMap.get(c.userId)
            ? {
                id: c.userId,
                name: userMap.get(c.userId)!.name,
                imageUrl: userMap.get(c.userId)!.imageUrl,
              }
            : null,
        })),
    }));

  const completedCount = projectTasks.filter((t) => t.status === "COMPLETED").length;
  const computedProgress =
    projectTasks.length > 0
      ? Math.round((completedCount / projectTasks.length) * 100)
      : project.progress;

  const showFinance = canViewProjectFinance(actor, project);
  let financeSummary = null;
  if (showFinance) {
    const pInvoices = allInvoices.filter((inv) => inv.projectId === id);
    const pExpenses = allExpenses.filter(
      (exp) => exp.projectId === id && (exp.status === "APPROVED" || exp.status === "PAID")
    );
    const contractValue = pInvoices.reduce(
      (max, inv) => Math.max(max, inv.contractValue),
      0
    );
    const collectedRevenue = pInvoices
      .filter((inv) => inv.status === "PAID")
      .reduce((sum, inv) => sum + inv.amount, 0);
    const pendingReceivables = pInvoices
      .filter((inv) => inv.status === "SENT" || inv.status === "OVERDUE")
      .reduce((sum, inv) => sum + inv.amount, 0);
    const approvedExpenses = pExpenses.reduce((sum, exp) => sum + exp.amount, 0);

    financeSummary = {
      contractValue,
      collectedRevenue,
      pendingReceivables,
      approvedExpenses,
      netMargin: collectedRevenue - approvedExpenses,
      invoiceCount: pInvoices.length,
    };
  }

  return NextResponse.json({
    ...project,
    progress: computedProgress,
    owner: userMap.get(project.ownerId) ?? null,
    members: members.map((m) => ({
      ...m,
      user: userMap.get(m.userId) ?? null,
    })),
    tasks: projectTasks,
    financeSummary,
    _count: { tasks: projectTasks.length },
  });
}

export async function PUT(req: Request, ctx: Ctx) {
  try {
    const actor = await requireUser();
    if (isApiResponse(actor)) return actor;

    const { id } = await ctx.params;
    const project = await projectsRepo.findById(id);
    if (!project) return apiError("Project not found", 404);

    if (!canManageProject(actor, project)) {
      return apiError("Forbidden: insufficient department permissions to edit this project", 403);
    }

    const body = projectUpdateSchema.parse(await req.json());
    const now = new Date().toISOString();

    const updated = await projectsRepo.update(id, {
      ...(body.title !== undefined ? { title: body.title } : {}),
      ...(body.description !== undefined ? { description: body.description } : {}),
      ...(body.assignedAt !== undefined
        ? { assignedAt: new Date(body.assignedAt).toISOString() }
        : {}),
      ...(body.deadline !== undefined
        ? { deadline: body.deadline ? new Date(body.deadline).toISOString() : null }
        : {}),
      ...(body.state !== undefined ? { state: body.state } : {}),
      ...(body.health !== undefined ? { health: body.health } : {}),
      ...(body.state === "COMPLETED"
        ? { completedAt: project.completedAt ?? now }
        : body.state !== undefined
          ? { completedAt: null }
          : {}),
    });

    if (!updated) return apiError("Project not found", 404);

    await auditRepo.log({
      action: "PROJECT_UPDATED",
      entity: "PROJECT",
      entityId: updated.id,
      departmentCode: updated.departmentCode,
      metadata: { title: updated.title, state: updated.state, health: updated.health },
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
  const project = await projectsRepo.findById(id);
  if (!project) return apiError("Project not found", 404);

  if (!canManageProject(actor, project)) {
    return apiError("Forbidden: insufficient permissions to delete this project", 403);
  }

  await projectsRepo.softDelete(id);

  await auditRepo.log({
    action: "PROJECT_DELETED",
    entity: "PROJECT",
    entityId: id,
    departmentCode: project.departmentCode,
    metadata: { title: project.title },
    userId: actor.id,
    actorName: actor.name,
    actorRole: actor.systemRole,
  });

  return NextResponse.json({ message: "Project deleted successfully" });
}
