import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError, handleApiError, isApiResponse, requireUser } from "@/lib/api";
import { defectsRepo, testCasesRepo } from "@/lib/db/repositories";
import { canManageDepartmentModule, isAuditor, isGlobalController } from "@/lib/rbac";

const qaSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("CREATE_TEST_CASE"),
    projectId: z.string().min(1).default("project-1"),
    title: z.string().min(3).max(200),
    suite: z.enum(["REGRESSION", "SMOKE", "AUTOMATION", "SECURITY", "PERFORMANCE"]).default("REGRESSION"),
    automated: z.boolean().default(false),
  }),
  z.object({
    action: z.literal("RUN_TEST_CASE"),
    id: z.string().min(1),
    lastResult: z.enum(["PASSED", "FAILED", "BLOCKED"]),
  }),
  z.object({
    action: z.literal("REPORT_DEFECT"),
    projectId: z.string().min(1).default("project-1"),
    title: z.string().min(3).max(200),
    severity: z.enum(["CRITICAL", "HIGH", "MEDIUM", "LOW"]).default("HIGH"),
  }),
  z.object({
    action: z.literal("UPDATE_DEFECT"),
    id: z.string().min(1),
    status: z.enum(["OPEN", "IN_PROGRESS", "FIXED", "VERIFIED", "CLOSED"]),
  }),
]);

export async function GET() {
  const actor = await requireUser();
  if (isApiResponse(actor)) return actor;

  if (
    !isGlobalController(actor) &&
    !isAuditor(actor) &&
    actor.departmentCode !== "QA" &&
    actor.departmentCode !== "IT"
  ) {
    return apiError("Forbidden: QA workspace is limited to QA, IT, Execs, and Auditors", 403);
  }

  const [testCases, defects] = await Promise.all([testCasesRepo.list(), defectsRepo.list()]);
  return NextResponse.json({ testCases, defects });
}

export async function POST(req: Request) {
  try {
    const actor = await requireUser();
    if (isApiResponse(actor)) return actor;
    if (isAuditor(actor)) return apiError("Forbidden: read-only auditor", 403);

    const body = qaSchema.parse(await req.json());
    const now = new Date().toISOString();

    if (body.action === "REPORT_DEFECT") {
      const existing = await defectsRepo.list();
      const created = await defectsRepo.create({
        bugKey: `BUG-${413 + existing.length}`,
        projectId: body.projectId,
        title: body.title,
        severity: body.severity,
        status: "OPEN",
        reportedById: actor.id,
        assignedToId: null,
        createdAt: now,
        updatedAt: now,
      });
      return NextResponse.json(created, { status: 201 });
    }

    if (!canManageDepartmentModule(actor, "QA", "MID") && !canManageDepartmentModule(actor, "IT", "SENIOR")) {
      return apiError("Forbidden: only QA team members or IT Senior+ can modify test suites & defects", 403);
    }

    if (body.action === "CREATE_TEST_CASE") {
      const existing = await testCasesRepo.list();
      const created = await testCasesRepo.create({
        caseCode: `TC-EMS-${String(existing.length + 13).padStart(3, "0")}`,
        projectId: body.projectId,
        title: body.title,
        suite: body.suite,
        authorId: actor.id,
        lastResult: "NOT_RUN",
        automated: body.automated,
        updatedAt: now,
      });
      return NextResponse.json(created, { status: 201 });
    }

    if (body.action === "RUN_TEST_CASE") {
      const updated = await testCasesRepo.update(body.id, { lastResult: body.lastResult, updatedAt: now });
      return NextResponse.json(updated);
    }

    // Only QA Team Lead+ / Manager / Director verifies/closes a defect
    if (
      (body.status === "VERIFIED" || body.status === "CLOSED") &&
      !canManageDepartmentModule(actor, "QA", "TEAM_LEAD")
    ) {
      return apiError("Forbidden: only QA Team Lead, QA Manager, Head of QA, or Execs can verify/close defects", 403);
    }

    const updatedDefect = await defectsRepo.update(body.id, { status: body.status, updatedAt: now });
    return NextResponse.json(updatedDefect);
  } catch (error) {
    return handleApiError(error);
  }
}
