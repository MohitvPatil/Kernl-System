import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  authCookies,
  generateToken,
  hashToken,
  isSecureCookieRequest,
  toPublicUser,
  verifyRefreshToken,
} from "@/lib/auth";
import { refreshTokensRepo, usersRepo } from "@/lib/db/repositories";

export async function POST(req: Request) {
  const cookieStore = await cookies();
  const refreshToken = cookieStore.get(authCookies.refresh)?.value;
  if (!refreshToken) {
    return NextResponse.json({ message: "Refresh token missing" }, { status: 401 });
  }

  try {
    const payload = verifyRefreshToken(refreshToken);
    const stored = await refreshTokensRepo.findValid(hashToken(refreshToken));
    if (!stored || stored.userId !== payload.userId) {
      return NextResponse.json({ message: "Refresh token invalid" }, { status: 401 });
    }

    const user = await usersRepo.findById(payload.userId);
    if (!user || user.deletedAt || user.status !== "ACTIVE") {
      return NextResponse.json({ message: "User inactive" }, { status: 401 });
    }

    const response = NextResponse.json({
      user: toPublicUser(user),
    });
    response.cookies.set(authCookies.access, generateToken(user.id, user.systemRole), {
      httpOnly: true,
      secure: isSecureCookieRequest(req),
      sameSite: "lax",
      path: "/",
      maxAge: 7 * 24 * 60 * 60,
    });
    return response;
  } catch {
    return NextResponse.json({ message: "Refresh token invalid" }, { status: 401 });
  }
}
