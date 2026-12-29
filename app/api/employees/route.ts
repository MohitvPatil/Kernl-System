import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import {
  apiError,
  handleApiError,
  isApiResponse,
  requirePermission,
  requireUser,
} from "@/lib/api";
import {
  auditRepo,
  departmentsRepo,
  employeePositionsRepo,
  positionsRepo,
  projectMembersRepo,
  projectsRepo,
  tasksRepo,
  usersRepo,
} from "@/lib/db/repositories";
import { syncUserRoleToPosition } from "@/src/modules/positions/service";
import type { EmployeeView } from "@/lib/org-types";
import {
  canViewSensitiveEmployeeData,
  controlsDepartment,
  getAssignableRoles,
  getRoleRank,
  isAuditor,
  isGlobalController,
} from "@/lib/rbac";
import { employeeCreateSchema } from "@/lib/validations";

export async function GET(req: Request) {
  const actor = await requireUser();
  if (isApiResponse(actor)) return actor;

  const { searchParams } = new URL(req.url);
  const deptFilter = searchParams.get("department")?.trim().toUpperCase();
  const roleFilter = searchParams.get("role")?.trim().toUpperCase();
  const teamStatusFilter = searchParams.get("teamStatus")?.trim().toLowerCase();

  const [users, departments, projects, members, tasks] = await Promise.all([
    usersRepo.listAll(),
    departmentsRepo.list(),
    projectsRepo.list(),
    projectMembersRepo.listAll(),
    tasksRepo.list(),
  ]);

  const deptMap = new Map(departments.map((d) => [d.code, d.name]));
  const projectMap = new Map(projects.map((p) => [p.id, p.title]));

  const result: EmployeeView[] = users
    .filter((u) => u.status !== "OFFBOARDED")
    .filter((u) => (deptFilter ? u.departmentCode.toUpperCase() === deptFilter : true))
    .filter((u) => (roleFilter ? u.systemRole.toUpperCase() === roleFilter : true))
    .filter((u) => {
      if (teamStatusFilter === "null" || teamStatusFilter === "unassigned") {
        return u.teamStatus === null;
      }
      if (teamStatusFilter === "assigned") {
        return u.teamStatus !== null;
      }
      return true;
    })
    .map((u) => {
      const canSeeSensitive = canViewSensitiveEmployeeData(actor, u);
      const sameDeptOrLeadership =
        u.id === actor.id ||
        isGlobalController(actor) ||
        isAuditor(actor) ||
        controlsDepartment(actor, u.departmentCode) ||
        u.departmentCode === actor.departmentCode ||
        (actor.departmentCode === "HR" && getRoleRank(actor.systemRole) >= getRoleRank("SENIOR"));

      const userProjects = sameDeptOrLeadership
        ? members
            .filter((m) => m.userId === u.id)
            .map((m) => projectMap.get(m.projectId))
            .filter((t): t is string => Boolean(t))
        : [];
      const userTasks = sameDeptOrLeadership
        ? tasks.filter((t) => t.assignedToId === u.id)
        : [];

      return {
        id: u.id,
        employeeId: u.employeeId,
        name: u.name,
        email: u.email,
        systemRole: u.systemRole,
        role: u.systemRole,
        departmentCode: u.departmentCode,
        department: deptMap.get(u.departmentCode) ?? u.departmentCode,
        managedDepartments: u.managedDepartments,
        position: u.position,
        availability: u.availability,
        status: u.status,
        reportsToId: u.reportsToId,
        phone: canSeeSensitive ? u.phone : null,
        joinedDate: u.joinedDate,
        salary: canSeeSensitive ? u.salary : null,
        address: canSeeSensitive ? u.address : null,
        sensitiveRestricted: !canSeeSensitive,
        projects: userProjects,
        imageUrl: u.imageUrl,
        teamStatus: sameDeptOrLeadership ? u.teamStatus ?? null : null,
        currentProjectId: sameDeptOrLeadership ? u.currentProjectId ?? null : null,
        currentTeamPosition: sameDeptOrLeadership ? u.currentTeamPosition ?? null : null,
        teamHistory: sameDeptOrLeadership ? u.teamHistory ?? [] : [],
        resumeFileName: canSeeSensitive ? u.resumeFileName ?? null : null,
        resumeUploadedAt: canSeeSensitive ? u.resumeUploadedAt ?? null : null,
        taskStats: sameDeptOrLeadership
          ? {
              completed: userTasks.filter((t) => t.status === "COMPLETED").length,
              onIt: userTasks.filter((t) => t.status === "IN_PROGRESS" || t.status === "REVIEW").length,
              scheduled: userTasks.filter((t) => t.status === "TODO").length,
            }
          : undefined,
      };
    });

  return NextResponse.json(result);
}

export async function POST(req: Request) {
  try {
    const actor = await requirePermission("employees:create");
    if (isApiResponse(actor)) return actor;

    const body = employeeCreateSchema.parse(await req.json());
    const deptCode = body.departmentCode.toUpperCase();
    const dept = await departmentsRepo.findByCode(deptCode);
    if (!dept) {
      return apiError(`Unknown department '${deptCode}'`, 400);
    }

    const isHRProvisioner =
      actor.departmentCode === "HR" && getRoleRank(actor.systemRole) >= getRoleRank("SENIOR");

    if (!isGlobalController(actor) && !controlsDepartment(actor, deptCode) && !isHRProvisioner) {
      return apiError(
        `Forbidden: you do not have authority to provision employees in ${deptCode}`,
        403
      );
    }

    const allPositions = await positionsRepo.list();
    const matchedPos = allPositions.find(
      (p) => p.active && p.title.trim().toLowerCase() === body.position.trim().toLowerCase()
    );
    // Enforce rule: employee role follows the assigned organizational position
    const resolvedRole = matchedPos ? matchedPos.defaultSystemRole : body.systemRole;

    const assignableRoles = getAssignableRoles(actor);
    if (!assignableRoles.includes(resolvedRole)) {
      return apiError(
        `Forbidden: your role (${actor.systemRole}) cannot assign role '${resolvedRole}'`,
        403
      );
    }

    const managedDepts = isGlobalController(actor)
      ? resolvedRole === "ADMIN" || resolvedRole === "CEO"
        ? ["*"]
        : resolvedRole === "CXO"
          ? body.managedDepartments.length
            ? body.managedDepartments
            : [deptCode]
          : []
      : [];

    const passwordHash = body.password ? await bcrypt.hash(body.password, 10) : null;
    const status = passwordHash ? body.status : "INVITED";

    const created = await usersRepo.create({
      employeeId: body.employeeId,
      name: body.name,
      email: body.email,
      passwordHash,
      imageUrl: null,
      systemRole: resolvedRole,
      positionId: matchedPos?.id ?? null,
      departmentCode: deptCode,
      managedDepartments: managedDepts,
      position: matchedPos ? matchedPos.title : body.position,
      availability: body.availability,
      phone: body.phone,
      address: body.address,
      salary: body.salary,
      joinedDate: body.joinedDate || new Date().toISOString().slice(0, 10),
      reportsToId: body.reportsToId,
      status,
      emailVerifiedAt: passwordHash ? new Date().toISOString() : null,
    });

    if (matchedPos) {
      await syncUserRoleToPosition(actor, created.id, matchedPos, { departmentCode: deptCode });
      await employeePositionsRepo.create({
        userId: created.id,
        positionId: matchedPos.id,
        positionTitle: matchedPos.title,
        departmentCode: deptCode,
        branchId: created.branchId ?? null,
        divisionId: null,
        teamId: null,
        isPrimary: true,
        effectiveFrom: new Date().toISOString(),
        effectiveTo: null,
        assignedById: actor.id,
        changeReason: "Initial employee provisioning",
      });
    }

    await auditRepo.log({
      action: "EMPLOYEE_PROVISIONED",
      entity: "USER",
      entityId: created.id,
      departmentCode: created.departmentCode,
      metadata: {
        employeeId: created.employeeId,
        systemRole: created.systemRole,
        status: created.status,
      },
      userId: actor.id,
      actorName: actor.name,
      actorRole: actor.systemRole,
    });

    return NextResponse.json(
      {
        id: created.id,
        employeeId: created.employeeId,
        name: created.name,
        email: created.email,
        systemRole: created.systemRole,
        role: created.systemRole,
        departmentCode: created.departmentCode,
        department: dept.name,
        managedDepartments: created.managedDepartments,
        position: created.position,
        status: created.status,
      },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
