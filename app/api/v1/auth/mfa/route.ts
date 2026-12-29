import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { z } from "zod";
import { auditRepo, usersRepo } from "@/lib/db/repositories";
import { buildTotpUri, generateBase32Secret, verifyTotp } from "@/lib/totp";
import { AppError, toErrorResponse } from "@/src/common/errors/AppError";
import { requireAuthContext } from "@/src/middleware/authContext";

const mfaActionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("BEGIN_SETUP") }),
  z.object({
    action: z.literal("VERIFY_ENABLE"),
    code: z.string().regex(/^\d{6}$/, "Enter a valid 6-digit code"),
  }),
  z.object({
    action: z.literal("DISABLE"),
    currentPassword: z.string().optional(),
    code: z.string().optional(),
  }),
]);

export async function GET() {
  try {
    const ctx = await requireAuthContext();
    const user = await usersRepo.findById(ctx.user.id);
    if (!user) throw new AppError("User not found", 404, "NOT_FOUND");

    const enabled = Boolean(user.mfaEnabled);
    const hasPendingSecret = !enabled && Boolean(user.mfaSecret);

    return NextResponse.json({
      mfaEnabled: enabled,
      pendingSetup: hasPendingSecret,
      otpauthUri: hasPendingSecret && user.mfaSecret ? buildTotpUri(user.email, user.mfaSecret) : null,
      secretMasked: user.mfaSecret ? `${user.mfaSecret.slice(0, 4)}••••••••${user.mfaSecret.slice(-4)}` : null,
    });
  } catch (err) {
    return toErrorResponse(err);
  }
}

export async function POST(req: Request) {
  try {
    const ctx = await requireAuthContext();
    const body = mfaActionSchema.parse(await req.json());
    const user = await usersRepo.findById(ctx.user.id);
    if (!user) throw new AppError("User not found", 404, "NOT_FOUND");

    if (body.action === "BEGIN_SETUP") {
      const secret = generateBase32Secret(20);
      await usersRepo.update(user.id, {
        mfaSecret: secret,
        mfaEnabled: false,
      });

      await auditRepo.log({
        action: "MFA_SETUP_INITIATED",
        entity: "USER",
        entityId: user.id,
        departmentCode: user.departmentCode,
        metadata: { email: user.email },
        userId: user.id,
        actorName: user.name,
        actorRole: user.systemRole,
      });

      return NextResponse.json({
        secret,
        otpauthUri: buildTotpUri(user.email, secret),
      });
    }

    if (body.action === "VERIFY_ENABLE") {
      if (!user.mfaSecret) {
        throw new AppError("Initiate MFA setup first before verifying", 400, "MFA_NOT_INITIALIZED");
      }
      if (!verifyTotp(user.mfaSecret, body.code)) {
        throw new AppError("Invalid 6-digit authenticator code", 400, "INVALID_MFA_CODE");
      }
      await usersRepo.update(user.id, { mfaEnabled: true });

      await auditRepo.log({
        action: "MFA_ENABLED",
        entity: "USER",
        entityId: user.id,
        departmentCode: user.departmentCode,
        metadata: { email: user.email },
        userId: user.id,
        actorName: user.name,
        actorRole: user.systemRole,
      });

      return NextResponse.json({ mfaEnabled: true });
    }

    // DISABLE MFA requires either current password or valid TOTP code
    let verified = false;
    if (body.code && user.mfaSecret && verifyTotp(user.mfaSecret, body.code)) {
      verified = true;
    } else if (body.currentPassword && user.passwordHash) {
      verified = await bcrypt.compare(body.currentPassword, user.passwordHash);
    }
    if (!verified) {
      throw new AppError(
        "Provide a valid current password or 6-digit MFA code to disable MFA",
        401,
        "MFA_DISABLE_UNAUTHORIZED"
      );
    }

    await usersRepo.update(user.id, { mfaEnabled: false, mfaSecret: null });
    await auditRepo.log({
      action: "MFA_DISABLED",
      entity: "USER",
      entityId: user.id,
      departmentCode: user.departmentCode,
      metadata: { email: user.email },
      userId: user.id,
      actorName: user.name,
      actorRole: user.systemRole,
    });

    return NextResponse.json({ mfaEnabled: false });
  } catch (err) {
    return toErrorResponse(err);
  }
}
