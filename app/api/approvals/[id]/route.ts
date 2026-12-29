import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError, handleApiError, isApiResponse, requireUser } from "@/lib/api";
import {
  approvalRequestsRepo,
  approvalWorkflowsRepo,
  auditRepo,
  notificationsRepo,
} from "@/lib/db/repositories";
import { canApproveWorkflowRequest, isAuditor } from "@/lib/rbac";

const decisionSchema = z.object({
  action: z.enum(["APPROVE", "REJECT", "RETURN", "ESCALATE", "CANCEL"]),
  comments: z.string().max(1000).optional().default(""),
});

export async function PATCH(
  req: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  try {
    const actor = await requireUser();
    if (isApiResponse(actor)) return actor;

    if (isAuditor(actor)) {
      return apiError("Forbidden: auditors cannot approve or modify workflow requests", 403);
    }

    const { id } = await ctx.params;
    const body = decisionSchema.parse(await req.json());

    const [request, workflows] = await Promise.all([
      approvalRequestsRepo.findById(id),
      approvalWorkflowsRepo.list(),
    ]);

    if (!request) return apiError("Approval request not found", 404);

    if (body.action === "CANCEL") {
      if (request.requestedById !== actor.id) {
        return apiError("Forbidden: only the requester can cancel their own request", 403);
      }
      if (["APPROVED", "REJECTED", "CANCELLED"].includes(request.status)) {
        return apiError("Cannot cancel a closed approval request", 400);
      }
      const now = new Date().toISOString();
      const updated = await approvalRequestsRepo.update(id, {
        status: "CANCELLED",
        history: [
          ...request.history,
          {
            id: `ah-${Date.now()}`,
            stepOrder: request.currentStepOrder,
            stepName: "Cancelled by Requester",
            actorId: actor.id,
            actorName: actor.name,
            actorRole: actor.systemRole,
            decision: "CANCELLED",
            comments: body.comments || "Withdrawn by requester",
            decidedAt: now,
          },
        ],
        finalDecisionAt: now,
        updatedAt: now,
      });
      return NextResponse.json(updated);
    }

    // Strict separation of duties check
    if (request.requestedById === actor.id) {
      return apiError(
        "Forbidden: separation of duties prevents approving or reviewing your own request",
        403
      );
    }

    if (!["SUBMITTED", "UNDER_REVIEW", "ESCALATED"].includes(request.status)) {
      return apiError(`Request is already ${request.status}`, 400);
    }

    const wf = workflows.find((w) => w.id === request.workflowId);
    const currentStageSteps =
      wf?.steps.filter((s) => s.stepOrder === request.currentStepOrder) ?? [];
    if (!wf || currentStageSteps.length === 0) {
      return apiError("Invalid workflow step configuration", 400);
    }

    // Track approvals recorded in the active review round (since last RETURNED/SUBMITTED)
    const lastResetIdx = [...request.history]
      .reverse()
      .findIndex((h) => h.decision === "RETURNED" || h.decision === "SUBMITTED");
    const activeRoundHistory =
      lastResetIdx >= 0
        ? request.history.slice(request.history.length - lastResetIdx)
        : request.history;
    const approvedNamesInStage = new Set(
      activeRoundHistory
        .filter((h) => h.stepOrder === request.currentStepOrder && h.decision === "APPROVED")
        .map((h) => h.stepName)
    );

    const pendingAuthorizedStep = currentStageSteps.find(
      (s) =>
        !approvedNamesInStage.has(s.stepName) &&
        canApproveWorkflowRequest(actor, request, s.approverDepartment, s.minRole)
    );
    const fallbackAuthorizedStep = currentStageSteps.find((s) =>
      canApproveWorkflowRequest(actor, request, s.approverDepartment, s.minRole)
    );
    const currentStep = pendingAuthorizedStep ?? fallbackAuthorizedStep;

    if (!currentStep) {
      return apiError(
        "Forbidden: your role, department, or monetary limit does not authorize this approval step",
        403
      );
    }

    const now = new Date().toISOString();
    let nextStatus = request.status;
    let nextStepOrder = request.currentStepOrder;
    let finalDecisionAt = request.finalDecisionAt;

    if (body.action === "APPROVE") {
      approvedNamesInStage.add(currentStep.stepName);
      const allStageStepsDone = currentStageSteps.every((s) =>
        approvedNamesInStage.has(s.stepName)
      );
      if (!allStageStepsDone) {
        nextStepOrder = request.currentStepOrder;
        nextStatus = "UNDER_REVIEW";
      } else {
        const nextOrders = wf.steps
          .map((s) => s.stepOrder)
          .filter((o) => o > request.currentStepOrder)
          .sort((a, b) => a - b);
        if (nextOrders.length > 0) {
          nextStepOrder = nextOrders[0];
          nextStatus = "UNDER_REVIEW";
        } else {
          nextStatus = "APPROVED";
          finalDecisionAt = now;
        }
      }
    } else if (body.action === "REJECT") {
      nextStatus = "REJECTED";
      finalDecisionAt = now;
    } else if (body.action === "RETURN") {
      nextStatus = "RETURNED";
    } else if (body.action === "ESCALATE") {
      nextStatus = "ESCALATED";
    }

    const decisionVerb =
      body.action === "APPROVE"
        ? "APPROVED"
        : body.action === "REJECT"
          ? "REJECTED"
          : body.action === "RETURN"
            ? "RETURNED"
            : "ESCALATED";

    const updated = await approvalRequestsRepo.update(id, {
      currentStepOrder: nextStepOrder,
      status: nextStatus,
      finalDecisionAt,
      history: [
        ...request.history,
        {
          id: `ah-${Date.now()}`,
          stepOrder: currentStep.stepOrder,
          stepName: currentStep.stepName,
          actorId: actor.id,
          actorName: actor.name,
          actorRole: actor.systemRole,
          decision: decisionVerb,
          comments: body.comments || `${decisionVerb} at ${currentStep.stepName}`,
          decidedAt: now,
        },
      ],
      updatedAt: now,
    });

    await notificationsRepo.create({
      userId: request.requestedById,
      category: "APPROVAL",
      title: `Approval ${nextStatus}: ${request.requestNumber}`,
      message: `${actor.name} (${actor.systemRole}) marked "${request.title}" as ${nextStatus}.`,
      linkUrl: "/approvals",
      read: false,
      createdAt: now,
    });

    await auditRepo.log({
      action: `APPROVAL_STEP_${decisionVerb}`,
      entity: "APPROVAL_REQUEST",
      entityId: request.id,
      departmentCode: request.departmentCode,
      metadata: {
        requestNumber: request.requestNumber,
        stepName: currentStep.stepName,
        nextStatus,
        amountInr: request.amountInr,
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
