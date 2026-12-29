import { NextResponse } from "next/server";
import { z } from "zod";
import { toErrorResponse } from "@/src/common/errors/AppError";
import { requireAuthContext } from "@/src/middleware/authContext";
import { ApprovalWorkflowConfigService } from "@/src/modules/approvals/service";
import { SYSTEM_ROLE_VALUES } from "@/lib/validations";

const wfCreateSchema = z.object({
  requestType: z.enum([
    "LEAVE",
    "EXPENSE",
    "PURCHASE_REQUEST",
    "CLIENT_CONTRACT",
    "SALARY_INCREMENT",
    "IT_ACCESS",
    "ONBOARDING",
  ]),
  name: z.string().min(3).max(160),
  description: z.string().max(500).default(""),
  steps: z
    .array(
      z.object({
        stepOrder: z.number().int().min(1),
        stepName: z.string().min(2).max(120),
        approverDepartment: z.string().min(2).max(40),
        minRole: z.enum(SYSTEM_ROLE_VALUES),
        monetaryThresholdInr: z.number().nullable().optional(),
        parallelGroup: z.string().nullable().optional(),
      })
    )
    .min(1),
});

const wfPatchSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(3).max(160).optional(),
  description: z.string().max(500).optional(),
  active: z.boolean().optional(),
});

export async function GET() {
  try {
    await requireAuthContext();
    const list = await ApprovalWorkflowConfigService.listWorkflows();
    return NextResponse.json(list);
  } catch (err) {
    return toErrorResponse(err);
  }
}

export async function POST(req: Request) {
  try {
    const ctx = await requireAuthContext();
    const body = wfCreateSchema.parse(await req.json());
    const created = await ApprovalWorkflowConfigService.createWorkflow(ctx, body);
    return NextResponse.json(created, { status: 201 });
  } catch (err) {
    return toErrorResponse(err);
  }
}

export async function PATCH(req: Request) {
  try {
    const ctx = await requireAuthContext();
    const { id, ...patch } = wfPatchSchema.parse(await req.json());
    const updated = await ApprovalWorkflowConfigService.updateWorkflow(ctx, id, patch);
    return NextResponse.json(updated);
  } catch (err) {
    return toErrorResponse(err);
  }
}
