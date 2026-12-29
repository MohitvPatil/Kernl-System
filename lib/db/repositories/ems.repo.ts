import { createId, mutateTable, readTable, type TableName } from "@/lib/db/json-store";
import { seedDataStore } from "@/lib/db/seed";
import type {
  AccessReviewRecord,
  AppraisalRecord,
  ApprovalRequestRecord,
  ApprovalWorkflowRecord,
  AttendanceRecord,
  BranchRecord,
  CandidateRecord,
  ClientRecord,
  DashboardLayoutRecord,
  DefectRecord,
  DivisionRecord,
  EmployeePositionHistoryRecord,
  GrievanceRecord,
  HolidayRecord,
  JobOpeningRecord,
  LeadRecord,
  LoginHistoryRecord,
  MeetingRoomRecord,
  NotificationRecord,
  PermissionEntityRecord,
  PolicyRecord,
  PositionRecord,
  ProposalRecord,
  PurchaseOrderRecord,
  ReportingRelationshipRecord,
  RoleAssignmentAuditRecord,
  RoleEntityRecord,
  RolePermissionRecord,
  RoomBookingRecord,
  SecurityIncidentRecord,
  SoftwareLicenseRecord,
  SprintRecord,
  SupportTicketRecord,
  TestCaseRecord,
  TimesheetRecord,
  TravelRequestRecord,
  UserDashboardPreferenceRecord,
  UserPermissionOverrideRecord,
  UserRoleAssignmentRecord,
  VendorRecord,
  VisitorRecord,
  VulnerabilityRecord,
} from "@/lib/org-types";

function createSimpleRepo<T extends { id: string }>(table: TableName, prefix: string) {
  return {
    list: () => readTable<T>(table, seedDataStore),
    findById: async (id: string) => {
      const rows = await readTable<T>(table, seedDataStore);
      return rows.find((r) => r.id === id) ?? null;
    },
    create: (data: Omit<T, "id">) =>
      mutateTable<T, T>(table, seedDataStore, (rows) => {
        const created = { id: createId(prefix), ...data } as T;
        return { rows: [created, ...rows], result: created };
      }),
    update: (id: string, patch: Partial<T>) =>
      mutateTable<T, T | null>(table, seedDataStore, (rows) => {
        const idx = rows.findIndex((r) => r.id === id);
        if (idx === -1) return { rows, result: null };
        const updated = { ...rows[idx], ...patch, id };
        const next = [...rows];
        next[idx] = updated;
        return { rows: next, result: updated };
      }),
    remove: (id: string) =>
      mutateTable<T, boolean>(table, seedDataStore, (rows) => {
        const next = rows.filter((r) => r.id !== id);
        return { rows: next, result: next.length !== rows.length };
      }),
  };
}

export const branchesRepo = createSimpleRepo<BranchRecord>("branches", "brn");
export const divisionsRepo = createSimpleRepo<DivisionRecord>("divisions", "div");
export const positionsRepo = createSimpleRepo<PositionRecord>("positions", "pos");
export const rolesEntityRepo = createSimpleRepo<RoleEntityRecord>("roles", "rol");
export const permissionsEntityRepo = createSimpleRepo<PermissionEntityRecord>("permissions", "prm");
export const rolePermissionsRepo = createSimpleRepo<RolePermissionRecord>("role_permissions", "rp");
export const userRolesRepo = createSimpleRepo<UserRoleAssignmentRecord>("user_roles", "ur");
export const userPermissionsRepo = createSimpleRepo<UserPermissionOverrideRecord>("user_permissions", "up");
export const employeePositionsRepo = createSimpleRepo<EmployeePositionHistoryRecord>("employee_positions", "ep");
export const reportingRelationshipsRepo = createSimpleRepo<ReportingRelationshipRecord>("reporting_relationships", "rep");
export const roleAssignmentsRepo = createSimpleRepo<RoleAssignmentAuditRecord>("role_assignments", "ra");
export const dashboardLayoutsRepo = createSimpleRepo<DashboardLayoutRecord>("dashboard_layouts", "dl");
export const userDashboardPrefsRepo = createSimpleRepo<UserDashboardPreferenceRecord>("user_dashboard_prefs", "udp");
export const loginHistoryRepo = createSimpleRepo<LoginHistoryRecord>("login_history", "lh");
export const holidaysRepo = createSimpleRepo<HolidayRecord>("holidays", "hol");

export const approvalWorkflowsRepo = createSimpleRepo<ApprovalWorkflowRecord>(
  "approval_workflows",
  "wf"
);
export const approvalRequestsRepo = createSimpleRepo<ApprovalRequestRecord>(
  "approval_requests",
  "apr"
);

export const notificationsRepo = {
  ...createSimpleRepo<NotificationRecord>("notifications", "ntf"),
  listForUser: async (userId: string) => {
    const rows = await readTable<NotificationRecord>("notifications", seedDataStore);
    return rows.filter((r) => r.userId === userId);
  },
  markAllRead: (userId: string) =>
    mutateTable<NotificationRecord, number>(
      "notifications",
      seedDataStore,
      (rows) => {
        let count = 0;
        const next = rows.map((r) => {
          if (r.userId === userId && !r.read) {
            count += 1;
            return { ...r, read: true };
          }
          return r;
        });
        return { rows: next, result: count };
      }
    ),
};

export const attendanceRepo = createSimpleRepo<AttendanceRecord>("attendance", "att");
export const jobsRepo = createSimpleRepo<JobOpeningRecord>("jobs", "job");
export const candidatesRepo = createSimpleRepo<CandidateRecord>("candidates", "cnd");
export const appraisalsRepo = createSimpleRepo<AppraisalRecord>("appraisals", "app");
export const grievancesRepo = createSimpleRepo<GrievanceRecord>("grievances", "grv");
export const policiesRepo = createSimpleRepo<PolicyRecord>("policies", "pol");

export const softwareLicensesRepo = createSimpleRepo<SoftwareLicenseRecord>(
  "software_licenses",
  "lic"
);
export const meetingRoomsRepo = createSimpleRepo<MeetingRoomRecord>("meeting_rooms", "rm");
export const roomBookingsRepo = createSimpleRepo<RoomBookingRecord>("room_bookings", "rmb");
export const visitorsRepo = createSimpleRepo<VisitorRecord>("visitors", "vis");
export const travelRequestsRepo = createSimpleRepo<TravelRequestRecord>(
  "travel_requests",
  "trv"
);

export const sprintsRepo = createSimpleRepo<SprintRecord>("sprints", "spr");
export const timesheetsRepo = createSimpleRepo<TimesheetRecord>("timesheets", "tms");

export const clientsRepo = createSimpleRepo<ClientRecord>("clients", "cli");
export const leadsRepo = createSimpleRepo<LeadRecord>("leads", "led");
export const proposalsRepo = createSimpleRepo<ProposalRecord>("proposals", "prp");

export const vendorsRepo = createSimpleRepo<VendorRecord>("vendors", "vnd");
export const purchaseOrdersRepo = createSimpleRepo<PurchaseOrderRecord>(
  "purchase_orders",
  "po"
);

export const testCasesRepo = createSimpleRepo<TestCaseRecord>("test_cases", "tc");
export const defectsRepo = createSimpleRepo<DefectRecord>("defects", "bug");

export const securityIncidentsRepo = createSimpleRepo<SecurityIncidentRecord>(
  "security_incidents",
  "sec"
);
export const vulnerabilitiesRepo = createSimpleRepo<VulnerabilityRecord>(
  "vulnerabilities",
  "vul"
);
export const accessReviewsRepo = createSimpleRepo<AccessReviewRecord>(
  "access_reviews",
  "acr"
);

export const supportTicketsRepo = createSimpleRepo<SupportTicketRecord>(
  "support_tickets",
  "sup"
);
