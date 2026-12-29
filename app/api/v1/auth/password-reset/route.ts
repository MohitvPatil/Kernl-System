import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { z } from "zod";
import { auditRepo, refreshTokensRepo, usersRepo } from "@/lib/db/repositories";
import { AppError, toErrorResponse } from "@/src/common/errors/AppError";
import { requireAuthContext } from "@/src/middleware/authContext";

const resetSchema = z.object({
  targetUserId: z.string().optional(),
  currentPassword: z.string().optional(),
  newPassword: z.string().min(8, "New password must be at least 8 characters"),
});

export async function POST(req: Request) {
  try {
    const ctx = await requireAuthContext();
    const body = resetSchema.parse(await req.json());

    const targetId = body.targetUserId || ctx.user.id;
    const isSelf = targetId === ctx.user.id;

    if (!isSelf && !ctx.isGlobalAdminOrCeo) {
      throw new AppError(
        "Forbidden: only Super Admin or CEO can reset another user's password",
        403,
        "FORBIDDEN"
      );
    }

    const target = await usersRepo.findById(targetId);
    if (!target || target.deletedAt) {
      throw new AppError("User not found", 404, "NOT_FOUND");
    }

    if (!isSelf && target.systemRole === "ADMIN" && ctx.user.systemRole !== "ADMIN") {
      throw new AppError(
        "Forbidden: CEO cannot reset System Admin password",
        403,
        "CEO_CANNOT_BE_ADMIN"
      );
    }

    if (isSelf) {
      if (!body.currentPassword || !target.passwordHash) {
        throw new AppError("Current password is required for self-reset", 400, "CURRENT_PASSWORD_REQUIRED");
      }
      const ok = await bcrypt.compare(body.currentPassword, target.passwordHash);
      if (!ok) {
        throw new AppError("Current password is incorrect", 401, "INVALID_PASSWORD");
      }
    }

    const nextHash = await bcrypt.hash(body.newPassword, 10);
    await usersRepo.update(target.id, { passwordHash: nextHash });
    await refreshTokensRepo.revokeAllForUser(target.id);

    await auditRepo.log({
      action: isSelf ? "SELF_PASSWORD_RESET" : "ADMIN_PASSWORD_RESET",
      entity: "USER",
      entityId: target.id,
      departmentCode: target.departmentCode,
      metadata: { targetEmail: target.email, sessionsRevoked: true },
      userId: ctx.user.id,
      actorName: ctx.user.name,
      actorRole: ctx.user.systemRole,
    });

    return NextResponse.json({
      reset: true,
      userId: target.id,
      sessionsRevoked: true,
    });
  } catch (err) {
    return toErrorResponse(err);
  }
}
