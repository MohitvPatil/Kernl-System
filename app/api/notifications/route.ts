import { NextResponse } from "next/server";
import { z } from "zod";
import { handleApiError, isApiResponse, requireUser } from "@/lib/api";
import { notificationsRepo } from "@/lib/db/repositories";

const patchNotificationSchema = z.object({
  id: z.string().optional(),
  markAll: z.boolean().optional(),
});

export async function GET() {
  const actor = await requireUser();
  if (isApiResponse(actor)) return actor;

  const list = await notificationsRepo.listForUser(actor.id);
  const unreadCount = list.filter((n) => !n.read).length;
  return NextResponse.json({ notifications: list.slice(0, 30), unreadCount });
}

export async function PATCH(req: Request) {
  try {
    const actor = await requireUser();
    if (isApiResponse(actor)) return actor;

    const body = patchNotificationSchema.parse(await req.json());
    if (body.markAll) {
      const updatedCount = await notificationsRepo.markAllRead(actor.id);
      return NextResponse.json({ updatedCount });
    }
    if (body.id) {
      const item = await notificationsRepo.findById(body.id);
      if (item && item.userId === actor.id) {
        const updated = await notificationsRepo.update(body.id, { read: true });
        return NextResponse.json(updated);
      }
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
