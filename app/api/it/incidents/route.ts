import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError, handleApiError, isApiResponse, requireUser } from "@/lib/api";
import { auditRepo, itIncidentsRepo, projectsRepo, usersRepo } from "@/lib/db/repositories";
import { canManageItIncidents, isAuditor, isGlobalController } from "@/lib/rbac";

const createIncidentSchema = z.object({
  title: z.string().min(3).max(240),
  severity: z.enum(["SEV1", "SEV2", "SEV3"]).default("SEV2"),
  serviceArea: z.enum(["B2B_SAAS", "B2C_APP", "ORACLE_DB", "INFRA_SECURITY"]).default("B2B_SAAS"),
  projectId: z.string().optional().nullable(),
  summary: z.string().min(3).max(2000),
});

const patchIncidentSchema = z.object({
  id: z.string().min(1),
  status: z.enum(["INVESTIGATING", "MITIGATED", "RESOLVED"]),
  summary: z.string().max(2000).optional(),
});

export async function GET() {
  const actor = await requireUser();
  if (isApiResponse(actor)) return actor;

  const [incidents, users, projects] = await Promise.all([
    itIncidentsRepo.list(),
    usersRepo.listAll(),
    projectsRepo.list(),
  ]);
  const userMap = new Map(users.map((u) => [u.id, u]));
  const projectMap = new Map(projects.map((p) => [p.id, p]));

  const canViewAllIncidents =
    isGlobalController(actor) ||
    isAuditor(actor) ||
    ["IT", "SECURITY", "OPERATIONS", "SUPPORT"].includes(actor.departmentCode);

  const visible = canViewAllIncidents
    ? incidents
    : incidents.filter((inc) => inc.reportedById === actor.id);

  return NextResponse.json(
    visible.map((inc) => ({
      ...inc,
      commanderName: userMap.get(inc.commanderId)?.name ?? "Lead",
      reportedByName: userMap.get(inc.reportedById)?.name ?? "Staff",
      projectTitle: inc.projectId ? projectMap.get(inc.projectId)?.title ?? inc.projectId : null,
    }))
  );
}

export async function POST(req: Request) {
  try {
    const actor = await requireUser();
    if (isApiResponse(actor)) return actor;

    const body = createIncidentSchema.parse(await req.json());
    const existing = await itIncidentsRepo.list();
    const incidentNumber = `INC-2026-${String(existing.length + 13).padStart(3, "0")}`;

    const created = await itIncidentsRepo.create({
      incidentNumber,
      title: body.title,
      severity: body.severity,
      status: "INVESTIGATING",
      serviceArea: body.serviceArea,
      projectId: body.projectId ?? null,
      commanderId: actor.id,
      reportedById: actor.id,
      summary: body.summary,
      resolvedAt: null,
    });

    await auditRepo.log({
      action: "IT_INCIDENT_REPORTED",
      entity: "INCIDENT",
      entityId: created.id,
      departmentCode: "IT",
      metadata: { incidentNumber: created.incidentNumber, severity: created.severity },
      userId: actor.id,
      actorName: actor.name,
      actorRole: actor.systemRole,
    });

    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: Request) {
  try {
    const actor = await requireUser();
    if (isApiResponse(actor)) return actor;

    if (!canManageItIncidents(actor)) {
      return apiError("Forbidden: only IT Senior+, Managers, Directors, CTO, CEO, or Admin can resolve incidents", 403);
    }

    const body = patchIncidentSchema.parse(await req.json());
    const updated = await itIncidentsRepo.update(body.id, {
      status: body.status,
      ...(body.summary !== undefined ? { summary: body.summary } : {}),
      ...(body.status === "RESOLVED" ? { resolvedAt: new Date().toISOString() } : {}),
    });
    if (!updated) return apiError("Incident not found", 404);

    return NextResponse.json(updated);
  } catch (error) {
    return handleApiError(error);
  }
}
