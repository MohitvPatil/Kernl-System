import { NextResponse } from "next/server";
import { apiError, handleApiError, isApiResponse, requireUser } from "@/lib/api";
import {
  auditRepo,
  departmentsRepo,
  projectMembersRepo,
  projectsRepo,
  tasksRepo,
  usersRepo,
} from "@/lib/db/repositories";
import {
  canCreateProjectInDepartment,
  canViewProject,
} from "@/lib/rbac";
import { projectSchema } from "@/lib/validations";

function buildUserSummary(user: Awaited<ReturnType<typeof usersRepo.findById>>) {
  if (!user) return null;
  return {
    id: user.id,
    employeeId: user.employeeId,
    name: user.name,
    email: user.email,
    role: user.systemRole,
    systemRole: user.systemRole,
    imageUrl: user.imageUrl,
    position: user.position,
    department: user.departmentCode,
    departmentCode: user.departmentCode,
    availability: user.availability,
  };
}

export async function GET(req: Request) {
  const actor = await requireUser();
  if (isApiResponse(actor)) return actor;

  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim().toLowerCase();
  const deptFilter = searchParams.get("department")?.trim().toUpperCase();

  const [projects, members, users, tasks] = await Promise.all([
    projectsRepo.list(),
    projectMembersRepo.listAll(),
    usersRepo.listAll(),
    tasksRepo.list(),
  ]);

  const userMap = new Map(users.map((u) => [u.id, u]));

  const visible = projects
    .filter((p) => (deptFilter ? p.departmentCode === deptFilter : true))
    .filter((p) => (q ? p.title.toLowerCase().includes(q) : true))
    .filter((p) => {
      const pMemberIds = members.filter((m) => m.projectId === p.id).map((m) => m.userId);
      return canViewProject(actor, p, pMemberIds);
    })
    .map((p) => {
      const pMembers = members
        .filter((m) => m.projectId === p.id)
        .map((m) => {
          const u = userMap.get(m.userId);
          return {
            id: m.id,
            userId: m.userId,
            projectId: m.projectId,
            role: m.role,
            position: m.position ?? u?.position ?? "Contributor",
            createdAt: m.createdAt,
            user: buildUserSummary(u ?? null) ?? {
              id: m.userId,
              employeeId: "",
              name: "Unknown",
              email: "",
              role: m.role,
              systemRole: m.role,
              imageUrl: null,
              position: m.position ?? "",
              department: p.departmentCode,
              departmentCode: p.departmentCode,
              availability: "Available",
            },
          };
        });

      const projectTasks = tasks.filter((t) => t.projectId === p.id);
      const completedCount = projectTasks.filter((t) => t.status === "COMPLETED").length;
      const computedProgress =
        projectTasks.length > 0
          ? Math.round((completedCount / projectTasks.length) * 100)
          : p.progress;

      return {
        ...p,
        progress: computedProgress,
        owner: buildUserSummary(userMap.get(p.ownerId) ?? null),
        members: pMembers,
        _count: { tasks: projectTasks.length },
      };
    });

  return NextResponse.json(visible);
}

export async function POST(req: Request) {
  try {
    const actor = await requireUser();
    if (isApiResponse(actor)) return actor;

    const body = projectSchema.parse(await req.json());
    const departmentCode = (body.departmentCode ?? actor.departmentCode).toUpperCase();

    const dept = await departmentsRepo.findByCode(departmentCode);
    if (!dept) {
      return apiError(`Unknown department '${departmentCode}'`, 400);
    }

    if (!canCreateProjectInDepartment(actor, departmentCode)) {
      return apiError(
        `Forbidden: your role (${actor.systemRole} in ${actor.departmentCode}) cannot create projects in ${departmentCode}`,
        403
      );
    }

    const now = new Date().toISOString();
    const project = await projectsRepo.create({
      title: body.title,
      description: body.description ?? null,
      departmentCode,
      assignedAt: body.assignedAt ? new Date(body.assignedAt).toISOString() : now,
      deadline: body.deadline ? new Date(body.deadline).toISOString() : null,
      completedAt: body.state === "COMPLETED" ? now : null,
      state: body.state,
      health: body.health,
      progress: body.progress ?? 0,
      ownerId: actor.id,
    });

    const ownerMember = await projectMembersRepo.upsert(
      project.id,
      actor.id,
      actor.systemRole,
      actor.position
    );

    await auditRepo.log({
      action: "PROJECT_CREATED",
      entity: "PROJECT",
      entityId: project.id,
      departmentCode: project.departmentCode,
      metadata: { title: project.title, state: project.state },
      userId: actor.id,
      actorName: actor.name,
      actorRole: actor.systemRole,
    });

    const ownerUser = await usersRepo.findById(actor.id);

    return NextResponse.json(
      {
        ...project,
        owner: buildUserSummary(ownerUser),
        members: [
          {
            ...ownerMember,
            user: buildUserSummary(ownerUser),
          },
        ],
        _count: { tasks: 0 },
      },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
