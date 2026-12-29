import {
  approvalRequestsRepo,
  auditRepo,
  complianceRepo,
  legalContractsRepo,
  notificationsRepo,
  roleAssignmentsRepo,
  rolesEntityRepo,
  userRolesRepo,
  usersRepo,
} from "@/lib/db/repositories";
import type { SystemRole } from "@/lib/org-types";

export interface HousekeepingSweepResult {
  executedAt: string;
  approvalRemindersSent: number;
  approvalsEscalated: number;
  contractsFlaggedExpiring: number;
  complianceDeadlinesFlagged: number;
  temporaryRolesExpired: number;
}

export async function runEnterpriseHousekeepingSweep(actor?: {
  id: string;
  name: string;
  systemRole: SystemRole;
}): Promise<HousekeepingSweepResult> {
  const now = new Date();
  const nowIso = now.toISOString();
  const todayPrefix = nowIso.slice(0, 10);

  const [approvals, contracts, compliance, userRoles, roles, users, existingNotifs] =
    await Promise.all([
      approvalRequestsRepo.list(),
      legalContractsRepo.list(),
      complianceRepo.list(),
      userRolesRepo.list(),
      rolesEntityRepo.list(),
      usersRepo.listActive(),
      notificationsRepo.list(),
    ]);

  const roleMap = new Map(roles.map((r) => [r.id, r]));
  const hasTodayNotif = (userId: string, titleContains: string) =>
    existingNotifs.some(
      (n) =>
        n.userId === userId &&
        n.createdAt.startsWith(todayPrefix) &&
        n.title.includes(titleContains)
    );

  const cloOrLawLead =
    users.find((u) => u.departmentCode === "LAW" && u.systemRole === "CXO") ??
    users.find((u) => u.systemRole === "ADMIN");
  const ceoUser = users.find((u) => u.systemRole === "CEO");

  let approvalRemindersSent = 0;
  let approvalsEscalated = 0;
  let contractsFlaggedExpiring = 0;
  let complianceDeadlinesFlagged = 0;
  let temporaryRolesExpired = 0;

  // 1. Approval SLA Reminders (>48h) & Automatic Escalation (>72h)
  for (const req of approvals) {
    if (!["SUBMITTED", "UNDER_REVIEW"].includes(req.status)) continue;
    const ageHours = (now.getTime() - new Date(req.updatedAt).getTime()) / 3_600_000;
    if (ageHours >= 72) {
      await approvalRequestsRepo.update(req.id, {
        status: "ESCALATED",
        updatedAt: nowIso,
        history: [
          ...req.history,
          {
            id: `ah-esc-${Date.now()}-${req.id}`,
            stepOrder: req.currentStepOrder,
            stepName: "Automated SLA Escalation",
            actorId: actor?.id ?? "SYSTEM",
            actorName: actor?.name ?? "Kernl Scheduler",
            actorRole: actor?.systemRole ?? "ADMIN",
            decision: "ESCALATED",
            comments: "Auto-escalated after exceeding 72h pending SLA.",
            decidedAt: nowIso,
          },
        ],
      });
      approvalsEscalated += 1;
      if (ceoUser && !hasTodayNotif(ceoUser.id, req.requestNumber)) {
        await notificationsRepo.create({
          userId: ceoUser.id,
          category: "APPROVAL",
          title: `SLA Escalated: ${req.requestNumber}`,
          message: `"${req.title}" exceeded 72h pending SLA and was auto-escalated.`,
          linkUrl: "/approvals",
          read: false,
          createdAt: nowIso,
        });
      }
    } else if (ageHours >= 48) {
      const deptHeads = users.filter(
        (u) =>
          u.departmentCode === req.departmentCode &&
          ["CXO", "DIRECTOR", "SENIOR_MANAGER", "MANAGER"].includes(u.systemRole)
      );
      for (const lead of deptHeads.slice(0, 2)) {
        if (!hasTodayNotif(lead.id, req.requestNumber)) {
          await notificationsRepo.create({
            userId: lead.id,
            category: "APPROVAL",
            title: `Reminder: ${req.requestNumber} pending >48h`,
            message: `"${req.title}" awaits review in step ${req.currentStepOrder}.`,
            linkUrl: "/approvals",
            read: false,
            createdAt: nowIso,
          });
          approvalRemindersSent += 1;
        }
      }
    }
  }

  // 2. Legal Contract Expiry Tracking (within 30 days)
  for (const c of contracts) {
    if (c.status === "EXPIRED") continue;
    const daysLeft = (new Date(c.expiryDate).getTime() - now.getTime()) / 86_400_000;
    if (daysLeft <= 0) {
      await legalContractsRepo.update(c.id, { status: "EXPIRED", updatedAt: nowIso });
      contractsFlaggedExpiring += 1;
    } else if (daysLeft <= 30 && c.status !== "EXPIRING_SOON") {
      await legalContractsRepo.update(c.id, { status: "EXPIRING_SOON", updatedAt: nowIso });
      contractsFlaggedExpiring += 1;
    }
    const targetLeadId = c.assignedCounselId || cloOrLawLead?.id;
    if (daysLeft <= 30 && targetLeadId && !hasTodayNotif(targetLeadId, c.contractNumber)) {
      await notificationsRepo.create({
        userId: targetLeadId,
        category: "SYSTEM",
        title: `Contract Expiry Alert: ${c.contractNumber}`,
        message: `${c.title} (${c.counterparty}) expires on ${c.expiryDate}.`,
        linkUrl: "/law",
        read: false,
        createdAt: nowIso,
      });
    }
  }

  // 3. Compliance Deadline Alerts (within 14 days / overdue)
  for (const item of compliance) {
    if (item.status === "COMPLIANT") continue;
    const daysLeft = (new Date(item.dueDate).getTime() - now.getTime()) / 86_400_000;
    if (daysLeft <= 14) {
      complianceDeadlinesFlagged += 1;
      const notifyTarget = item.ownerId || cloOrLawLead?.id;
      if (notifyTarget && !hasTodayNotif(notifyTarget, item.framework)) {
        await notificationsRepo.create({
          userId: notifyTarget,
          category: "SECURITY",
          title: `Compliance Deadline (${item.framework})`,
          message: `"${item.title}" is due ${item.dueDate} (${item.status}).`,
          linkUrl: "/law",
          read: false,
          createdAt: nowIso,
        });
      }
    }
  }

  // 4. Temporary Role Expiration Sweep
  for (const ur of userRoles) {
    if (ur.active && ur.expiresAt && ur.expiresAt <= nowIso) {
      await userRolesRepo.update(ur.id, { active: false, revokedAt: nowIso });
      const role = roleMap.get(ur.roleId);
      await roleAssignmentsRepo.create({
        userId: ur.userId,
        roleId: ur.roleId,
        roleCode: role?.code ?? ur.roleId,
        eventType: "EXPIRED",
        actorId: actor?.id ?? "SYSTEM",
        notes: `Temporary role expired automatically at ${ur.expiresAt}`,
        createdAt: nowIso,
      });
      await notificationsRepo.create({
        userId: ur.userId,
        category: "SYSTEM",
        title: `Temporary Role Expired: ${role?.name ?? ur.roleId}`,
        message: `Your temporary role grant expired on ${ur.expiresAt.slice(0, 10)}.`,
        linkUrl: "/portal",
        read: false,
        createdAt: nowIso,
      });
      temporaryRolesExpired += 1;
    }
  }

  const result: HousekeepingSweepResult = {
    executedAt: nowIso,
    approvalRemindersSent,
    approvalsEscalated,
    contractsFlaggedExpiring,
    complianceDeadlinesFlagged,
    temporaryRolesExpired,
  };

  await auditRepo.log({
    action: "HOUSEKEEPING_SWEEP_EXECUTED",
    entity: "SYSTEM_JOB",
    entityId: `sweep-${todayPrefix}`,
    departmentCode: actor?.systemRole === "CXO" ? "IT" : null,
    metadata: { ...result },
    userId: actor?.id ?? null,
    actorName: actor?.name ?? "Kernl Scheduler",
    actorRole: actor?.systemRole ?? "ADMIN",
  });

  return result;
}
