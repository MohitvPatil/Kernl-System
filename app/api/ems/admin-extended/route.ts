import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError, handleApiError, isApiResponse, requireUser } from "@/lib/api";
import {
  meetingRoomsRepo,
  roomBookingsRepo,
  travelRequestsRepo,
  visitorsRepo,
} from "@/lib/db/repositories";
import { canManageAdminOps, isAuditor } from "@/lib/rbac";

const adminExtSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("BOOK_ROOM"),
    roomId: z.string().min(1),
    title: z.string().min(3).max(160),
    date: z.string().min(4),
    startTime: z.string().min(3),
    endTime: z.string().min(3),
  }),
  z.object({
    action: z.literal("REGISTER_VISITOR"),
    visitorName: z.string().min(2).max(120),
    company: z.string().min(2).max(120),
    branchCode: z.string().min(2).max(32).default("BLR-HQ"),
    purpose: z.string().min(3).max(300),
    visitDate: z.string().min(4),
  }),
  z.object({
    action: z.literal("DECIDE_TRAVEL"),
    id: z.string().min(1),
    status: z.enum(["APPROVED", "REJECTED"]),
  }),
]);

export async function GET() {
  const actor = await requireUser();
  if (isApiResponse(actor)) return actor;

  const isAdm = canManageAdminOps(actor) || isAuditor(actor);
  const [rooms, bookings, visitors, travels] = await Promise.all([
    meetingRoomsRepo.list(),
    roomBookingsRepo.list(),
    visitorsRepo.list(),
    travelRequestsRepo.list(),
  ]);

  return NextResponse.json({
    rooms,
    bookings,
    visitors: isAdm ? visitors : visitors.filter((v) => v.hostUserId === actor.id),
    travels: isAdm ? travels : travels.filter((t) => t.userId === actor.id),
  });
}

export async function POST(req: Request) {
  try {
    const actor = await requireUser();
    if (isApiResponse(actor)) return actor;

    if (isAuditor(actor)) {
      return apiError("Forbidden: auditors have read-only access", 403);
    }

    const body = adminExtSchema.parse(await req.json());
    const now = new Date().toISOString();

    if (body.action === "BOOK_ROOM") {
      const created = await roomBookingsRepo.create({
        roomId: body.roomId,
        userId: actor.id,
        departmentCode: actor.departmentCode,
        title: body.title,
        date: body.date,
        startTime: body.startTime,
        endTime: body.endTime,
        status: "CONFIRMED",
        createdAt: now,
      });
      return NextResponse.json(created, { status: 201 });
    }

    if (body.action === "REGISTER_VISITOR") {
      const existing = await visitorsRepo.list();
      const created = await visitorsRepo.create({
        visitorName: body.visitorName,
        company: body.company,
        hostUserId: actor.id,
        branchCode: body.branchCode,
        purpose: body.purpose,
        badgeCode: `VST-${403 + existing.length}`,
        status: "EXPECTED",
        visitDate: body.visitDate,
        createdAt: now,
      });
      return NextResponse.json(created, { status: 201 });
    }

    if (!canManageAdminOps(actor)) {
      return apiError("Forbidden: only Admin Ops Senior+, CAO, CEO, or Admin can approve travel", 403);
    }
    const updated = await travelRequestsRepo.update(body.id, {
      status: body.status,
      approvedById: actor.id,
      updatedAt: now,
    });
    return NextResponse.json(updated);
  } catch (error) {
    return handleApiError(error);
  }
}
