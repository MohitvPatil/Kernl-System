import { NextResponse } from "next/server";
import { toErrorResponse } from "@/src/common/errors/AppError";
import { requireAuthContext } from "@/src/middleware/authContext";
import { assertAuthorized } from "@/src/middleware/policyGuard";
import { AuthenticationService } from "@/src/modules/authentication/service";

export async function GET() {
  try {
    const ctx = await requireAuthContext();
    assertAuthorized(ctx, "audit:logs:view");
    const history = await AuthenticationService.getLoginHistory(60);
    return NextResponse.json(history);
  } catch (err) {
    return toErrorResponse(err);
  }
}
