import crypto from "crypto";
import { NextResponse } from "next/server";
import { apiError, handleApiError, isApiResponse, requirePermission } from "@/lib/api";
import { auditRepo, invitesRepo, projectsRepo } from "@/lib/db/repositories";
import type { SystemRole } from "@/lib/org-types";
import { controlsDepartment, getAssignableRoles, isGlobalController } from "@/lib/rbac";

export async function POST(req: Request) {
  try {
    const actor = await requirePermission("employees:invite");
    if (isApiResponse(actor)) return actor;

    const body = await req.json();
    const email = String(body.email || "").trim().toLowerCase();
    const projectId = body.projectId ? String(body.projectId) : null;
    const departmentCode = String(body.departmentCode || actor.departmentCode).toUpperCase();
    const role = (body.role || "JUNIOR") as SystemRole;
    const position = body.position ? String(body.position) : "Staff";
    const employeeId = body.employeeId ? String(body.employeeId).toUpperCase() : null;

    if (!email) {
      return apiError("Email is required", 400);
    }

    if (!isGlobalController(actor) && !controlsDepartment(actor, departmentCode) && actor.departmentCode !== "HR") {
      return apiError(`Forbidden: cannot invite employees into ${departmentCode}`, 403);
    }

    const assignable = getAssignableRoles(actor);
    if (!assignable.includes(role)) {
      return apiError(`Forbidden: cannot invite with role '${role}'`, 403);
    }

    if (projectId) {
      const project = await projectsRepo.findById(projectId);
      if (!project) return apiError("Project not found", 404);
    }

    const token = crypto.randomBytes(24).toString("hex");
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

    const invite = await invitesRepo.createOrRefresh({
      email,
      employeeId,
      projectId,
      departmentCode,
      role,
      position,
      token,
      accepted: false,
      invitedById: actor.id,
      expiresAt,
    });

    await auditRepo.log({
      action: "INVITE_SENT",
      entity: "INVITE",
      entityId: invite.id,
      departmentCode,
      metadata: { email, role, position, projectId },
      userId: actor.id,
      actorName: actor.name,
      actorRole: actor.systemRole,
    });

    return NextResponse.json({
      message: `Invitation recorded for ${email}`,
      invite: { id: invite.id, email: invite.email, token: invite.token },
      registrationLink: `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/register`,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
