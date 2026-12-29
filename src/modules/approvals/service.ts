import {
  approvalWorkflowsRepo,
  auditRepo,
} from "@/lib/db/repositories";
import type { ApprovalWorkflowStep, SystemRole } from "@/lib/org-types";
import { AppError } from "@/src/common/errors/AppError";
import type { AuthContext } from "@/src/middleware/authContext";
import { assertAuthorized } from "@/src/middleware/policyGuard";

export class ApprovalWorkflowConfigService {
  static async listWorkflows() {
    return approvalWorkflowsRepo.list();
  }

  static async createWorkflow(
    ctx: AuthContext,
    input: {
      requestType:
        | "LEAVE"
        | "EXPENSE"
        | "PURCHASE_REQUEST"
        | "CLIENT_CONTRACT"
        | "SALARY_INCREMENT"
        | "IT_ACCESS"
        | "ONBOARDING";
      name: string;
      description: string;
      steps: Array<{
        stepOrder: number;
        stepName: string;
        approverDepartment: string;
        minRole: SystemRole;
        monetaryThresholdInr?: number | null;
        parallelGroup?: string | null;
      }>;
    }
  ) {
    assertAuthorized(ctx, "approvals:workflows:configure");
    const now = new Date().toISOString();

    const created = await approvalWorkflowsRepo.create({
      requestType: input.requestType,
      name: input.name,
      description: input.description,
      active: true,
      steps: input.steps as ApprovalWorkflowStep[],
      createdAt: now,
      updatedAt: now,
    });

    await auditRepo.log({
      action: "APPROVAL_WORKFLOW_CONFIGURED",
      entity: "APPROVAL_WORKFLOW",
      entityId: created.id,
      departmentCode: null,
      metadata: {
        name: created.name,
        requestType: created.requestType,
        stepCount: created.steps.length,
      },
      userId: ctx.user.id,
      actorName: ctx.user.name,
      actorRole: ctx.user.systemRole,
    });

    return created;
  }

  static async updateWorkflow(
    ctx: AuthContext,
    id: string,
    patch: {
      name?: string;
      description?: string;
      active?: boolean;
      steps?: ApprovalWorkflowStep[];
    }
  ) {
    assertAuthorized(ctx, "approvals:workflows:configure");
    const updated = await approvalWorkflowsRepo.update(id, {
      ...patch,
      updatedAt: new Date().toISOString(),
    });
    if (!updated) throw new AppError("Workflow not found", 404, "NOT_FOUND");

    await auditRepo.log({
      action: "APPROVAL_WORKFLOW_UPDATED",
      entity: "APPROVAL_WORKFLOW",
      entityId: updated.id,
      departmentCode: null,
      metadata: { name: updated.name, active: updated.active },
      userId: ctx.user.id,
      actorName: ctx.user.name,
      actorRole: ctx.user.systemRole,
    });

    return updated;
  }
}
