import type { Priority, SystemRole } from "./index";

// ── Centralized Approval Workflow Engine ─────────────────────────────────────
export type ApprovalRequestType =
  | "LEAVE"
  | "EXPENSE"
  | "PURCHASE_REQUEST"
  | "CLIENT_CONTRACT"
  | "SALARY_INCREMENT"
  | "IT_ACCESS"
  | "ONBOARDING";

export type ApprovalStatus =
  | "DRAFT"
  | "SUBMITTED"
  | "UNDER_REVIEW"
  | "APPROVED"
  | "REJECTED"
  | "RETURNED"
  | "CANCELLED"
  | "ESCALATED";

export interface ApprovalWorkflowStep {
  stepOrder: number;
  stepName: string;
  approverDepartment: string; // e.g., "REPORTING_MANAGER", "HR", "FINANCE", "LAW", "PROCUREMENT", "IT", "EXEC"
  minRole: SystemRole;
  monetaryThresholdInr?: number | null;
  parallelGroup?: string | null;
}

export interface ApprovalWorkflowRecord {
  id: string;
  requestType: ApprovalRequestType;
  name: string;
  description: string;
  active: boolean;
  steps: ApprovalWorkflowStep[];
  createdAt: string;
  updatedAt: string;
}

export interface ApprovalHistoryEntry {
  id: string;
  stepOrder: number;
  stepName: string;
  actorId: string;
  actorName: string;
  actorRole: SystemRole;
  decision: "SUBMITTED" | "APPROVED" | "REJECTED" | "RETURNED" | "ESCALATED" | "CANCELLED";
  comments: string;
  decidedAt: string;
}

export interface ApprovalRequestRecord {
  id: string;
  requestNumber: string;
  requestType: ApprovalRequestType;
  title: string;
  description: string;
  requestedById: string;
  departmentCode: string;
  workflowId: string;
  currentStepOrder: number;
  status: ApprovalStatus;
  priority: Priority;
  amountInr: number | null;
  referenceEntityId: string | null;
  attachments: string[];
  history: ApprovalHistoryEntry[];
  finalDecisionAt: string | null;
  createdAt: string;
  updatedAt: string;
}

// ── Notifications ────────────────────────────────────────────────────────────
export type NotificationCategory = "APPROVAL" | "TASK" | "HR" | "FINANCE" | "SECURITY" | "ANNOUNCEMENT" | "SYSTEM";

export interface NotificationRecord {
  id: string;
  userId: string;
  category: NotificationCategory;
  title: string;
  message: string;
  linkUrl: string | null;
  read: boolean;
  createdAt: string;
}

// ── Expanded HR Modules ──────────────────────────────────────────────────────
export interface AttendanceRecord {
  id: string;
  userId: string;
  departmentCode: string;
  date: string; // YYYY-MM-DD
  checkInTime: string | null;
  checkOutTime: string | null;
  status: "PRESENT" | "WFH" | "HALF_DAY" | "ABSENT" | "ON_LEAVE";
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface JobOpeningRecord {
  id: string;
  reqCode: string;
  title: string;
  departmentCode: string;
  positionCode: string;
  openings: number;
  location: string;
  status: "OPEN" | "INTERVIEWING" | "FILLED" | "PAUSED";
  hiringManagerId: string;
  createdAt: string;
  updatedAt: string;
}

export interface CandidateRecord {
  id: string;
  jobId: string;
  name: string;
  email: string;
  stage: "APPLIED" | "SCREENING" | "TECHNICAL" | "FINAL_HR" | "OFFERED" | "HIRED" | "REJECTED";
  rating: number;
  interviewerId: string | null;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface AppraisalRecord {
  id: string;
  userId: string;
  reviewerId: string;
  departmentCode: string;
  cycle: string;
  rating: number; // 1 to 5
  summary: string;
  recommendedHikePct: number;
  status: "DRAFT" | "SUBMITTED" | "ACKNOWLEDGED";
  createdAt: string;
  updatedAt: string;
}

export interface GrievanceRecord {
  id: string;
  ticketNumber: string;
  userId: string;
  departmentCode: string;
  category: "WORKPLACE" | "HARASSMENT" | "PAYROLL" | "POLICY" | "OTHER";
  subject: string;
  description: string;
  status: "OPEN" | "INVESTIGATING" | "RESOLVED" | "DISMISSED";
  assignedHrId: string | null;
  resolutionNotes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PolicyRecord {
  id: string;
  code: string;
  title: string;
  category: "HR" | "SECURITY" | "FINANCE" | "IT" | "LEGAL" | "ADMIN";
  version: string;
  summary: string;
  effectiveDate: string;
  ownerDepartment: string;
  published: boolean;
  createdAt: string;
  updatedAt: string;
}

// ── Expanded IT & Admin Ops ──────────────────────────────────────────────────
export interface SoftwareLicenseRecord {
  id: string;
  name: string;
  vendor: string;
  totalSeats: number;
  usedSeats: number;
  annualCostInr: number;
  renewalDate: string;
  ownerDepartment: string;
  status: "ACTIVE" | "EXPIRING_SOON" | "EXPIRED";
  createdAt: string;
  updatedAt: string;
}

export interface MeetingRoomRecord {
  id: string;
  name: string;
  branchCode: string;
  floor: string;
  capacity: number;
  hasAvEquipment: boolean;
  active: boolean;
}

export interface RoomBookingRecord {
  id: string;
  roomId: string;
  userId: string;
  departmentCode: string;
  title: string;
  date: string;
  startTime: string;
  endTime: string;
  status: "CONFIRMED" | "CANCELLED";
  createdAt: string;
}

export interface VisitorRecord {
  id: string;
  visitorName: string;
  company: string;
  hostUserId: string;
  branchCode: string;
  purpose: string;
  badgeCode: string;
  status: "EXPECTED" | "CHECKED_IN" | "CHECKED_OUT";
  visitDate: string;
  createdAt: string;
}

export interface TravelRequestRecord {
  id: string;
  userId: string;
  departmentCode: string;
  destination: string;
  purpose: string;
  startDate: string;
  endDate: string;
  estimatedCostInr: number;
  status: "PENDING" | "APPROVED" | "REJECTED";
  approvedById: string | null;
  createdAt: string;
  updatedAt: string;
}

// ── Operations & PMO ─────────────────────────────────────────────────────────
export interface SprintRecord {
  id: string;
  name: string;
  projectId: string;
  departmentCode: string;
  goal: string;
  startDate: string;
  endDate: string;
  plannedPoints: number;
  completedPoints: number;
  status: "PLANNED" | "ACTIVE" | "COMPLETED";
  createdAt: string;
}

export interface TimesheetRecord {
  id: string;
  userId: string;
  projectId: string;
  departmentCode: string;
  weekStart: string;
  hoursLogged: number;
  billableHours: number;
  summary: string;
  status: "DRAFT" | "SUBMITTED" | "APPROVED";
  approvedById: string | null;
  createdAt: string;
}

// ── Sales & Marketing ────────────────────────────────────────────────────────
export interface ClientRecord {
  id: string;
  name: string;
  industry: string;
  tier: "B2B_ENTERPRISE" | "B2B_MIDMARKET" | "B2C_PARTNER";
  accountOwnerId: string;
  contactEmail: string;
  annualValueInr: number;
  status: "ACTIVE" | "ONBOARDING" | "CHURNED";
  createdAt: string;
  updatedAt: string;
}

export interface LeadRecord {
  id: string;
  companyName: string;
  contactName: string;
  source: "INBOUND" | "PARTNER" | "OUTBOUND" | "WEBINAR";
  stage: "NEW" | "QUALIFIED" | "PROPOSAL" | "NEGOTIATION" | "CLOSED_WON" | "CLOSED_LOST";
  estimatedValueInr: number;
  ownerId: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProposalRecord {
  id: string;
  proposalNumber: string;
  clientName: string;
  title: string;
  amountInr: number;
  preparedById: string;
  status: "DRAFT" | "SENT" | "ACCEPTED" | "DECLINED";
  validUntil: string;
  createdAt: string;
}

// ── Procurement & Vendor Management ──────────────────────────────────────────
export interface VendorRecord {
  id: string;
  vendorCode: string;
  name: string;
  category: "CLOUD" | "HARDWARE" | "SAAS" | "FACILITIES" | "CONSULTING";
  gstNumber: string;
  contactEmail: string;
  rating: number;
  status: "ACTIVE" | "ON_HOLD" | "BLACKLISTED";
  createdAt: string;
  updatedAt: string;
}

export interface PurchaseOrderRecord {
  id: string;
  poNumber: string;
  vendorId: string;
  requestedById: string;
  departmentCode: string;
  itemSummary: string;
  amountInr: number;
  status: "REQUESTED" | "APPROVED" | "ORDERED" | "GOODS_RECEIVED" | "INVOICED" | "CANCELLED";
  approvalRequestId: string | null;
  createdAt: string;
  updatedAt: string;
}

// ── Quality Assurance ────────────────────────────────────────────────────────
export interface TestCaseRecord {
  id: string;
  caseCode: string;
  projectId: string;
  title: string;
  suite: "REGRESSION" | "SMOKE" | "AUTOMATION" | "SECURITY" | "PERFORMANCE";
  authorId: string;
  lastResult: "PASSED" | "FAILED" | "BLOCKED" | "NOT_RUN";
  automated: boolean;
  updatedAt: string;
}

export interface DefectRecord {
  id: string;
  bugKey: string;
  projectId: string;
  title: string;
  severity: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
  status: "OPEN" | "IN_PROGRESS" | "FIXED" | "VERIFIED" | "CLOSED";
  reportedById: string;
  assignedToId: string | null;
  createdAt: string;
  updatedAt: string;
}

// ── Information Security ─────────────────────────────────────────────────────
export interface SecurityIncidentRecord {
  id: string;
  incidentCode: string;
  title: string;
  category: "PHISHING" | "ACCESS_ANOMALY" | "DLP" | "MALWARE" | "ZERO_DAY";
  severity: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
  status: "DETECTED" | "CONTAINED" | "ERADICATED" | "CLOSED";
  commanderId: string;
  summary: string;
  createdAt: string;
  updatedAt: string;
}

export interface VulnerabilityRecord {
  id: string;
  cveId: string;
  assetName: string;
  severity: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
  cvssScore: number;
  status: "OPEN" | "PATCHING" | "MITIGATED" | "ACCEPTED_RISK";
  ownerId: string;
  dueDate: string;
  createdAt: string;
}

export interface AccessReviewRecord {
  id: string;
  quarter: string;
  departmentCode: string;
  reviewerId: string;
  accountsReviewed: number;
  revocationsTriggered: number;
  status: "IN_PROGRESS" | "COMPLETED";
  completedAt: string | null;
  createdAt: string;
}

// ── Customer Support ─────────────────────────────────────────────────────────
export interface SupportTicketRecord {
  id: string;
  ticketNumber: string;
  customerName: string;
  customerTier: "ENTERPRISE_B2B" | "PRO_B2C" | "FREE_B2C";
  subject: string;
  priority: Priority;
  status: "OPEN" | "IN_PROGRESS" | "ESCALATED" | "RESOLVED" | "CLOSED";
  slaBreached: boolean;
  assignedToId: string | null;
  csatScore: number | null;
  createdAt: string;
  updatedAt: string;
}
