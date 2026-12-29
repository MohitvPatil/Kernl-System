import { NextResponse } from "next/server";
import { z } from "zod";
import { toErrorResponse } from "@/src/common/errors/AppError";
import { requireAuthContext } from "@/src/middleware/authContext";
import { OrganizationService } from "@/src/modules/organization/service";

const orgActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("CREATE_DIVISION"),
    code: z.string().min(2).max(40),
    name: z.string().min(2).max(160),
    departmentCode: z.string().min(2).max(32),
    leadUserId: z.string().nullable().optional(),
    description: z.string().max(500).optional(),
  }),
  z.object({
    action: z.literal("TRANSFER_EMPLOYEE"),
    userId: z.string().min(1),
    targetDepartmentCode: z.string().min(2).max(32),
    targetPositionId: z.string().optional(),
    targetPositionTitle: z.string().optional(),
    targetBranchId: z.string().nullable().optional(),
    reason: z.string().min(3).max(500),
  }),
]);

export async function GET() {
  try {
    await requireAuthContext();
    const tree = await OrganizationService.getHierarchyTree();
    return NextResponse.json(tree);
  } catch (err) {
    return toErrorResponse(err);
  }
}

export async function POST(req: Request) {
  try {
    const ctx = await requireAuthContext();
    const body = orgActionSchema.parse(await req.json());
    if (body.action === "CREATE_DIVISION") {
      const created = await OrganizationService.createDivision(ctx, body);
      return NextResponse.json(created, { status: 201 });
    }
    const transferred = await OrganizationService.transferEmployee(ctx, body);
    return NextResponse.json(transferred, { status: 200 });
  } catch (err) {
    return toErrorResponse(err);
  }
}
