import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { authCookies, hashToken } from "@/lib/auth";
import { refreshTokensRepo } from "@/lib/db/repositories";

export async function POST() {
  const cookieStore = await cookies();
  const refreshToken = cookieStore.get(authCookies.refresh)?.value;

  if (refreshToken) {
    await refreshTokensRepo.revoke(hashToken(refreshToken));
  }

  const response = NextResponse.json({ message: "Logged out successfully" });
  response.cookies.delete(authCookies.access);
  response.cookies.delete(authCookies.refresh);
  response.cookies.delete(authCookies.legacy);
  return response;
}
