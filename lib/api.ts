import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { getSessionUser, type SessionUser } from "@/lib/auth";
import type { Permission } from "@/lib/org-types";
import { hasPermission } from "@/lib/rbac";

export function apiError(message: string, status = 400) {
  return NextResponse.json({ message }, { status });
}

export function handleApiError(error: unknown) {
  if (error instanceof ZodError) {
    return NextResponse.json(
      { message: "Validation failed", issues: error.issues },
      { status: 422 }
    );
  }

  if (error instanceof Error && error.message.includes("already exists")) {
    return NextResponse.json({ message: error.message }, { status: 409 });
  }

  console.error(error);
  return NextResponse.json({ message: "Internal server error" }, { status: 500 });
}

export async function requireUser(): Promise<SessionUser | NextResponse> {
  const user = await getSessionUser();
  return user ?? apiError("Authentication required", 401);
}

export async function requirePermission(
  permission: Permission
): Promise<SessionUser | NextResponse> {
  const user = await requireUser();
  if (isApiResponse(user)) return user;
  if (!hasPermission(user, permission)) {
    return apiError(`Forbidden: missing permission '${permission}'`, 403);
  }
  return user;
}

export function isApiResponse(value: unknown): value is NextResponse {
  return value instanceof NextResponse;
}
