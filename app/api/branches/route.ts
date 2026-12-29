import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError, handleApiError, isApiResponse, requireUser } from "@/lib/api";
import { auditRepo, branchesRepo, holidaysRepo, policiesRepo } from "@/lib/db/repositories";
import { isAuditor, isGlobalController } from "@/lib/rbac";
import { branchCreateSchema } from "@/lib/validations";

const createPolicySchema = z.object({
  code: z.string().min(3).max(40),
  title: z.string().min(3).max(200),
  category: z.enum(["HR", "SECURITY", "FINANCE", "IT", "LEGAL", "ADMIN"]),
  version: z.string().min(1).max(20).default("v1.0"),
  summary: z.string().min(5).max(2000),
  effectiveDate: z.string().min(4),
});

export async function GET() {
  const actor = await requireUser();
  if (isApiResponse(actor)) return actor;

  const [branches, holidays, policies] = await Promise.all([
    branchesRepo.list(),
    holidaysRepo.list(),
    policiesRepo.list(),
  ]);

  return NextResponse.json({
    branches,
    holidays,
    policies: policies.filter((p) => p.published || isGlobalController(actor)),
  });
}

export async function POST(req: Request) {
  try {
    const actor = await requireUser();
    if (isApiResponse(actor)) return actor;

    if (isAuditor(actor)) {
      return apiError("Forbidden: auditors have read-only access", 403);
    }

    const payload = (await req.json()) as { kind?: "BRANCH" | "POLICY"; [key: string]: unknown };
    const now = new Date().toISOString();

    if (payload.kind === "POLICY") {
      if (!isGlobalController(actor) && !["HR", "LAW", "SECURITY", "ADMIN"].includes(actor.departmentCode)) {
        return apiError("Forbidden: only authorized policy owners or leadership can publish policies", 403);
      }
      const parsed = createPolicySchema.parse(payload);
      const created = await policiesRepo.create({
        ...parsed,
        ownerDepartment: actor.departmentCode,
        published: true,
        createdAt: now,
        updatedAt: now,
      });
      await auditRepo.log({
        action: "POLICY_PUBLISHED",
        entity: "POLICY",
        entityId: created.id,
        departmentCode: created.ownerDepartment,
        metadata: { code: created.code, title: created.title },
        userId: actor.id,
        actorName: actor.name,
        actorRole: actor.systemRole,
      });
      return NextResponse.json(created, { status: 201 });
    }

    if (!isGlobalController(actor)) {
      return apiError("Forbidden: only Admin or CEO can add corporate branches", 403);
    }
    const body = branchCreateSchema.parse(payload);
    const created = await branchesRepo.create({
      ...body,
      code: body.code.toUpperCase(),
      createdAt: now,
      updatedAt: now,
    });
    await auditRepo.log({
      action: "BRANCH_CREATED",
      entity: "BRANCH",
      entityId: created.id,
      departmentCode: "ADMIN",
      metadata: { code: created.code, city: created.city },
      userId: actor.id,
      actorName: actor.name,
      actorRole: actor.systemRole,
    });
    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
