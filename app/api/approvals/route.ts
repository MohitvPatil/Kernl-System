import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError, handleApiError, isApiResponse, requireUser } from "@/lib/api";
import {
  approvalRequestsRepo,
  approvalWorkflowsRepo,
  auditRepo,
  notificationsRepo,
  usersRepo,
} from "@/lib/db/repositories";
import {
  canApproveWorkflowRequest,
  controlsDepartment,
  getRoleRank,
  isAuditor,
  isGlobalController,
} from "@/lib/rbac";

const createApprovalSchema = z.object({
  requestType: z.enum([
    "LEAVE",
    "EXPENSE",
    "PURCHASE_REQUEST",
    "CLIENT_CONTRACT",
    "SALARY_INCREMENT",
    "IT_ACCESS",
    "ONBOARDING",
  ]),
  title: z.string().min(3).max(240),
  description: z.string().min(3).max(2000),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]).default("MEDIUM"),
  amountInr: z.number().nonnegative().nullable().optional().default(null),
  referenceEntityId: z.string().nullable().optional().default(null),
  submitImmediately: z.boolean().optional().default(true),
});

export async function GET() {
  const actor = await requireUser();
  if (isApiResponse(actor)) return actor;

  const [workflows, requests, users] = await Promise.all([
    approvalWorkflowsRepo.list(),
    approvalRequestsRepo.list(),
    usersRepo.listAll(),
  ]);

  const userMap = new Map(users.map((u) => [u.id, u]));
  const wfMap = new Map(workflows.map((w) => [w.id, w]));

  const visible = requests.filter((req) => {
    if (isGlobalController(actor) || isAuditor(actor)) return true;
    if (req.requestedById === actor.id) return true;
    if (
      controlsDepartment(actor, req.departmentCode) ||
      (req.departmentCode === actor.departmentCode &&
        getRoleRank(actor.systemRole) >= getRoleRank("MANAGER"))
    ) {
      return true;
    }
    const wf = wfMap.get(req.workflowId);
    const step = wf?.steps.find((s) => s.stepOrder === req.currentStepOrder);
    if (step && canApproveWorkflowRequest(actor, req, step.approverDepartment, step.minRole)) {
      return true;
    }
    return false;
  });

  return NextResponse.json({
    workflows,
    requests: visible.map((r) => {
      const wf = wfMap.get(r.workflowId);
      const currentStep = wf?.steps.find((s) => s.stepOrder === r.currentStepOrder) ?? null;
      return {
        ...r,
        requestedByName: userMap.get(r.requestedById)?.name ?? "Employee",
        requestedByRole: userMap.get(r.requestedById)?.systemRole ?? "MID",
        workflowName: wf?.name ?? r.requestType,
        currentStepName: currentStep?.stepName ?? "Completed",
        canCurrentUserApprove:
          currentStep && ["SUBMITTED", "UNDER_REVIEW", "ESCALATED"].includes(r.status)
            ? canApproveWorkflowRequest(
                actor,
                r,
                currentStep.approverDepartment,
                currentStep.minRole
              )
            : false,
      };
    }),
  });
}

export async function POST(req: Request) {
  try {
    const actor = await requireUser();
    if (isApiResponse(actor)) return actor;

    if (isAuditor(actor)) {
      return apiError("Forbidden: auditors cannot submit operational approval requests", 403);
    }

    const body = createApprovalSchema.parse(await req.json());
    const [workflows, existingRequests, activeUsers] = await Promise.all([
      approvalWorkflowsRepo.list(),
      approvalRequestsRepo.list(),
      usersRepo.listActive(),
    ]);

    const wf =
      workflows.find((w) => w.requestType === body.requestType && w.active) ??
      workflows[0];

    if (!wf) {
      return apiError("No configured approval workflow found", 400);
    }

    const now = new Date().toISOString();
    const requestNumber = `APR-2026-${String(existingRequests.length + 101).padStart(3, "0")}`;
    const initialStatus = body.submitImmediately ? "SUBMITTED" : "DRAFT";

    const created = await approvalRequestsRepo.create({
      requestNumber,
      requestType: body.requestType,
      title: body.title,
      description: body.description,
      requestedById: actor.id,
      departmentCode: actor.departmentCode,
      workflowId: wf.id,
      currentStepOrder: 1,
      status: initialStatus,
      priority: body.priority,
      amountInr: body.amountInr ?? null,
      referenceEntityId: body.referenceEntityId ?? null,
      attachments: [],
      history: [
        {
          id: `ah-${Date.now()}`,
          stepOrder: 0,
          stepName: body.submitImmediately ? "Submitted" : "Draft Saved",
          actorId: actor.id,
          actorName: actor.name,
          actorRole: actor.systemRole,
          decision: "SUBMITTED",
          comments: body.description.slice(0, 200),
          decidedAt: now,
        },
      ],
      finalDecisionAt: null,
      createdAt: now,
      updatedAt: now,
    });

    if (body.submitImmediately && wf.steps[0]) {
      const firstStep = wf.steps[0];
      const approvers = activeUsers
        .filter((u) => canApproveWorkflowRequest(u, created, firstStep.approverDepartment, firstStep.minRole))
        .slice(0, 3);
      await Promise.all(
        approvers.map((approver) =>
          notificationsRepo.create({
            userId: approver.id,
            category: "APPROVAL",
            title: `Approval Required: ${created.requestNumber}`,
            message: `${actor.name} (${actor.departmentCode}) submitted "${created.title}".`,
            linkUrl: "/approvals",
            read: false,
            createdAt: now,
          })
        )
      );
    }

    await auditRepo.log({
      action: "APPROVAL_REQUEST_CREATED",
      entity: "APPROVAL_REQUEST",
      entityId: created.id,
      departmentCode: created.departmentCode,
      metadata: {
        requestNumber: created.requestNumber,
        requestType: created.requestType,
        amountInr: created.amountInr,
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
