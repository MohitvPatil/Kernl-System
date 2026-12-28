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
import { auditRepo, invitesRepo, usersRepo } from "@/lib/db/repositories";
import { registerSchema } from "@/lib/validations";

export async function POST(req: Request) {
  try {
    const body = registerSchema.parse(await req.json());
    const normalizedEmail = body.email.trim().toLowerCase();
    const employee = await usersRepo.findByEmployeeId(body.employeeId);

    if (!employee) {
      return NextResponse.json(
        {
          message:
            "Invalid Employee ID. Ask HR, your Department CXO, or System Admin to provision your Employee ID first.",
        },
        { status: 400 }
      );
    }

    if (employee.email.toLowerCase() !== normalizedEmail) {
      return NextResponse.json(
        { message: "Email does not match the company email registered for this Employee ID." },
        { status: 400 }
      );
    }

    if (employee.status === "ACTIVE" && employee.passwordHash) {
      return NextResponse.json(
        { message: "Account is already activated. Please sign in with your password." },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(body.password, 10);
    const updated = await usersRepo.update(employee.id, {
      passwordHash,
      status: "ACTIVE",
      emailVerifiedAt: new Date().toISOString(),
    });

    if (!updated) {
      return NextResponse.json({ message: "Failed to activate employee account" }, { status: 500 });
    }

    const invites = await invitesRepo.list();
    for (const inv of invites) {
      if (inv.email.toLowerCase() === normalizedEmail && !inv.accepted) {
        await invitesRepo.markAccepted(inv.id);
      }
    }

    await auditRepo.log({
      action: "USER_ACTIVATED",
      entity: "USER",
      entityId: updated.id,
      departmentCode: updated.departmentCode,
      metadata: { employeeId: updated.employeeId, systemRole: updated.systemRole },
      userId: updated.id,
      actorName: updated.name,
      actorRole: updated.systemRole,
    });

    const accessToken = generateToken(updated.id, updated.systemRole);
    const refreshToken = await createRefreshSession(updated.id);

    const response = NextResponse.json(
      {
        user: toPublicUser(updated),
        message: `Welcome ${updated.name}! Your corporate profile (${updated.employeeId}) is now active.`,
      },
      { status: 201 }
    );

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
