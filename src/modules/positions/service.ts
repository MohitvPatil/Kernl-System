import {
  auditRepo,
  employeePositionsRepo,
  positionsRepo,
  reportingRelationshipsRepo,
  usersRepo,
} from "@/lib/db/repositories";
import { AppError } from "@/src/common/errors/AppError";
import type { AuthContext } from "@/src/middleware/authContext";
import { assertAuthorized } from "@/src/middleware/policyGuard";

export class PositionsService {
  static async listPositions(includeInactive: boolean) {
    const list = await positionsRepo.list();
    return includeInactive ? list : list.filter((p) => p.active);
  }

  static async assignEmployeePosition(
    ctx: AuthContext,
    input: {
      userId: string;
      positionId: string;
      departmentCode?: string;
      branchId?: string | null;
      divisionId?: string | null;
      isPrimary?: boolean;
      changeReason: string;
    }
  ) {
    assertAuthorized(ctx, "positions:assignments:assign", {
      departmentCode: input.departmentCode,
    });

    const [user, position, history] = await Promise.all([
      usersRepo.findById(input.userId),
      positionsRepo.findById(input.positionId),
      employeePositionsRepo.list(),
    ]);

    if (!user) throw new AppError("Employee not found", 404, "NOT_FOUND");
    if (!position || !position.active) {
      throw new AppError("Active position not found", 404, "NOT_FOUND");
    }

    const now = new Date().toISOString();
    const isPrimary = input.isPrimary ?? true;

    if (isPrimary) {
      for (const ep of history) {
        if (ep.userId === user.id && ep.isPrimary && ep.effectiveTo === null) {
          await employeePositionsRepo.update(ep.id, { effectiveTo: now });
        }
      }
      await usersRepo.update(user.id, {
        position: position.title,
        positionId: position.id,
        ...(input.departmentCode ? { departmentCode: input.departmentCode.toUpperCase() } : {}),
        ...(input.branchId !== undefined ? { branchId: input.branchId } : {}),
      });
    }

    const created = await employeePositionsRepo.create({
      userId: user.id,
      positionId: position.id,
      positionTitle: position.title,
      departmentCode: (input.departmentCode || position.departmentCode).toUpperCase(),
      branchId: input.branchId ?? user.branchId ?? null,
      divisionId: input.divisionId ?? null,
      teamId: null,
      isPrimary,
      effectiveFrom: now,
      effectiveTo: null,
      assignedById: ctx.user.id,
      changeReason: input.changeReason,
    });

    await auditRepo.log({
      action: "EMPLOYEE_POSITION_ASSIGNED",
      entity: "EMPLOYEE_POSITION",
      entityId: created.id,
      departmentCode: created.departmentCode,
      metadata: {
        userId: user.id,
        positionCode: position.code,
        positionTitle: position.title,
      },
      userId: ctx.user.id,
      actorName: ctx.user.name,
      actorRole: ctx.user.systemRole,
    });

    return created;
  }

  /**
   * Enforces acyclic reporting hierarchies across all active PRIMARY relations.
   */
  static async setReportingManager(
    ctx: AuthContext,
    input: {
      employeeId: string;
      managerId: string;
      relationshipType?: "PRIMARY" | "DOTTED_LINE";
    }
  ) {
    if (input.employeeId === input.managerId) {
      throw new AppError("An employee cannot report to themselves", 400, "CIRCULAR_HIERARCHY");
    }

    const [emp, mgr, allRelations] = await Promise.all([
      usersRepo.findById(input.employeeId),
      usersRepo.findById(input.managerId),
      reportingRelationshipsRepo.list(),
    ]);

    if (!emp || !mgr) throw new AppError("Employee or manager not found", 404, "NOT_FOUND");
    assertAuthorized(ctx, "org:hierarchy:manage", { departmentCode: emp.departmentCode });

    const relType = input.relationshipType ?? "PRIMARY";
    if (relType === "PRIMARY") {
      // Walk upwards from managerId to verify employeeId is NOT an ancestor of managerId
      const managerByEmp = new Map<string, string>();
      for (const rel of allRelations) {
        if (rel.relationshipType === "PRIMARY" && rel.effectiveTo === null) {
          managerByEmp.set(rel.employeeId, rel.managerId);
        }
      }
      let cursor: string | undefined = input.managerId;
      const visited = new Set<string>();
      while (cursor) {
        if (cursor === input.employeeId) {
          throw new AppError(
            "Circular reporting relationship detected: target manager already reports up through this employee",
            400,
            "CIRCULAR_HIERARCHY"
          );
        }
        if (visited.has(cursor)) break;
        visited.add(cursor);
        cursor = managerByEmp.get(cursor);
      }

      const now = new Date().toISOString();
      for (const rel of allRelations) {
        if (rel.employeeId === emp.id && rel.relationshipType === "PRIMARY" && rel.effectiveTo === null) {
          await reportingRelationshipsRepo.update(rel.id, { effectiveTo: now });
        }
      }
      await usersRepo.update(emp.id, { reportsToId: mgr.id });
    }

    const now = new Date().toISOString();
    const created = await reportingRelationshipsRepo.create({
      employeeId: emp.id,
      managerId: mgr.id,
      relationshipType: relType,
      effectiveFrom: now,
      effectiveTo: null,
      createdById: ctx.user.id,
    });

    await auditRepo.log({
      action: "REPORTING_MANAGER_UPDATED",
      entity: "REPORTING_RELATIONSHIP",
      entityId: created.id,
      departmentCode: emp.departmentCode,
      metadata: { employeeId: emp.id, managerId: mgr.id, type: relType },
      userId: ctx.user.id,
      actorName: ctx.user.name,
      actorRole: ctx.user.systemRole,
    });

    return created;
  }

  static async getPositionHistory(userId: string) {
    const [positions, reporting] = await Promise.all([
      employeePositionsRepo.list(),
      reportingRelationshipsRepo.list(),
    ]);
    return {
      positionHistory: positions.filter((p) => p.userId === userId),
      reportingHistory: reporting.filter((r) => r.employeeId === userId),
    };
  }
}
