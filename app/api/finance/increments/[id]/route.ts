import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError, handleApiError, isApiResponse, requireUser } from "@/lib/api";
import {
  auditRepo,
  formatInrAmount,
  salaryIncrementsRepo,
  usersRepo,
} from "@/lib/db/repositories";
import {
  LARGE_INCREMENT_PCT_THRESHOLD,
  canApproveSalaryIncrement,
} from "@/lib/rbac";

type Ctx = { params: Promise<{ id: string }> };

const reviewSchema = z.object({
  action: z.enum(["APPROVE", "REJECT"]),
  reviewNotes: z.string().max(1000).optional().default(""),
});

export async function PATCH(req: Request, ctx: Ctx) {
  try {
    const actor = await requireUser();
    if (isApiResponse(actor)) return actor;

    const { id } = await ctx.params;
    const inc = await salaryIncrementsRepo.findById(id);
    if (!inc) return apiError("Increment request not found", 404);
    if (inc.status !== "PENDING") {
      return apiError(`Increment request is already ${inc.status}`, 400);
    }

    const target = await usersRepo.findById(inc.targetUserId);
    if (!target) return apiError("Target employee not found", 404);

    if (!canApproveSalaryIncrement(actor, inc.incrementPercent, target.systemRole)) {
      const msg =
        inc.incrementPercent > LARGE_INCREMENT_PCT_THRESHOLD
          ? `Forbidden: increments above ${LARGE_INCREMENT_PCT_THRESHOLD}% (${inc.incrementPercent}%) require Finance Director, CFO, CEO, or System Admin approval`
          : "Forbidden: insufficient Finance approval authority for this salary increment";
      return apiError(msg, 403);
    }

    const body = reviewSchema.parse(await req.json());
    const now = new Date().toISOString();

    if (body.action === "REJECT") {
      const updated = await salaryIncrementsRepo.update(id, {
        status: "REJECTED",
        reviewedById: actor.id,
        reviewNotes: body.reviewNotes || "Declined by Finance",
        reviewedAt: now,
      });

      await auditRepo.log({
        action: "SALARY_INCREMENT_REJECTED",
        entity: "SALARY_INCREMENT",
        entityId: id,
        departmentCode: inc.departmentCode,
        metadata: { employeeId: target.employeeId, reviewNotes: body.reviewNotes },
        userId: actor.id,
        actorName: actor.name,
        actorRole: actor.systemRole,
      });

      return NextResponse.json(updated);
    }

    // APPROVE -> Update employee's salary in /data/users.json
    const formattedNewSalary = formatInrAmount(inc.proposedSalaryNum);
    await usersRepo.update(target.id, {
      salary: formattedNewSalary,
    });

    const updated = await salaryIncrementsRepo.update(id, {
      status: "APPROVED",
      reviewedById: actor.id,
      reviewNotes: body.reviewNotes || "Approved by Finance",
      reviewedAt: now,
    });

    await auditRepo.log({
      action: "SALARY_INCREMENT_APPROVED",
      entity: "SALARY_INCREMENT",
      entityId: id,
      departmentCode: inc.departmentCode,
      metadata: {
        employeeId: target.employeeId,
        previousSalary: inc.currentSalary,
        newSalary: formattedNewSalary,
        incrementPercent: inc.incrementPercent,
      },
      userId: actor.id,
      actorName: actor.name,
      actorRole: actor.systemRole,
    });

    return NextResponse.json(updated);
  } catch (error) {
    return handleApiError(error);
  }
}
