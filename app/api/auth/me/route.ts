import { NextResponse } from "next/server";
import { authCookies, getSessionCheck } from "@/lib/auth";

export async function GET() {
  const check = await getSessionCheck();
  if (check.status === "OK") {
    return NextResponse.json(check.user);
  }
  if (check.status === "SUSPENDED") {
    const res = NextResponse.json(
      {
        error: "You are suspended. You cannot access the system — please contact System Admin.",
        message: "You are suspended. You cannot access the system — please contact System Admin.",
        code: "ACCOUNT_SUSPENDED",
      },
      { status: 403 }
    );
    res.cookies.delete(authCookies.access);
    res.cookies.delete(authCookies.refresh);
    res.cookies.delete(authCookies.legacy);
    return res;
  }
  return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
}
