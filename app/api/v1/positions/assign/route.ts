import { NextResponse } from "next/server";
import { z } from "zod";
import { toErrorResponse } from "@/src/common/errors/AppError";
import { requireAuthContext } from "@/src/middleware/authContext";
import { PositionsService } from "@/src/modules/positions/service";

const positionActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("ASSIGN_POSITION"),
    userId: z.string().min(1),
    positionId: z.string().min(1),
    departmentCode: z.string().optional(),
    branchId: z.string().nullable().optional(),
    divisionId: z.string().nullable().optional(),
    isPrimary: z.boolean().optional().default(true),
    changeReason: z.string().min(3).max(400),
  }),
  z.object({
    action: z.literal("SET_MANAGER"),
    employeeId: z.string().min(1),
    managerId: z.string().min(1),
    relationshipType: z.enum(["PRIMARY", "DOTTED_LINE"]).optional().default("PRIMARY"),
  }),
]);

export async function GET(req: Request) {
  try {
    const ctx = await requireAuthContext();
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get("userId") || ctx.user.id;
    const history = await PositionsService.getPositionHistory(userId);
    return NextResponse.json(history);
  } catch (err) {
    return toErrorResponse(err);
  }
}

export async function POST(req: Request) {
  try {
    const ctx = await requireAuthContext();
    const body = positionActionSchema.parse(await req.json());
    if (body.action === "ASSIGN_POSITION") {
      const result = await PositionsService.assignEmployeePosition(ctx, body);
      return NextResponse.json(result, { status: 201 });
    }
    const rel = await PositionsService.setReportingManager(ctx, body);
    return NextResponse.json(rel, { status: 201 });
  } catch (err) {
    return toErrorResponse(err);
  }
}
