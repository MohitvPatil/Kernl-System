import { NextResponse } from "next/server";
import { toErrorResponse } from "@/src/common/errors/AppError";
import { requireAuthContext } from "@/src/middleware/authContext";
import { AuthenticationService } from "@/src/modules/authentication/service";

export async function GET() {
  try {
    const ctx = await requireAuthContext();
    return NextResponse.json(AuthenticationService.serializeAuthContext(ctx));
  } catch (err) {
    return toErrorResponse(err);
  }
}
