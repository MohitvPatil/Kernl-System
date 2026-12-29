import crypto from "crypto";
import jwt from "jsonwebtoken";
import { cookies } from "next/headers";
import type { PublicUser, SystemRole, UserRecord } from "@/lib/org-types";
import { getEffectivePermissions, canManage } from "@/lib/rbac";
import { refreshTokensRepo, usersRepo } from "@/lib/db/repositories";

export type SessionUser = PublicUser;

type AccessTokenPayload = {
  userId: string;
  role: SystemRole;
};

const ACCESS_COOKIE = "taskflow_access";
const REFRESH_COOKIE = "taskflow_refresh";
const LEGACY_COOKIE = "token";

const accessSecret = () => process.env.JWT_SECRET ?? "development-jwt-secret-change-me";
const refreshSecret = () => process.env.JWT_REFRESH_SECRET ?? `${accessSecret()}-refresh`;

export const authCookies = {
  access: ACCESS_COOKIE,
  refresh: REFRESH_COOKIE,
  legacy: LEGACY_COOKIE,
};

export function toPublicUser(user: UserRecord): PublicUser {
  return {
    id: user.id,
    employeeId: user.employeeId,
    name: user.name,
    email: user.email,
    imageUrl: user.imageUrl,
    systemRole: user.systemRole,
    role: user.systemRole,
    departmentCode: user.departmentCode,
    managedDepartments: user.managedDepartments,
    position: user.position,
    availability: user.availability,
    status: user.status,
    permissions: getEffectivePermissions(user),
  };
}

export function generateToken(userId: string, role: SystemRole | string) {
  return jwt.sign({ userId, role }, accessSecret(), { expiresIn: "7d" });
}

export function generateRefreshToken(userId: string) {
  return jwt.sign({ userId, nonce: crypto.randomUUID() }, refreshSecret(), { expiresIn: "30d" });
}

export function hashToken(token: string) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export function verifyToken(token: string) {
  return jwt.verify(token, accessSecret()) as AccessTokenPayload;
}

export function verifyRefreshToken(token: string) {
  return jwt.verify(token, refreshSecret()) as { userId: string; nonce: string };
}

export async function createRefreshSession(userId: string) {
  const token = generateRefreshToken(userId);
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
  await refreshTokensRepo.create(hashToken(token), userId, expiresAt);
  return token;
}

export function isSecureCookieRequest(req: Request): boolean {
  const forwarded = req.headers.get("x-forwarded-proto");
  if (forwarded) return forwarded.split(",")[0].trim().toLowerCase() === "https";
  try {
    return new URL(req.url).protocol === "https:";
  } catch {
    return false;
  }
}

export type SessionCheckResult =
  | { status: "OK"; user: SessionUser }
  | { status: "SUSPENDED"; userId: string }
  | { status: "UNAUTHENTICATED" };

export async function getSessionCheck(): Promise<SessionCheckResult> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ACCESS_COOKIE)?.value ?? cookieStore.get(LEGACY_COOKIE)?.value;
  if (!token) return { status: "UNAUTHENTICATED" };

  try {
    const payload = verifyToken(token);
    const user = await usersRepo.findById(payload.userId);
    if (!user || user.deletedAt) return { status: "UNAUTHENTICATED" };
    if (user.status === "SUSPENDED") return { status: "SUSPENDED", userId: user.id };
    if (user.status !== "ACTIVE") return { status: "UNAUTHENTICATED" };
    return { status: "OK", user: toPublicUser(user) };
  } catch {
    return { status: "UNAUTHENTICATED" };
  }
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const res = await getSessionCheck();
  return res.status === "OK" ? res.user : null;
}

export { canManage };
