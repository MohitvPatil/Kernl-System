import type {
  ApprovalRequestRecord,
  AuditLogRecord,
  Priority,
  ProjectHealth,
  ProjectState,
  SystemRole,
  TaskStatus,
} from "@/lib/org-types";
import type { EmsDashboardPersona } from "@/lib/rbac";

export interface DashboardProject {
  id: string;
  title: string;
  description: string | null;
  departmentCode: string;
  assignedAt: string;
  deadline: string | null;
  state: ProjectState;
  health: ProjectHealth;
  progress: number;
  members: Array<{
    id: string;
    position?: string | null;
    user: { id: string; name: string; position?: string; systemRole?: string } | null;
  }>;
  _count: { tasks: number };
}

export interface DashboardTask {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: Priority;
  projectId: string;
  assignedToId: string | null;
  createdById: string;
  departmentCode: string;
  dueDate: string | null;
  completedAt: string | null;
  assignedTo: { id: string; name: string; position?: string } | null;
  project: { id: string; title: string; departmentCode?: string } | null;
}

export interface DashboardTeam {
  id: string;
  code: string;
  name: string;
  departmentCode: string;
  projectId: string | null;
  projectTitle: string | null;
  sprintCadence: string;
  slaTier: string;
  locationHub: string;
  focusAreas: string[];
  capacity: number;
  status: "ACTIVE" | "SCALING" | "MAINTENANCE";
  memberCount: number;
  lead: {
    id: string;
    name: string;
    email: string;
    systemRole: string;
    position: string;
  } | null;
  members: Array<{
    id: string;
    name: string;
    position: string;
    systemRole: string;
  }>;
}

export interface DashboardAnnouncement {
  id: string;
  title: string;
  body: string;
  departmentCode: string;
  pinned: boolean;
  authorName: string;
  authorRole: string;
  createdAt: string;
}

export interface DashboardStaffSummary {
  id: string;
  employeeId: string;
  name: string;
  email: string;
  systemRole: SystemRole;
  departmentCode: string;
  position: string;
  teamStatus: string | null;
  availability: string;
}

export interface DashboardDomainMetrics {
  unreadNotifications: number;
  pendingApprovalCount: number;
  superAdmin?: {
    totalUsers: number;
    departmentCount: number;
    activePositions: number;
    branchCount: number;
    licenseSeatsUsed: number;
    recentAudits: AuditLogRecord[];
    departments: Array<{
      code: string;
      name: string;
      cxoTitle: string;
      costCenter: string;
      employeeCount: number;
      projectCount: number;
    }>;
  };
  enterpriseOverview?: {
    totalRevenueInr: number;
    outstandingInvoicesInr: number;
    approvedExpenditureInr: number;
    salesPipelineInr: number;
    openSecurityIncidents: number;
    complianceAlerts: number;
    departments: Array<{
      code: string;
      name: string;
      cxoTitle: string;
      costCenter: string;
      employeeCount: number;
      projectCount: number;
      annualBudgetInr: number;
    }>;
    recentAudits: AuditLogRecord[];
  };
  it?: {
    openIncidents: number;
    criticalIncidents: number;
    openTickets: number;
    assignedDevices: number;
    totalDevices: number;
    expiringLicenses: number;
  };
  finance?: {
    totalRevenueInr: number;
    outstandingInvoicesInr: number;
    pendingExpensesCount: number;
    pendingIncrementsCount: number;
    latestPayrollInr: number;
    totalAnnualBudgetsInr: number;
  };
  hr?: {
    openJobs: number;
    activeCandidates: number;
    pendingLeaves: number;
    openStaffingRequests: number;
    attendancePresentToday: number;
    pendingAppraisals: number;
    openGrievances: number;
  };
  law?: {
    activeContracts: number;
    pendingReviewContracts: number;
    signedContracts: number;
    complianceControls: number;
    complianceRisks: number;
  };
  security?: {
    openIncidents: number;
    criticalOrHighVulns: number;
    totalVulns: number;
    accessReviewsCompleted: number;
  };
  operations?: {
    activeSprints: number;
    completedPoints: number;
    plannedPoints: number;
    pendingTimesheets: number;
  };
  sales?: {
    activeClients: number;
    totalLeads: number;
    pipelineValueInr: number;
    pendingProposals: number;
  };
  procurement?: {
    activeVendors: number;
    pendingPOs: number;
    totalPoSpendInr: number;
  };
  qa?: {
    totalTestCases: number;
    passedTests: number;
    failedTests: number;
    openDefects: number;
  };
  support?: {
    openTickets: number;
    escalatedTickets: number;
    slaBreaches: number;
  };
  adminOps?: {
    activeRooms: number;
    confirmedBookings: number;
    visitorsToday: number;
    pendingTravel: number;
    assetsInStock: number;
  };
  personal?: {
    myPendingLeaves: number;
    myTodayAttendance: { status: string; checkInTime: string | null } | null;
    deptBudgetInr: number | null;
  };
}

export interface DashboardSummaryPayload {
  persona: EmsDashboardPersona;
  tier: "EXECUTIVE" | "MANAGER" | "DEVELOPER";
  projects: DashboardProject[];
  tasks: DashboardTask[];
  teams: DashboardTeam[];
  employees: DashboardStaffSummary[];
  announcements: DashboardAnnouncement[];
  approvals: ApprovalRequestRecord[];
  domainMetrics: DashboardDomainMetrics;
}
