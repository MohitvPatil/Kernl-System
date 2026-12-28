import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api";
import {
  authCookies,
  createRefreshSession,
  generateToken,
  isSecureCookieRequest,
  toPublicUser,
} from "@/lib/auth";
import { auditRepo, usersRepo } from "@/lib/db/repositories";
import { loginSchema } from "@/lib/validations";

export async function POST(req: Request) {
  try {
    const body = loginSchema.parse(await req.json());
    const user = await usersRepo.findByEmail(body.email);

    if (!user || user.deletedAt || !user.passwordHash) {
      return NextResponse.json(
        { message: "Invalid email or password" },
        { status: 401 }
      );
    }

    if (user.status !== "ACTIVE") {
      return NextResponse.json(
        {
          message:
            user.status === "INVITED"
              ? "Account is pending activation. Complete registration using your Employee ID."
              : `Account is ${user.status.toLowerCase()}. Contact HR or System Admin.`,
        },
        { status: 403 }
      );
    }

    const validPassword = await bcrypt.compare(body.password, user.passwordHash);
    if (!validPassword) {
      await auditRepo.log({
        action: "LOGIN_FAILED",
        entity: "AUTH",
        entityId: user.id,
        departmentCode: user.departmentCode,
        metadata: { email: user.email },
        userId: user.id,
        actorName: user.name,
        actorRole: user.systemRole,
      });
      return NextResponse.json(
        { message: "Invalid email or password" },
        { status: 401 }
      );
    }

    const accessToken = generateToken(user.id, user.systemRole);
    const refreshToken = await createRefreshSession(user.id);

    await auditRepo.log({
      action: "LOGIN_SUCCESS",
      entity: "AUTH",
      entityId: user.id,
      departmentCode: user.departmentCode,
      metadata: { systemRole: user.systemRole },
      userId: user.id,
      actorName: user.name,
      actorRole: user.systemRole,
    });

    const response = NextResponse.json({
      user: toPublicUser(user),
    });

    const secureCookie = isSecureCookieRequest(req);
    response.cookies.set(authCookies.access, accessToken, {
      httpOnly: true,
      secure: secureCookie,
      sameSite: "lax",
      path: "/",
      maxAge: 7 * 24 * 60 * 60,
    });
    response.cookies.set(authCookies.refresh, refreshToken, {
      httpOnly: true,
      secure: secureCookie,
      sameSite: "lax",
      path: "/",
      maxAge: 30 * 24 * 60 * 60,
    });

    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
