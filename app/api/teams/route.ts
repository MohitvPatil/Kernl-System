import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError, handleApiError, isApiResponse, requireUser } from "@/lib/api";
import {
  auditRepo,
  departmentsRepo,
  projectMembersRepo,
  projectsRepo,
  teamsRepo,
  usersRepo,
} from "@/lib/db/repositories";
import { controlsDepartment, getRoleRank, isGlobalController } from "@/lib/rbac";

const createTeamSchema = z.object({
  code: z.string().min(3).max(32),
  name: z.string().min(3).max(160),
  departmentCode: z.string().min(2).max(32),
  projectId: z.string().optional().nullable(),
  leadUserId: z.string().min(1),
  sprintCadence: z.string().min(2).max(64).default("2-Week Agile"),
  slaTier: z.string().min(2).max(64).default("Standard Business SLA"),
  locationHub: z.string().min(2).max(120).default("Bangalore HQ"),
  focusAreas: z.array(z.string()).default([]),
  capacity: z.number().int().min(1).max(200).default(10),
  status: z.enum(["ACTIVE", "SCALING", "MAINTENANCE"]).default("ACTIVE"),
  description: z.string().max(1000).optional().default(""),
});

export async function GET(req: Request) {
  const actor = await requireUser();
  if (isApiResponse(actor)) return actor;

  const { searchParams } = new URL(req.url);
  const deptFilter = searchParams.get("department")?.trim().toUpperCase();

  const [teams, projects, members, users] = await Promise.all([
    teamsRepo.list(),
    projectsRepo.list(),
    projectMembersRepo.listAll(),
    usersRepo.listActive(),
  ]);

  const userMap = new Map(users.map((u) => [u.id, u]));
  const projectMap = new Map(projects.map((p) => [p.id, p]));

  const visible = teams.filter((t) => {
    if (deptFilter && t.departmentCode !== deptFilter) return false;
    if (isGlobalController(actor) || controlsDepartment(actor, t.departmentCode)) return true;
    if (actor.departmentCode === t.departmentCode && actor.systemRole !== "INTERN") return true;
    if (t.leadUserId === actor.id) return true;
    if (t.projectId) {
      return members.some((m) => m.projectId === t.projectId && m.userId === actor.id);
    }
    return false;
  });

  return NextResponse.json(
    visible.map((team) => {
      const lead = userMap.get(team.leadUserId);
      const proj = team.projectId ? projectMap.get(team.projectId) : null;
      const teamMembers = team.projectId
        ? members
            .filter((m) => m.projectId === team.projectId)
            .map((m) => {
              const u = userMap.get(m.userId);
              return u
                ? {
                    id: u.id,
                    employeeId: u.employeeId,
                    name: u.name,
                    email: u.email,
                    systemRole: u.systemRole,
                    position: m.position || u.position,
                  }
                : null;
            })
            .filter((x): x is NonNullable<typeof x> => Boolean(x))
        : [];

      return {
        ...team,
        projectTitle: proj?.title ?? null,
        lead: lead
          ? {
              id: lead.id,
              employeeId: lead.employeeId,
              name: lead.name,
              email: lead.email,
              systemRole: lead.systemRole,
              position: lead.position,
            }
          : null,
        memberCount: teamMembers.length,
        members: teamMembers,
      };
    })
  );
}

export async function POST(req: Request) {
  try {
    const actor = await requireUser();
    if (isApiResponse(actor)) return actor;

    const body = createTeamSchema.parse(await req.json());
    const deptCode = body.departmentCode.toUpperCase();

    const canCreate =
      isGlobalController(actor) ||
      controlsDepartment(actor, deptCode) ||
      (getRoleRank(actor.systemRole) >= getRoleRank("MANAGER") && actor.departmentCode === deptCode);

    if (!canCreate) {
      return apiError(`Forbidden: cannot create teams in ${deptCode}`, 403);
    }

    const dept = await departmentsRepo.findByCode(deptCode);
    if (!dept) return apiError(`Unknown department '${deptCode}'`, 400);

    const created = await teamsRepo.create({
      code: body.code.toUpperCase(),
      name: body.name,
      departmentCode: deptCode,
      projectId: body.projectId ?? null,
      leadUserId: body.leadUserId,
      sprintCadence: body.sprintCadence,
      slaTier: body.slaTier,
      locationHub: body.locationHub,
      focusAreas: body.focusAreas,
      capacity: body.capacity,
      status: body.status,
      description: body.description,
    });

    await auditRepo.log({
      action: "TEAM_CREATED",
      entity: "TEAM",
      entityId: created.id,
      departmentCode: created.departmentCode,
      metadata: { code: created.code, name: created.name, capacity: created.capacity },
      userId: actor.id,
      actorName: actor.name,
      actorRole: actor.systemRole,
    });

    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
