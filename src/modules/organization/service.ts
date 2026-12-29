import {
  auditRepo,
  branchesRepo,
  departmentsRepo,
  divisionsRepo,
  employeePositionsRepo,
  positionsRepo,
  reportingRelationshipsRepo,
  teamsRepo,
  usersRepo,
} from "@/lib/db/repositories";
import { AppError } from "@/src/common/errors/AppError";
import type { AuthContext } from "@/src/middleware/authContext";
import { assertAuthorized } from "@/src/middleware/policyGuard";
import { syncUserRoleToPosition } from "@/src/modules/positions/service";

export class OrganizationService {
  static async getHierarchyTree() {
    const [branches, departments, divisions, teams, users, positions, empPositions] =
      await Promise.all([
        branchesRepo.list(),
        departmentsRepo.list(),
        divisionsRepo.list(),
        teamsRepo.list(),
        usersRepo.listActive(),
        positionsRepo.list(),
        employeePositionsRepo.list(),
      ]);

    const activePosByUser = new Map(
      empPositions
        .filter((ep) => ep.effectiveTo === null && ep.isPrimary)
        .map((ep) => [ep.userId, ep])
    );

    return {
      company: "Kernl IT Solutions Pvt. Ltd.",
      branches: branches.filter((b) => b.active),
      departments: departments.map((dept) => {
        const deptDivs = divisions.filter((d) => d.departmentCode === dept.code && d.active);
        const deptTeams = teams.filter((t) => t.departmentCode === dept.code);
        const deptStaff = users.filter((u) => u.departmentCode === dept.code);
        return {
          ...dept,
          head: users.find((u) => u.id === dept.headUserId) ?? null,
          divisions: deptDivs.map((div) => ({
            ...div,
            teams: deptTeams.filter((t) =>
              t.focusAreas.some((fa) => div.name.toLowerCase().includes(fa.toLowerCase()))
            ),
          })),
          teams: deptTeams,
          employeeCount: deptStaff.length,
          employees: deptStaff.map((u) => ({
            id: u.id,
            employeeId: u.employeeId,
            name: u.name,
            email: u.email,
            position: u.position,
            systemRole: u.systemRole,
            reportsToId: u.reportsToId,
            activePositionRecord: activePosByUser.get(u.id) ?? null,
          })),
        };
      }),
      totalPositions: positions.filter((p) => p.active).length,
    };
  }

  static async createDivision(
    ctx: AuthContext,
    input: { code: string; name: string; departmentCode: string; leadUserId?: string | null; description?: string }
  ) {
    assertAuthorized(ctx, "org:divisions:configure", { departmentCode: input.departmentCode });
    const dept = await departmentsRepo.findByCode(input.departmentCode.toUpperCase());
    if (!dept) throw new AppError("Department not found", 404, "NOT_FOUND");

    const existing = await divisionsRepo.list();
    if (existing.some((d) => d.code.toUpperCase() === input.code.toUpperCase())) {
      throw new AppError("Division code already exists", 409, "CONFLICT");
    }

    const now = new Date().toISOString();
    const created = await divisionsRepo.create({
      code: input.code.toUpperCase(),
      name: input.name,
      departmentCode: dept.code,
      leadUserId: input.leadUserId ?? null,
      description: input.description ?? "",
      active: true,
      createdAt: now,
      updatedAt: now,
    });

    await auditRepo.log({
      action: "DIVISION_CREATED",
      entity: "DIVISION",
      entityId: created.id,
      departmentCode: created.departmentCode,
      metadata: { code: created.code, name: created.name },
      userId: ctx.user.id,
      actorName: ctx.user.name,
      actorRole: ctx.user.systemRole,
    });

    return created;
  }

  static async transferEmployee(
    ctx: AuthContext,
    input: {
      userId: string;
      targetDepartmentCode: string;
      targetPositionId?: string;
      targetPositionTitle?: string;
      targetBranchId?: string | null;
      reason: string;
    }
  ) {
    assertAuthorized(ctx, "org:transfers:manage", { departmentCode: input.targetDepartmentCode });

    const [targetUser, targetDept, positions, empPositions] = await Promise.all([
      usersRepo.findById(input.userId),
      departmentsRepo.findByCode(input.targetDepartmentCode.toUpperCase()),
      positionsRepo.list(),
      employeePositionsRepo.list(),
    ]);

    if (!targetUser) throw new AppError("Employee not found", 404, "NOT_FOUND");
    if (!targetDept) throw new AppError("Target department not found", 404, "NOT_FOUND");

    const posObj = input.targetPositionId
      ? positions.find((p) => p.id === input.targetPositionId)
      : input.targetPositionTitle
        ? positions.find((p) => p.title.toLowerCase() === input.targetPositionTitle?.trim().toLowerCase() && p.active)
        : positions.find((p) => p.departmentCode === targetDept.code && p.active);

    const newTitle = input.targetPositionTitle || posObj?.title || targetUser.position;
    const now = new Date().toISOString();

    for (const ep of empPositions) {
      if (ep.userId === targetUser.id && ep.effectiveTo === null) {
        await employeePositionsRepo.update(ep.id, { effectiveTo: now });
      }
    }

    // Automatically synchronize user's role to the assigned org position when matched
    if (posObj) {
      await syncUserRoleToPosition(ctx.user, targetUser.id, posObj, {
        departmentCode: targetDept.code,
        branchId: input.targetBranchId ?? targetUser.branchId ?? null,
      });
    }

    const posHistory = await employeePositionsRepo.create({
      userId: targetUser.id,
      positionId: posObj?.id ?? "pos-custom",
      positionTitle: newTitle,
      departmentCode: targetDept.code,
      branchId: input.targetBranchId ?? targetUser.branchId ?? null,
      divisionId: null,
      teamId: null,
      isPrimary: true,
      effectiveFrom: now,
      effectiveTo: null,
      assignedById: ctx.user.id,
      changeReason: input.reason,
    });

    const updatedUser = await usersRepo.update(targetUser.id, {
      departmentCode: targetDept.code,
      position: newTitle,
      positionId: posObj?.id ?? targetUser.positionId ?? null,
      branchId: input.targetBranchId ?? targetUser.branchId ?? null,
    });

    await auditRepo.log({
      action: "EMPLOYEE_TRANSFERRED",
      entity: "USER",
      entityId: targetUser.id,
      departmentCode: targetDept.code,
      metadata: {
        fromDept: targetUser.departmentCode,
        toDept: targetDept.code,
        newPosition: newTitle,
        reason: input.reason,
      },
      userId: ctx.user.id,
      actorName: ctx.user.name,
      actorRole: ctx.user.systemRole,
    });

    return { user: updatedUser, positionRecord: posHistory, reportingCount: (await reportingRelationshipsRepo.list()).filter((r) => r.employeeId === targetUser.id).length };
  }
}
