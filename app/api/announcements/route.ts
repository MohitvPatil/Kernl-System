import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError, handleApiError, isApiResponse, requireUser } from "@/lib/api";
import { announcementsRepo, auditRepo, usersRepo } from "@/lib/db/repositories";
import { canPostAnnouncement, controlsDepartment, isAuditor, isGlobalController } from "@/lib/rbac";

const createAnnouncementSchema = z.object({
  title: z.string().min(3).max(240),
  body: z.string().min(5).max(4000),
  departmentCode: z.string().min(2).max(32).default("ALL"),
  pinned: z.boolean().optional().default(false),
});

export async function GET() {
  const actor = await requireUser();
  if (isApiResponse(actor)) return actor;

  const [list, users] = await Promise.all([
    announcementsRepo.list(),
    usersRepo.listAll(),
  ]);
  const userMap = new Map(users.map((u) => [u.id, u]));

  const visible = list.filter(
    (a) =>
      a.departmentCode === "ALL" ||
      a.departmentCode === actor.departmentCode ||
      isGlobalController(actor) ||
      isAuditor(actor) ||
      controlsDepartment(actor, a.departmentCode)
  );

  return NextResponse.json(
    visible.map((a) => ({
      ...a,
      authorName: userMap.get(a.authorId)?.name ?? "Leadership",
      authorRole: userMap.get(a.authorId)?.systemRole ?? "CEO",
    }))
  );
}

export async function POST(req: Request) {
  try {
    const actor = await requireUser();
    if (isApiResponse(actor)) return actor;

    if (!canPostAnnouncement(actor)) {
      return apiError("Forbidden: only Directors, CXOs, CEO, or System Admin can post announcements", 403);
    }

    const body = createAnnouncementSchema.parse(await req.json());
    const created = await announcementsRepo.create({
      title: body.title,
      body: body.body,
      departmentCode: body.departmentCode.toUpperCase(),
      pinned: body.pinned,
      authorId: actor.id,
    });

    await auditRepo.log({
      action: "ANNOUNCEMENT_POSTED",
      entity: "ANNOUNCEMENT",
      entityId: created.id,
      departmentCode: created.departmentCode,
      metadata: { title: created.title },
      userId: actor.id,
      actorName: actor.name,
      actorRole: actor.systemRole,
    });

    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
