import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError, handleApiError, isApiResponse, requireUser } from "@/lib/api";
import { adminAssetsRepo, auditRepo, usersRepo } from "@/lib/db/repositories";
import { canManageAdminOps } from "@/lib/rbac";

const createAssetSchema = z.object({
  assetTag: z.string().min(3).max(64),
  name: z.string().min(2).max(200),
  category: z.enum(["LAPTOP", "MOBILE", "SERVER", "BADGE", "SOFTWARE_SEAT"]),
  serialNumber: z.string().min(2).max(120),
  purchaseCost: z.number().min(0).default(0),
  notes: z.string().max(1000).optional().default(""),
});

const patchAssetSchema = z.object({
  id: z.string().min(1),
  assignedToId: z.string().nullable().optional(),
  status: z.enum(["IN_STOCK", "ASSIGNED", "MAINTENANCE", "RETIRED"]).optional(),
  notes: z.string().max(1000).optional(),
});

export async function GET() {
  const actor = await requireUser();
  if (isApiResponse(actor)) return actor;

  const isAdminOps = canManageAdminOps(actor);
  const [assets, users] = await Promise.all([
    adminAssetsRepo.list(),
    usersRepo.listAll(),
  ]);
  const userMap = new Map(users.map((u) => [u.id, u]));

  const visible = isAdminOps
    ? assets
    : assets.filter((a) => a.assignedToId === actor.id || a.status === "IN_STOCK");

  return NextResponse.json(
    visible.map((a) => {
      const holder = a.assignedToId ? userMap.get(a.assignedToId) : null;
      return {
        ...a,
        assignedTo: holder
          ? { id: holder.id, employeeId: holder.employeeId, name: holder.name, departmentCode: holder.departmentCode }
          : null,
      };
    })
  );
}

export async function POST(req: Request) {
  try {
    const actor = await requireUser();
    if (isApiResponse(actor)) return actor;

    if (!canManageAdminOps(actor)) {
      return apiError("Forbidden: only Admin Ops Senior+, CAO, CEO, or System Admin can register assets", 403);
    }

    const body = createAssetSchema.parse(await req.json());
    const created = await adminAssetsRepo.create({
      assetTag: body.assetTag.toUpperCase(),
      name: body.name,
      category: body.category,
      serialNumber: body.serialNumber,
      assignedToId: null,
      departmentCode: "ADMIN",
      status: "IN_STOCK",
      purchaseCost: body.purchaseCost,
      assignedAt: null,
      notes: body.notes,
    });

    await auditRepo.log({
      action: "ADMIN_ASSET_REGISTERED",
      entity: "ASSET",
      entityId: created.id,
      departmentCode: "ADMIN",
      metadata: { assetTag: created.assetTag, name: created.name },
      userId: actor.id,
      actorName: actor.name,
      actorRole: actor.systemRole,
    });

    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: Request) {
  try {
    const actor = await requireUser();
    if (isApiResponse(actor)) return actor;

    if (!canManageAdminOps(actor)) {
      return apiError("Forbidden: only Admin Ops Senior+, CAO, CEO, or System Admin can assign/reclaim assets", 403);
    }

    const body = patchAssetSchema.parse(await req.json());
    const asset = await adminAssetsRepo.findById(body.id);
    if (!asset) return apiError("Asset not found", 404);

    let nextDept = asset.departmentCode;
    let nextStatus = body.status ?? asset.status;
    let nextAssignedAt = asset.assignedAt;

    if (body.assignedToId !== undefined) {
      if (body.assignedToId === null) {
        nextDept = "ADMIN";
        nextStatus = body.status ?? "IN_STOCK";
        nextAssignedAt = null;
      } else {
        const holder = await usersRepo.findById(body.assignedToId);
        if (!holder) return apiError("Assignee employee not found", 404);
        nextDept = holder.departmentCode;
        nextStatus = "ASSIGNED";
        nextAssignedAt = new Date().toISOString();
      }
    }

    const updated = await adminAssetsRepo.update(body.id, {
      ...(body.assignedToId !== undefined ? { assignedToId: body.assignedToId } : {}),
      departmentCode: nextDept,
      status: nextStatus,
      assignedAt: nextAssignedAt,
      ...(body.notes !== undefined ? { notes: body.notes } : {}),
    });

    await auditRepo.log({
      action: "ADMIN_ASSET_UPDATED",
      entity: "ASSET",
      entityId: body.id,
      departmentCode: nextDept,
      metadata: { assetTag: asset.assetTag, status: nextStatus, assignedToId: body.assignedToId },
      userId: actor.id,
      actorName: actor.name,
      actorRole: actor.systemRole,
    });

    return NextResponse.json(updated);
  } catch (error) {
    return handleApiError(error);
  }
}
