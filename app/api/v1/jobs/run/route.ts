import { NextResponse } from "next/server";
import { toErrorResponse, AppError } from "@/src/common/errors/AppError";
import { requireAuthContext } from "@/src/middleware/authContext";
import { runEnterpriseHousekeepingSweep } from "@/src/jobs/scheduler";

export async function POST() {
  try {
    const ctx = await requireAuthContext();
    if (!["ADMIN", "CEO", "CXO"].includes(ctx.user.systemRole)) {
      throw new AppError(
        "Forbidden: only Admin, CEO, or CXO may trigger system housekeeping jobs",
        403,
        "FORBIDDEN"
      );
    }

    const summary = await runEnterpriseHousekeepingSweep({
      id: ctx.user.id,
      name: ctx.user.name,
      systemRole: ctx.user.systemRole,
    });

    return NextResponse.json(summary);
  } catch (err) {
    return toErrorResponse(err);
  }
}
