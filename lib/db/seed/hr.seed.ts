import type {
  EmployeeTeamHistoryRow,
  LeaveRequestRecord,
  ProjectMemberRecord,
  ProjectRecord,
  StaffingRequestRecord,
  UserRow,
} from "@/lib/org-types";
import { NOW_ISO, addSeedDays } from "./shared";

export function buildHrSeedData(
  users: UserRow[],
  projects: ProjectRecord[],
  projectMembers: ProjectMemberRecord[]
): {
  users: UserRow[];
  teamHistoryRows: EmployeeTeamHistoryRow[];
  staffingRequests: StaffingRequestRecord[];
  hrLeaves: LeaveRequestRecord[];
} {
  const projectMap = new Map(projects.map((p) => [p.id, p]));
  const teamHistoryRows: EmployeeTeamHistoryRow[] = [];

  const updatedUsers: UserRow[] = users.map((u) => {
    const activeMembership = projectMembers.find((m) => m.userId === u.id);
    const activeProj = activeMembership ? projectMap.get(activeMembership.projectId) : null;

    if (activeMembership && activeProj) {
      teamHistoryRows.push({
        id: `th-active-${u.id}`,
        userId: u.id,
        projectId: activeProj.id,
        projectTitle: activeProj.title,
        position: activeMembership.position || u.position,
        joinedAt: NOW_ISO,
        leftAt: null,
        removedBy: null,
      });
    }

    if (u.id === "usr-it-mid-014") {
      teamHistoryRows.push({
        id: "th-past-usr-it-mid-014",
        userId: u.id,
        projectId: "project-7",
        projectTitle: "SOC2 Type II & ISO 27001 Certification",
        position: "QA Security Analyst",
        joinedAt: addSeedDays(-45),
        leftAt: addSeedDays(-6),
        removedBy: "usr-cto-003",
      });
    }

    return {
      ...u,
      teamStatus: activeMembership ? "ASSIGNED" : null,
      currentProjectId: activeMembership ? activeMembership.projectId : null,
      currentTeamPosition: activeMembership ? activeMembership.position : null,
    };
  });

  const staffingRequests: StaffingRequestRecord[] = [
    {
      id: "req-1",
      type: "NEW_HIRE",
      status: "PENDING",
      requestedById: "usr-it-mgr-009",
      targetProjectId: "project-1",
      departmentCode: "IT",
      targetUserId: null,
      requestedRole: "SENIOR",
      requestedPosition: "Senior Oracle Cloud Engineer",
      skills: "Oracle 23ai, Kubernetes, Node.js, TypeScript",
      notes: "Needed to accelerate zero-downtime cutover for B2B tenant database shards.",
      reviewedById: null,
      reviewNotes: null,
      fulfilledUserId: null,
      createdAt: NOW_ISO,
      updatedAt: NOW_ISO,
    },
    {
      id: "req-2",
      type: "TRANSFER",
      status: "PENDING",
      requestedById: "usr-it-mgr-010",
      targetProjectId: "project-2",
      departmentCode: "IT",
      targetUserId: "usr-it-mid-013",
      requestedRole: "MID",
      requestedPosition: "B2C Checkout API Engineer",
      skills: "Next.js, REST APIs, UPI Webhooks",
      notes: "Requesting transfer from project-1 once tenant middleware PR merges.",
      reviewedById: null,
      reviewNotes: null,
      fulfilledUserId: null,
      createdAt: NOW_ISO,
      updatedAt: NOW_ISO,
    },
  ];

  const hrLeaves: LeaveRequestRecord[] = [
    {
      id: "lve-1",
      employeeId: "EMP-013",
      userId: "usr-it-mid-013",
      departmentCode: "IT",
      leaveType: "ANNUAL",
      startDate: addSeedDays(5).slice(0, 10),
      endDate: addSeedDays(7).slice(0, 10),
      days: 3,
      reason: "Family travel; sprint tasks handed over to Siddharth.",
      status: "PENDING",
      reviewedById: null,
      reviewNotes: null,
      createdAt: NOW_ISO,
      updatedAt: NOW_ISO,
    },
    {
      id: "lve-2",
      employeeId: "EMP-033",
      userId: "usr-fin-jr-033",
      departmentCode: "FINANCE",
      leaveType: "WFH",
      startDate: addSeedDays(1).slice(0, 10),
      endDate: addSeedDays(2).slice(0, 10),
      days: 2,
      reason: "Remote work while coordinating GST reconciliation.",
      status: "APPROVED",
      reviewedById: "usr-fin-mgr-030",
      reviewNotes: "Approved — month-end close deliverables on track.",
      createdAt: addSeedDays(-2),
      updatedAt: addSeedDays(-1),
    },
  ];

  return { users: updatedUsers, teamHistoryRows, staffingRequests, hrLeaves };
}
