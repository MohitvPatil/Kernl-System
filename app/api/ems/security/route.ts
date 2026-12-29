import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError, handleApiError, isApiResponse, requireUser } from "@/lib/api";
import {
  accessReviewsRepo,
  auditRepo,
  securityIncidentsRepo,
  vulnerabilitiesRepo,
} from "@/lib/db/repositories";
import { canManageDepartmentModule, isAuditor, isGlobalController } from "@/lib/rbac";

const secSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("REPORT_SEC_INCIDENT"),
    title: z.string().min(3).max(200),
    category: z.enum(["PHISHING", "ACCESS_ANOMALY", "DLP", "MALWARE", "ZERO_DAY"]),
    severity: z.enum(["CRITICAL", "HIGH", "MEDIUM", "LOW"]),
    summary: z.string().min(4).max(1000),
  }),
  z.object({
    action: z.literal("UPDATE_VULN"),
    id: z.string().min(1),
    status: z.enum(["OPEN", "PATCHING", "MITIGATED", "ACCEPTED_RISK"]),
  }),
  z.object({
    action: z.literal("COMPLETE_ACCESS_REVIEW"),
    departmentCode: z.string().min(2).max(32),
    accountsReviewed: z.number().int().min(1),
    revocationsTriggered: z.number().int().min(0),
  }),
]);

export async function GET() {
  const actor = await requireUser();
  if (isApiResponse(actor)) return actor;

  if (
    !isGlobalController(actor) &&
    !isAuditor(actor) &&
    actor.departmentCode !== "SECURITY" &&
    actor.departmentCode !== "IT"
  ) {
    return apiError("Forbidden: InfoSec SOC desk restricted to Security, IT, Execs, and Auditors", 403);
  }

  const [incidents, vulnerabilities, accessReviews] = await Promise.all([
    securityIncidentsRepo.list(),
    vulnerabilitiesRepo.list(),
    accessReviewsRepo.list(),
  ]);

  return NextResponse.json({ incidents, vulnerabilities, accessReviews });
}

export async function POST(req: Request) {
  try {
    const actor = await requireUser();
    if (isApiResponse(actor)) return actor;
    if (isAuditor(actor)) return apiError("Forbidden: read-only auditor", 403);

    const body = secSchema.parse(await req.json());
    const now = new Date().toISOString();

    if (body.action === "REPORT_SEC_INCIDENT") {
      const existing = await securityIncidentsRepo.list();
      const created = await securityIncidentsRepo.create({
        incidentCode: `SEC-2026-${String(20 + existing.length).padStart(3, "0")}`,
        title: body.title,
        category: body.category,
        severity: body.severity,
        status: "DETECTED",
        commanderId: actor.id,
        summary: body.summary,
        createdAt: now,
        updatedAt: now,
      });
      await auditRepo.log({
        action: "SECURITY_INCIDENT_LOGGED",
        entity: "SECURITY_INCIDENT",
        entityId: created.id,
        departmentCode: "SECURITY",
        metadata: { incidentCode: created.incidentCode, severity: created.severity },
        userId: actor.id,
        actorName: actor.name,
        actorRole: actor.systemRole,
      });
      return NextResponse.json(created, { status: 201 });
    }

    if (!canManageDepartmentModule(actor, "SECURITY", "TEAM_LEAD")) {
      return apiError("Forbidden: only Security Team Lead+, CISO, CEO, or Admin can manage CVEs & access reviews", 403);
    }

    if (body.action === "UPDATE_VULN") {
      const updated = await vulnerabilitiesRepo.update(body.id, { status: body.status });
      return NextResponse.json(updated);
    }

    const createdReview = await accessReviewsRepo.create({
      quarter: "2027-Q1",
      departmentCode: body.departmentCode.toUpperCase(),
      reviewerId: actor.id,
      accountsReviewed: body.accountsReviewed,
      revocationsTriggered: body.revocationsTriggered,
      status: "COMPLETED",
      completedAt: now,
      createdAt: now,
    });
    return NextResponse.json(createdReview, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
