import { NextResponse } from "next/server";
import { z } from "zod";
import { toErrorResponse } from "@/src/common/errors/AppError";
import { requireAuthContext } from "@/src/middleware/authContext";
import { DashboardEngineService } from "@/src/modules/dashboards/service";

const prefSchema = z.object({
  widgetOrder: z.array(z.string()),
  hiddenWidgets: z.array(z.string()),
  dateRangePreset: z.enum(["7D", "30D", "QUARTER", "FY"]).default("30D"),
});

export async function GET() {
  try {
    const ctx = await requireAuthContext();
    const runtime = await DashboardEngineService.getRuntimeConfig(ctx);
    return NextResponse.json(runtime);
  } catch (err) {
    return toErrorResponse(err);
  }
}

export async function PUT(req: Request) {
  try {
    const ctx = await requireAuthContext();
    const body = prefSchema.parse(await req.json());
    const saved = await DashboardEngineService.saveUserPreferences(ctx, body);
    return NextResponse.json(saved);
  } catch (err) {
    return toErrorResponse(err);
  }
}

export async function DELETE() {
  try {
    const ctx = await requireAuthContext();
    const res = await DashboardEngineService.resetUserPreferences(ctx);
    return NextResponse.json(res);
  } catch (err) {
    return toErrorResponse(err);
  }
}
