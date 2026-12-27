import { NextResponse } from "next/server";
import {
  handleApiError,
  isApiResponse,
  requirePermission,
  requireUser,
} from "@/lib/api";
import { auditRepo, departmentsRepo, projectsRepo, usersRepo } from "@/lib/db/repositories";
import { controlsDepartment, isGlobalController } from "@/lib/rbac";
import { departmentCreateSchema } from "@/lib/validations";

export async function GET() {
  const actor = await requireUser();
  if (isApiResponse(actor)) return actor;

  const [departments, users, projects] = await Promise.all([
    departmentsRepo.list(),
    usersRepo.listActive(),
    projectsRepo.list(),
  ]);

  const userMap = new Map(users.map((u) => [u.id, u]));

  const enriched = departments.map((dept) => {
    const deptUsers = users.filter((u) => u.departmentCode === dept.code);
    const deptProjects = projects.filter((p) => p.departmentCode === dept.code);
    const head = dept.headUserId ? userMap.get(dept.headUserId) : null;
    const cxos = users.filter(
      (u) =>
        u.systemRole === "CXO" &&
        (u.managedDepartments.includes(dept.code) || u.departmentCode === dept.code)
    );

    return {
      ...dept,
      headUser: head
        ? {
            id: head.id,
            name: head.name,
            email: head.email,
            position: head.position,
            systemRole: head.systemRole,
          }
        : null,
      cxoControllers: cxos.map((c) => ({
        id: c.id,
        name: c.name,
        position: c.position,
        email: c.email,
      })),
      employeeCount: deptUsers.length,
      projectCount: deptProjects.length,
      canManage: isGlobalController(actor) || controlsDepartment(actor, dept.code),
    };
  });

  return NextResponse.json(enriched);
}

export async function POST(req: Request) {
  try {
    const actor = await requirePermission("org:manage_departments");
    if (isApiResponse(actor)) return actor;

    const body = departmentCreateSchema.parse(await req.json());
    const created = await departmentsRepo.create({
      code: body.code.toUpperCase(),
      name: body.name,
      description: body.description,
      cxoTitle: body.cxoTitle,
      headUserId: body.headUserId ?? null,
      costCenter: body.costCenter.toUpperCase(),
    });

    await auditRepo.log({
      action: "DEPARTMENT_CREATED",
      entity: "DEPARTMENT",
      entityId: created.code,
      departmentCode: created.code,
      metadata: { name: created.name, costCenter: created.costCenter },
      userId: actor.id,
      actorName: actor.name,
      actorRole: actor.systemRole,
    });

    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
