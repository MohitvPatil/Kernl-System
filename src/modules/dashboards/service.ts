import {
  auditRepo,
  branchesRepo,
  dashboardLayoutsRepo,
  departmentsRepo,
  divisionsRepo,
  notificationsRepo,
  positionsRepo,
  userDashboardPrefsRepo,
} from "@/lib/db/repositories";
import type {
  DashboardLayoutRecord,
  DashboardWidgetDefinition,
  UserDashboardPreferenceRecord,
} from "@/lib/org-types";
import type { AuthContext } from "@/src/middleware/authContext";
import { hasGranularPermission } from "@/src/middleware/policyGuard";

export const WIDGET_REGISTRY: DashboardWidgetDefinition[] = [
  {
    widgetId: "stat-summary",
    type: "STAT_CARD_GROUP",
    title: "Key Performance Indicators",
    moduleKey: "core",
    requiredPermissions: ["portal:view"],
    defaultOrder: 1,
    gridSpan: 3,
  },
  {
    widgetId: "dept-performance",
    type: "DEPT_PERFORMANCE",
    title: "Department Performance Scorecard",
    moduleKey: "organization",
    requiredPermissions: ["org:divisions:view"],
    defaultOrder: 2,
    gridSpan: 3,
  },
  {
    widgetId: "pending-approvals",
    type: "PENDING_APPROVALS",
    title: "Pending Approval Queue",
    moduleKey: "approvals",
    requiredPermissions: ["approvals:view"],
    defaultOrder: 3,
    gridSpan: 2,
  },
  {
    widgetId: "finance-chart",
    type: "CHART",
    title: "Financial Revenue & Budgets",
    moduleKey: "finance",
    requiredPermissions: ["finance:ledger:view"],
    defaultOrder: 4,
    gridSpan: 2,
  },
  {
    widgetId: "task-verification",
    type: "DATA_TABLE",
    title: "Work Assignment & Verification",
    moduleKey: "tasks",
    requiredPermissions: ["tasks:view"],
    defaultOrder: 5,
    gridSpan: 2,
  },
  {
    widgetId: "reports-summary",
    type: "REPORTS_SUMMARY",
    title: "Enterprise Analytics Snapshot",
    moduleKey: "reports",
    requiredPermissions: ["reports:view"],
    defaultOrder: 6,
    gridSpan: 1,
  },
  {
    widgetId: "audit-timeline",
    type: "ACTIVITY_TIMELINE",
    title: "Governance & Security Activity Timeline",
    moduleKey: "audit",
    requiredPermissions: ["audit:logs:view"],
    defaultOrder: 7,
    gridSpan: 2,
  },
  {
    widgetId: "notifications-feed",
    type: "NOTIFICATIONS",
    title: "My Notifications",
    moduleKey: "notifications",
    requiredPermissions: ["portal:view"],
    defaultOrder: 8,
    gridSpan: 1,
  },
  {
    widgetId: "quick-actions",
    type: "QUICK_ACTIONS",
    title: "Quick Actions & Self-Service",
    moduleKey: "portal",
    requiredPermissions: ["portal:view"],
    defaultOrder: 9,
    gridSpan: 1,
  },
  {
    widgetId: "calendar-schedule",
    type: "CALENDAR",
    title: "Upcoming Deadlines & Holidays",
    moduleKey: "calendar",
    requiredPermissions: ["portal:view"],
    defaultOrder: 10,
    gridSpan: 1,
  },
];

export class DashboardEngineService {
  static async getRuntimeConfig(ctx: AuthContext) {
    const [layouts, prefsList, depts, branches, divisions, positions, notifs] =
      await Promise.all([
        dashboardLayoutsRepo.list(),
        userDashboardPrefsRepo.list(),
        departmentsRepo.list(),
        branchesRepo.list(),
        divisionsRepo.list(),
        positionsRepo.list(),
        notificationsRepo.listForUser(ctx.user.id),
      ]);

    // Filter registry strictly via PolicyGuard
    const authorizedWidgets = WIDGET_REGISTRY.filter((w) =>
      w.requiredPermissions.every((perm) => hasGranularPermission(ctx, perm))
    );
    const authorizedIds = new Set(authorizedWidgets.map((w) => w.widgetId));

    const primaryRoleCode = ctx.activeRoles[0]?.role.code ?? ctx.user.systemRole;
    const defaultLayout: DashboardLayoutRecord | undefined =
      layouts.find((l) => l.layoutKey === primaryRoleCode) ??
      layouts.find((l) => l.layoutKey === "DEFAULT");

    const userPref = prefsList.find((p) => p.userId === ctx.user.id) ?? null;

    // Resolve ordered active widgets safely (never allow unauthorized widget injection)
    const rawOrder =
      userPref?.widgetOrder?.length
        ? userPref.widgetOrder
        : defaultLayout?.widgetIds ?? authorizedWidgets.map((w) => w.widgetId);

    const hiddenSet = new Set(userPref?.hiddenWidgets ?? []);
    const orderedIds = [
      ...rawOrder.filter((id) => authorizedIds.has(id)),
      ...authorizedWidgets
        .map((w) => w.widgetId)
        .filter((id) => !rawOrder.includes(id)),
    ];

    const widgets = orderedIds.map((id) => {
      const def = authorizedWidgets.find((w) => w.widgetId === id)!;
      return {
        ...def,
        visible: !hiddenSet.has(id),
      };
    });

    const orgStructureSummary = {
      branchCount: branches.filter((b) => b.active).length,
      departmentCount: depts.length,
      divisionCount: divisions.filter((d) => d.active).length,
      positionCount: positions.filter((p) => p.active).length,
    };

    return {
      identity: {
        userId: ctx.user.id,
        employeeId: ctx.user.employeeId,
        name: ctx.user.name,
        email: ctx.user.email,
        departmentCode: ctx.user.departmentCode,
        isGlobalAdminOrCeo: ctx.isGlobalAdminOrCeo,
        isAuditor: ctx.isAuditor,
      },
      positions: ctx.activePositions,
      roles: ctx.activeRoles.map((g) => ({
        id: g.role.id,
        code: g.role.code,
        name: g.role.name,
        scope: g.role.scope,
        isTemporary: g.assignment.isTemporary,
        expiresAt: g.assignment.expiresAt,
        delegatedById: g.assignment.delegatedById,
      })),
      permissions: Array.from(ctx.permissionKeys),
      reportingManagers: ctx.reportingRelations,
      preferences: {
        dateRangePreset: userPref?.dateRangePreset ?? "30D",
        customized: Boolean(userPref),
      },
      widgets,
      availableWidgets: authorizedWidgets,
      orgStructureSummary,
      unreadNotifications: notifs.filter((n) => !n.read).length,
    };
  }

  static async saveUserPreferences(
    ctx: AuthContext,
    input: {
      widgetOrder: string[];
      hiddenWidgets: string[];
      dateRangePreset: "7D" | "30D" | "QUARTER" | "FY";
    }
  ) {
    // Strip any widget IDs the user does not have permission for
    const authorizedIds = new Set(
      WIDGET_REGISTRY.filter((w) =>
        w.requiredPermissions.every((p) => hasGranularPermission(ctx, p))
      ).map((w) => w.widgetId)
    );

    const cleanOrder = input.widgetOrder.filter((id) => authorizedIds.has(id));
    const cleanHidden = input.hiddenWidgets.filter((id) => authorizedIds.has(id));
    const existing = (await userDashboardPrefsRepo.list()).find(
      (p) => p.userId === ctx.user.id
    );
    const now = new Date().toISOString();

    let saved: UserDashboardPreferenceRecord | null;
    if (existing) {
      saved = await userDashboardPrefsRepo.update(existing.id, {
        widgetOrder: cleanOrder,
        hiddenWidgets: cleanHidden,
        dateRangePreset: input.dateRangePreset,
        updatedAt: now,
      });
    } else {
      saved = await userDashboardPrefsRepo.create({
        userId: ctx.user.id,
        widgetOrder: cleanOrder,
        hiddenWidgets: cleanHidden,
        dateRangePreset: input.dateRangePreset,
        updatedAt: now,
      });
    }

    await auditRepo.log({
      action: "DASHBOARD_PREFERENCES_SAVED",
      entity: "DASHBOARD_PREFS",
      entityId: saved?.id ?? ctx.user.id,
      departmentCode: ctx.user.departmentCode,
      metadata: { widgetCount: cleanOrder.length, dateRangePreset: input.dateRangePreset },
      userId: ctx.user.id,
      actorName: ctx.user.name,
      actorRole: ctx.user.systemRole,
    });

    return saved;
  }

  static async resetUserPreferences(ctx: AuthContext) {
    const existing = (await userDashboardPrefsRepo.list()).find(
      (p) => p.userId === ctx.user.id
    );
    if (existing) {
      await userDashboardPrefsRepo.remove(existing.id);
    }
    return { restored: true };
  }
}
