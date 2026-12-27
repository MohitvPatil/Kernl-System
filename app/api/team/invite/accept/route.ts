import { NextResponse } from "next/server";
import { apiError } from "@/lib/api";
import {
  auditRepo,
  invitesRepo,
  projectMembersRepo,
  usersRepo,
} from "@/lib/db/repositories";

export async function POST(req: Request) {
  try {
    const { token } = await req.json();
    if (!token) {
      return apiError("Token is required", 400);
    }

    const invite = await invitesRepo.findByToken(String(token));
    if (!invite || invite.accepted || new Date(invite.expiresAt).getTime() < Date.now()) {
      return apiError("Invalid or expired invite", 400);
    }

    const user = await usersRepo.findByEmail(invite.email);
    if (!user) {
      return NextResponse.json(
        {
          message: "User not found. Please register with your Employee ID and email first.",
          email: invite.email,
        },
        { status: 404 }
      );
    }

    if (invite.projectId) {
      await projectMembersRepo.upsert(
        invite.projectId,
        user.id,
        invite.role,
        invite.position
      );
    }

    await invitesRepo.markAccepted(invite.id);

    await auditRepo.log({
      action: "INVITE_ACCEPTED",
      entity: "INVITE",
      entityId: invite.id,
      departmentCode: invite.departmentCode,
      metadata: { email: invite.email, projectId: invite.projectId },
      userId: user.id,
      actorName: user.name,
      actorRole: user.systemRole,
    });

    return NextResponse.json({ message: "Invite accepted successfully" });
  } catch (error) {
    console.error("Accept invite error:", error);
    return apiError("Failed to accept invite", 500);
  }
}
