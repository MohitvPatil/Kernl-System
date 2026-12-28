import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError, handleApiError, isApiResponse, requireUser } from "@/lib/api";
import {
  auditRepo,
  formatInrAmount,
  parseInrAmount,
  salaryIncrementsRepo,
  usersRepo,
} from "@/lib/db/repositories";
import {
  LARGE_INCREMENT_PCT_THRESHOLD,
  canProposeSalaryIncrement,
  canViewFullFinanceLedger,
  controlsDepartment,
  getRoleRank,
  isGlobalController,
} from "@/lib/rbac";

const createIncrementSchema = z.object({
  targetUserId: z.string().min(1),
  proposedSalaryNum: z.number().positive(),
  effectiveDate: z.string().min(4),
  reason: z.string().min(3).max(1500),
});

export async function GET() {
  const actor = await requireUser();
  if (isApiResponse(actor)) return actor;

  const isHRSenior =
    actor.departmentCode === "HR" &&
    getRoleRank(actor.systemRole) >= getRoleRank("SENIOR");
  const fullFinance = canViewFullFinanceLedger(actor);

  const [increments, users] = await Promise.all([
    salaryIncrementsRepo.list(),
    usersRepo.listAll(),
  ]);
  const userMap = new Map(users.map((u) => [u.id, u]));

  const visible = increments.filter((inc) => {
    if (isGlobalController(actor) || fullFinance || isHRSenior) return true;
    if (controlsDepartment(actor, inc.departmentCode)) return true;
    return inc.requestedById === actor.id || inc.targetUserId === actor.id;
  });

  const enriched = visible.map((inc) => {
    const target = userMap.get(inc.targetUserId);
    const requester = userMap.get(inc.requestedById);
    const reviewer = inc.reviewedById ? userMap.get(inc.reviewedById) : null;
    return {
      ...inc,
      targetUser: target
        ? {
            id: target.id,
            employeeId: target.employeeId,
            name: target.name,
            position: target.position,
            departmentCode: target.departmentCode,
            systemRole: target.systemRole,
          }
        : null,
      requestedBy: requester
        ? { id: requester.id, name: requester.name, departmentCode: requester.departmentCode }
        : null,
      reviewedBy: reviewer ? { id: reviewer.id, name: reviewer.name } : null,
    };
  });

  return NextResponse.json(enriched);
}

export async function POST(req: Request) {
  try {
    const actor = await requireUser();
    if (isApiResponse(actor)) return actor;

    const body = createIncrementSchema.parse(await req.json());
    const target = await usersRepo.findById(body.targetUserId);
    if (!target) return apiError("Target employee not found", 404);

    if (!canProposeSalaryIncrement(actor, target)) {
      return apiError(
        "Forbidden: only HR (Senior+), the employee's Department CXO, CEO, or Admin can propose a salary increment",
        403
      );
    }

    const currentSalaryNum = parseInrAmount(target.salary);
    if (body.proposedSalaryNum <= currentSalaryNum) {
      return apiError("Proposed salary must be greater than current salary", 400);
    }

    const incrementPercent =
      currentSalaryNum > 0
        ? Math.round(((body.proposedSalaryNum - currentSalaryNum) / currentSalaryNum) * 1000) / 10
        : 100;

    const requiresExecutiveApproval =
      incrementPercent > LARGE_INCREMENT_PCT_THRESHOLD ||
      getRoleRank(target.systemRole) >= getRoleRank("CXO");

    const created = await salaryIncrementsRepo.create({
      targetUserId: target.id,
      requestedById: actor.id,
      departmentCode: target.departmentCode,
      currentSalary: target.salary,
      currentSalaryNum,
      proposedSalary: formatInrAmount(body.proposedSalaryNum),
      proposedSalaryNum: body.proposedSalaryNum,
      incrementPercent,
      effectiveDate: body.effectiveDate,
      reason: body.reason,
      requiresExecutiveApproval,
    });

    await auditRepo.log({
      action: "SALARY_INCREMENT_PROPOSED",
      entity: "SALARY_INCREMENT",
      entityId: created.id,
      departmentCode: target.departmentCode,
      metadata: {
        employeeId: target.employeeId,
        currentSalary: created.currentSalary,
        proposedSalary: created.proposedSalary,
        incrementPercent: created.incrementPercent,
        requiresExecutiveApproval,
      },
      userId: actor.id,
      actorName: actor.name,
      actorRole: actor.systemRole,
    });

    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
