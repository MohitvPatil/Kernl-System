import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { apiError, handleApiError, isApiResponse, requireUser } from "@/lib/api";
import { toPublicUser } from "@/lib/auth";
import {
  auditRepo,
  departmentsRepo,
  projectMembersRepo,
  tasksRepo,
  usersRepo,
} from "@/lib/db/repositories";
import { profileUpdateSchema } from "@/lib/validations";

export async function GET() {
  const actor = await requireUser();
  if (isApiResponse(actor)) return actor;

  const [user, departments, memberships, tasks] = await Promise.all([
    usersRepo.findById(actor.id),
    departmentsRepo.list(),
    projectMembersRepo.listByUser(actor.id),
    tasksRepo.list(),
  ]);

  if (!user) return apiError("Profile not found", 404);

  const dept = departments.find((d) => d.code === user.departmentCode);
  const myTasks = tasks.filter((t) => t.assignedToId === user.id);
  const completedTasks = myTasks.filter((t) => t.status === "COMPLETED").length;
  const onItTasks = myTasks.filter((t) => t.status === "IN_PROGRESS" || t.status === "REVIEW").length;
  const scheduledTasks = myTasks.filter((t) => t.status === "TODO").length;

  return NextResponse.json({
    ...toPublicUser(user),
    department: dept?.name ?? user.departmentCode,
    phone: user.phone,
    address: user.address,
    salary: user.salary,
    joinedDate: user.joinedDate,
    teamStatus: user.teamStatus ?? null,
    currentProjectId: user.currentProjectId ?? null,
    currentTeamPosition: user.currentTeamPosition ?? null,
    teamHistory: user.teamHistory ?? [],
    resumeFileName: user.resumeFileName ?? null,
    resumeUploadedAt: user.resumeUploadedAt ?? null,
    tasks: myTasks,
    stats: {
      totalProjects: memberships.length,
      assignedTasks: myTasks.length,
      completedTasks,
      onItTasks,
      scheduledTasks,
    },
  });
}

export async function PATCH(req: Request) {
  try {
    const actor = await requireUser();
    if (isApiResponse(actor)) return actor;

    const user = await usersRepo.findById(actor.id);
    if (!user) return apiError("Profile not found", 404);

    const body = profileUpdateSchema.parse(await req.json());
    let passwordHash = user.passwordHash;

    if (body.newPassword) {
      if (!body.currentPassword || !user.passwordHash) {
        return apiError("Current password is required to set a new password", 400);
      }
      const ok = await bcrypt.compare(body.currentPassword, user.passwordHash);
      if (!ok) {
        return apiError("Current password is incorrect", 400);
      }
      passwordHash = await bcrypt.hash(body.newPassword, 10);
    }

    const updated = await usersRepo.update(user.id, {
      ...(body.name !== undefined ? { name: body.name } : {}),
      ...(body.availability !== undefined ? { availability: body.availability } : {}),
      ...(body.phone !== undefined ? { phone: body.phone } : {}),
      ...(body.address !== undefined ? { address: body.address } : {}),
      ...(passwordHash !== user.passwordHash ? { passwordHash } : {}),
    });

    if (!updated) return apiError("Profile update failed", 500);

    await auditRepo.log({
      action: body.newPassword ? "PASSWORD_CHANGED" : "PROFILE_UPDATED",
      entity: "USER",
      entityId: updated.id,
      departmentCode: updated.departmentCode,
      metadata: null,
      userId: updated.id,
      actorName: updated.name,
      actorRole: updated.systemRole,
    });

    return NextResponse.json(toPublicUser(updated));
  } catch (error) {
    return handleApiError(error);
  }
}
