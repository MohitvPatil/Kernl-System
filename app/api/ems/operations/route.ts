import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError, handleApiError, isApiResponse, requireUser } from "@/lib/api";
import {
  softwareLicensesRepo,
  sprintsRepo,
  timesheetsRepo,
} from "@/lib/db/repositories";
import { canManageDepartmentModule, getRoleRank, isAuditor, isGlobalController } from "@/lib/rbac";

const opsSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("CREATE_SPRINT"),
    name: z.string().min(3).max(160),
    projectId: z.string().min(1),
    goal: z.string().min(3).max(500),
    startDate: z.string().min(4),
    endDate: z.string().min(4),
    plannedPoints: z.number().int().min(1).default(30),
  }),
  z.object({
    action: z.literal("LOG_TIMESHEET"),
    projectId: z.string().min(1),
    weekStart: z.string().min(4),
    hoursLogged: z.number().min(1).max(80),
    billableHours: z.number().min(0).max(80),
    summary: z.string().min(3).max(500),
  }),
  z.object({
    action: z.literal("APPROVE_TIMESHEET"),
    id: z.string().min(1),
  }),
]);

export async function GET() {
  const actor = await requireUser();
  if (isApiResponse(actor)) return actor;

  const canViewAll =
    isGlobalController(actor) ||
    isAuditor(actor) ||
    actor.departmentCode === "OPERATIONS" ||
    actor.departmentCode === "IT" ||
    getRoleRank(actor.systemRole) >= getRoleRank("MANAGER");

  const [sprints, timesheets, licenses] = await Promise.all([
    sprintsRepo.list(),
    timesheetsRepo.list(),
    softwareLicensesRepo.list(),
  ]);

  return NextResponse.json({
    sprints,
    timesheets: canViewAll ? timesheets : timesheets.filter((t) => t.userId === actor.id),
    licenses: canViewAll ? licenses : [],
  });
}

export async function POST(req: Request) {
  try {
    const actor = await requireUser();
    if (isApiResponse(actor)) return actor;
    if (isAuditor(actor)) return apiError("Forbidden: read-only auditor", 403);

    const body = opsSchema.parse(await req.json());
    const now = new Date().toISOString();

    if (body.action === "CREATE_SPRINT") {
      if (
        !canManageDepartmentModule(actor, "OPERATIONS", "TEAM_LEAD") &&
        !canManageDepartmentModule(actor, "IT", "TEAM_LEAD")
      ) {
        return apiError("Forbidden: only Operations/IT Team Leads or Managers+ can create sprints", 403);
      }
      const created = await sprintsRepo.create({
        name: body.name,
        projectId: body.projectId,
        departmentCode: actor.departmentCode,
        goal: body.goal,
        startDate: body.startDate,
        endDate: body.endDate,
        plannedPoints: body.plannedPoints,
        completedPoints: 0,
        status: "ACTIVE",
        createdAt: now,
      });
      return NextResponse.json(created, { status: 201 });
    }

    if (body.action === "LOG_TIMESHEET") {
      const created = await timesheetsRepo.create({
        userId: actor.id,
        projectId: body.projectId,
        departmentCode: actor.departmentCode,
        weekStart: body.weekStart,
        hoursLogged: body.hoursLogged,
        billableHours: body.billableHours,
        summary: body.summary,
        status: "SUBMITTED",
        approvedById: null,
        createdAt: now,
      });
      return NextResponse.json(created, { status: 201 });
    }

    if (
      !canManageDepartmentModule(actor, "OPERATIONS", "MANAGER") &&
      getRoleRank(actor.systemRole) < getRoleRank("MANAGER")
    ) {
      return apiError("Forbidden: only Managers or Operations leadership can approve timesheets", 403);
    }
    const existing = await timesheetsRepo.findById(body.id);
    if (existing && existing.userId === actor.id && !isGlobalController(actor)) {
      return apiError("Forbidden: cannot approve your own timesheet", 403);
    }
    const updated = await timesheetsRepo.update(body.id, {
      status: "APPROVED",
      approvedById: actor.id,
    });
    return NextResponse.json(updated);
  } catch (error) {
    return handleApiError(error);
  }
}
