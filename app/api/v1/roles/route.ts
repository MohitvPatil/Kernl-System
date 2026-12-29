import { NextResponse } from "next/server";
import { z } from "zod";
import { toErrorResponse } from "@/src/common/errors/AppError";
import { requireAuthContext } from "@/src/middleware/authContext";
import { RolesAndPermissionsService } from "@/src/modules/roles/service";
import { SYSTEM_ROLE_VALUES } from "@/lib/validations";

const roleActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("CREATE_ROLE"),
    code: z.string().min(3).max(50),
    name: z.string().min(3).max(120),
    description: z.string().max(500).default(""),
    rank: z.number().int().min(1).max(99),
    scope: z.enum(["GLOBAL", "DEPARTMENT", "DIVISION", "TEAM", "INDIVIDUAL"]),
    mappedSystemRole: z.enum(SYSTEM_ROLE_VALUES).optional(),
    permissionKeys: z.array(z.string()).default([]),
  }),
  z.object({
    action: z.literal("ASSIGN_ROLE"),
    userId: z.string().min(1),
    roleId: z.string().min(1),
    scopeDepartmentCode: z.string().nullable().optional(),
    scopeBranchId: z.string().nullable().optional(),
    isTemporary: z.boolean().optional(),
    delegatedById: z.string().nullable().optional(),
    expiresAt: z.string().nullable().optional(),
    notes: z.string().max(500).optional(),
  }),
  z.object({
    action: z.literal("REVOKE_ROLE"),
    assignmentId: z.string().min(1),
    reason: z.string().max(400).optional(),
  }),
  z.object({
    action: z.literal("OVERRIDE_PERMISSION"),
    userId: z.string().min(1),
    permissionKey: z.string().min(3),
    effect: z.enum(["ALLOW", "DENY"]),
    expiresAt: z.string().nullable().optional(),
    reason: z.string().min(3).max(400),
  }),
]);

export async function GET(req: Request) {
  try {
    await requireAuthContext();
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get("userId");
    if (userId) {
      const details = await RolesAndPermissionsService.listUserAccessDetails(userId);
      return NextResponse.json(details);
    }
    const catalog = await RolesAndPermissionsService.listCatalog();
    return NextResponse.json(catalog);
  } catch (err) {
    return toErrorResponse(err);
  }
}

export async function POST(req: Request) {
  try {
    const ctx = await requireAuthContext();
    const body = roleActionSchema.parse(await req.json());
    if (body.action === "CREATE_ROLE") {
      const role = await RolesAndPermissionsService.createCustomRole(ctx, body);
      return NextResponse.json(role, { status: 201 });
    }
    if (body.action === "ASSIGN_ROLE") {
      const grant = await RolesAndPermissionsService.assignRoleToUser(ctx, body);
      return NextResponse.json(grant, { status: 201 });
    }
    if (body.action === "REVOKE_ROLE") {
      const revoked = await RolesAndPermissionsService.revokeUserRole(
        ctx,
        body.assignmentId,
        body.reason
      );
      return NextResponse.json(revoked);
    }
    const override = await RolesAndPermissionsService.grantUserPermissionOverride(ctx, body);
    return NextResponse.json(override, { status: 201 });
  } catch (err) {
    return toErrorResponse(err);
  }
}
