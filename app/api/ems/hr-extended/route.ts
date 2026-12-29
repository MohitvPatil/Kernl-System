import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError, handleApiError, isApiResponse, requireUser } from "@/lib/api";
import {
  appraisalsRepo,
  attendanceRepo,
  auditRepo,
  candidatesRepo,
  grievancesRepo,
  jobsRepo,
} from "@/lib/db/repositories";
import { canApproveStaffingRequests, getRoleRank, isAuditor, isGlobalController } from "@/lib/rbac";

const actionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("CREATE_JOB"),
    title: z.string().min(3).max(160),
    departmentCode: z.string().min(2).max(32),
    positionCode: z.string().min(2).max(40).default("POS-SDE2"),
    openings: z.number().int().min(1).default(1),
    location: z.string().min(2).max(60).default("BLR-HQ"),
  }),
  z.object({
    action: z.literal("ADD_CANDIDATE"),
    jobId: z.string().min(1),
    name: z.string().min(2).max(120),
    email: z.string().email(),
    notes: z.string().max(1000).optional().default(""),
  }),
  z.object({
    action: z.literal("UPDATE_CANDIDATE_STAGE"),
    id: z.string().min(1),
    stage: z.enum(["APPLIED", "SCREENING", "TECHNICAL", "FINAL_HR", "OFFERED", "HIRED", "REJECTED"]),
  }),
  z.object({
    action: z.literal("CREATE_APPRAISAL"),
    userId: z.string().min(1),
    departmentCode: z.string().min(2).max(32),
    cycle: z.string().min(3).max(80).default("FY2026 Annual Review"),
    rating: z.number().int().min(1).max(5),
    recommendedHikePct: z.number().min(0).max(50),
    summary: z.string().min(4).max(1000),
  }),
  z.object({
    action: z.literal("RESOLVE_GRIEVANCE"),
    id: z.string().min(1),
    status: z.enum(["INVESTIGATING", "RESOLVED", "DISMISSED"]),
    resolutionNotes: z.string().min(3).max(1000),
  }),
]);

export async function GET() {
  const actor = await requireUser();
  if (isApiResponse(actor)) return actor;

  const isHr = canApproveStaffingRequests(actor) || isAuditor(actor);
  const [jobs, candidates, appraisals, grievances, attendance] = await Promise.all([
    jobsRepo.list(),
    candidatesRepo.list(),
    appraisalsRepo.list(),
    grievancesRepo.list(),
    attendanceRepo.list(),
  ]);

  return NextResponse.json({
    jobs,
    candidates: isHr ? candidates : [],
    appraisals: isHr ? appraisals : appraisals.filter((a) => a.userId === actor.id || a.reviewerId === actor.id),
    grievances: isHr ? grievances : grievances.filter((g) => g.userId === actor.id),
    attendance: isHr ? attendance : attendance.filter((a) => a.userId === actor.id),
  });
}

export async function POST(req: Request) {
  try {
    const actor = await requireUser();
    if (isApiResponse(actor)) return actor;

    if (isAuditor(actor)) {
      return apiError("Forbidden: auditors cannot modify HR records", 403);
    }

    const body = actionSchema.parse(await req.json());
    const now = new Date().toISOString();

    if (body.action === "CREATE_JOB") {
      if (!canApproveStaffingRequests(actor)) {
        return apiError("Forbidden: only HR Senior+, CHRO, CEO, or Admin can open job requisitions", 403);
      }
      const existing = await jobsRepo.list();
      const created = await jobsRepo.create({
        reqCode: `REQ-${body.departmentCode.toUpperCase()}-2026-${String(existing.length + 1).padStart(2, "0")}`,
        title: body.title,
        departmentCode: body.departmentCode.toUpperCase(),
        positionCode: body.positionCode,
        openings: body.openings,
        location: body.location,
        status: "OPEN",
        hiringManagerId: actor.id,
        createdAt: now,
        updatedAt: now,
      });
      return NextResponse.json(created, { status: 201 });
    }

    if (body.action === "ADD_CANDIDATE") {
      if (!canApproveStaffingRequests(actor)) {
        return apiError("Forbidden: only HR Senior+ can manage ATS candidates", 403);
      }
      const created = await candidatesRepo.create({
        jobId: body.jobId,
        name: body.name,
        email: body.email,
        stage: "APPLIED",
        rating: 3,
        interviewerId: actor.id,
        notes: body.notes,
        createdAt: now,
        updatedAt: now,
      });
      return NextResponse.json(created, { status: 201 });
    }

    if (body.action === "UPDATE_CANDIDATE_STAGE") {
      if (!canApproveStaffingRequests(actor)) {
        return apiError("Forbidden: only HR Senior+ can advance ATS stages", 403);
      }
      const updated = await candidatesRepo.update(body.id, { stage: body.stage, updatedAt: now });
      return NextResponse.json(updated);
    }

    if (body.action === "CREATE_APPRAISAL") {
      if (!isGlobalController(actor) && getRoleRank(actor.systemRole) < getRoleRank("MANAGER") && !canApproveStaffingRequests(actor)) {
        return apiError("Forbidden: only Managers+ or HR Senior+ can submit appraisals", 403);
      }
      const created = await appraisalsRepo.create({
        userId: body.userId,
        reviewerId: actor.id,
        departmentCode: body.departmentCode,
        cycle: body.cycle,
        rating: body.rating,
        recommendedHikePct: body.recommendedHikePct,
        summary: body.summary,
        status: "SUBMITTED",
        createdAt: now,
        updatedAt: now,
      });
      await auditRepo.log({
        action: "APPRAISAL_SUBMITTED",
        entity: "APPRAISAL",
        entityId: created.id,
        departmentCode: created.departmentCode,
        metadata: { userId: created.userId, rating: created.rating },
        userId: actor.id,
        actorName: actor.name,
        actorRole: actor.systemRole,
      });
      return NextResponse.json(created, { status: 201 });
    }

    if (!canApproveStaffingRequests(actor)) {
      return apiError("Forbidden: only HR Senior+ or leadership can resolve grievances", 403);
    }
    const updated = await grievancesRepo.update(body.id, {
      status: body.status,
      resolutionNotes: body.resolutionNotes,
      assignedHrId: actor.id,
      updatedAt: now,
    });
    return NextResponse.json(updated);
  } catch (error) {
    return handleApiError(error);
  }
}
