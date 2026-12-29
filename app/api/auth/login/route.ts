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
import { verifyTotp } from "@/lib/totp";
import { auditRepo, loginHistoryRepo, usersRepo } from "@/lib/db/repositories";
import { AuthenticationService } from "@/src/modules/authentication/service";
import { loginSchema } from "@/lib/validations";

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_WINDOW_MS = 15 * 60 * 1000;

export async function POST(req: Request) {
  try {
    const body = loginSchema.parse(await req.json());
    const normalizedEmail = body.email.trim().toLowerCase();
    const ipAddress =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "127.0.0.1";
    const userAgent = req.headers.get("user-agent") || "Kernl-EMS-Client";

    // Sliding-window rate limit backed by data/system/login_history.json
    const history = await loginHistoryRepo.list();
    const cutoffIso = new Date(Date.now() - LOCKOUT_WINDOW_MS).toISOString();
    let consecutiveFailures = 0;
    for (const h of history) {
      if (h.email.toLowerCase() !== normalizedEmail) continue;
      if (h.createdAt < cutoffIso) break;
      if (h.success) break;
      consecutiveFailures += 1;
    }

    if (consecutiveFailures >= MAX_FAILED_ATTEMPTS) {
      return NextResponse.json(
        {
          message:
            "Too many failed login attempts. Account sign-in temporarily locked for 15 minutes.",
          code: "RATE_LIMITED",
        },
        { status: 429 }
      );
    }

    const user = await usersRepo.findByEmail(body.email);

    if (!user || user.deletedAt || !user.passwordHash) {
      await AuthenticationService.recordLoginAttempt({
        userId: "unknown",
        email: normalizedEmail,
        success: false,
        ipAddress,
        userAgent,
        mfaVerified: false,
      });
      return NextResponse.json(
        { message: "Invalid email or password" },
        { status: 401 }
      );
    }

    if (user.status === "SUSPENDED") {
      await AuthenticationService.recordLoginAttempt({
        userId: user.id,
        email: user.email,
        success: false,
        ipAddress,
        userAgent,
        mfaVerified: false,
      });
      return NextResponse.json(
        {
          message:
            "You are suspended. You cannot access the system — please contact System Admin or HR.",
          code: "ACCOUNT_SUSPENDED",
        },
        { status: 403 }
      );
    }

    if (user.status !== "ACTIVE") {
      return NextResponse.json(
        {
          message:
            "Account is pending activation. Complete registration using your Employee ID.",
        },
        { status: 403 }
      );
    }

    const validPassword = await bcrypt.compare(body.password, user.passwordHash);
    if (!validPassword) {
      await Promise.all([
        AuthenticationService.recordLoginAttempt({
          userId: user.id,
          email: user.email,
          success: false,
          ipAddress,
          userAgent,
          mfaVerified: false,
        }),
        auditRepo.log({
          action: "LOGIN_FAILED",
          entity: "AUTH",
          entityId: user.id,
          departmentCode: user.departmentCode,
          metadata: { email: user.email, ipAddress },
          userId: user.id,
          actorName: user.name,
          actorRole: user.systemRole,
        }),
      ]);
      return NextResponse.json(
        { message: "Invalid email or password" },
        { status: 401 }
      );
    }

    let verifiedTotp = false;
    if (user.mfaEnabled && user.mfaSecret) {
      if (!body.mfaCode) {
        return NextResponse.json(
          {
            message: "Multi-factor authentication required. Enter your 6-digit authenticator code.",
            code: "MFA_REQUIRED",
            mfaRequired: true,
          },
          { status: 401 }
        );
      }
      if (!verifyTotp(user.mfaSecret, body.mfaCode)) {
        await AuthenticationService.recordLoginAttempt({
          userId: user.id,
          email: user.email,
          success: false,
          ipAddress,
          userAgent,
          mfaVerified: false,
        });
        return NextResponse.json(
          {
            message: "Invalid 6-digit MFA code. Please try again.",
            code: "INVALID_MFA",
            mfaRequired: true,
          },
          { status: 401 }
        );
      }
      verifiedTotp = true;
    }

    const accessToken = generateToken(user.id, user.systemRole);
    const refreshToken = await createRefreshSession(user.id);

    await Promise.all([
      AuthenticationService.recordLoginAttempt({
        userId: user.id,
        email: user.email,
        success: true,
        ipAddress,
        userAgent,
        mfaVerified: verifiedTotp || ["ADMIN", "CEO", "CXO"].includes(user.systemRole),
      }),
      auditRepo.log({
        action: "LOGIN_SUCCESS",
        entity: "AUTH",
        entityId: user.id,
        departmentCode: user.departmentCode,
        metadata: { systemRole: user.systemRole, ipAddress },
        userId: user.id,
        actorName: user.name,
        actorRole: user.systemRole,
      }),
    ]);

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
