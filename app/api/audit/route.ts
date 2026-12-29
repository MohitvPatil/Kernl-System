import { NextResponse } from "next/server";
import { isApiResponse, requirePermission } from "@/lib/api";
import { auditRepo } from "@/lib/db/repositories";
import { controlsDepartment, getRoleRank, isAuditor, isGlobalController } from "@/lib/rbac";

export async function GET(req: Request) {
  const actor = await requirePermission("audit:view");
  if (isApiResponse(actor)) return actor;

  const { searchParams } = new URL(req.url);
  const deptFilter = searchParams.get("department")?.trim().toUpperCase();

  const logs = await auditRepo.list(250);

  const visible = logs.filter((entry) => {
    if (deptFilter && entry.departmentCode !== deptFilter) return false;
    if (isGlobalController(actor) || isAuditor(actor)) return true;
    if (
      actor.departmentCode === "LAW" &&
      getRoleRank(actor.systemRole) >= getRoleRank("SENIOR")
    ) {
      return true;
    }
    if (!entry.departmentCode) return false;
    return controlsDepartment(actor, entry.departmentCode) || entry.departmentCode === actor.departmentCode;
  });

  return NextResponse.json(visible);
}
