import type {
  AccessReviewRecord,
  AppraisalRecord,
  ApprovalRequestRecord,
  ApprovalWorkflowRecord,
  AttendanceRecord,
  BranchRecord,
  CandidateRecord,
  ClientRecord,
  DefectRecord,
  GrievanceRecord,
  HolidayRecord,
  JobOpeningRecord,
  LeadRecord,
  MeetingRoomRecord,
  NotificationRecord,
  PolicyRecord,
  PositionRecord,
  ProposalRecord,
  PurchaseOrderRecord,
  RoomBookingRecord,
  SecurityIncidentRecord,
  SoftwareLicenseRecord,
  SprintRecord,
  SupportTicketRecord,
  TestCaseRecord,
  TimesheetRecord,
  TravelRequestRecord,
  UserRow,
  VendorRecord,
  VisitorRecord,
  VulnerabilityRecord,
} from "@/lib/org-types";
import { NOW_ISO, addSeedDays } from "./shared";

export function buildEmsSeedData(users: UserRow[]): {
  branches: BranchRecord[];
  positions: PositionRecord[];
  holidays: HolidayRecord[];
  approvalWorkflows: ApprovalWorkflowRecord[];
  approvalRequests: ApprovalRequestRecord[];
  notifications: NotificationRecord[];
  attendance: AttendanceRecord[];
  jobs: JobOpeningRecord[];
  candidates: CandidateRecord[];
  appraisals: AppraisalRecord[];
  grievances: GrievanceRecord[];
  policies: PolicyRecord[];
  softwareLicenses: SoftwareLicenseRecord[];
  meetingRooms: MeetingRoomRecord[];
  roomBookings: RoomBookingRecord[];
  visitors: VisitorRecord[];
  travelRequests: TravelRequestRecord[];
  sprints: SprintRecord[];
  timesheets: TimesheetRecord[];
  clients: ClientRecord[];
  leads: LeadRecord[];
  proposals: ProposalRecord[];
  vendors: VendorRecord[];
  purchaseOrders: PurchaseOrderRecord[];
  testCases: TestCaseRecord[];
  defects: DefectRecord[];
  securityIncidents: SecurityIncidentRecord[];
  vulnerabilities: VulnerabilityRecord[];
  accessReviews: AccessReviewRecord[];
  supportTickets: SupportTicketRecord[];
} {
  const branches: BranchRecord[] = [
    {
      id: "brn-blr",
      code: "BLR-HQ",
      name: "Bangalore Engineering & Global HQ",
      city: "Bangalore",
      country: "India",
      timezone: "Asia/Kolkata",
      address: "Outer Ring Road, Bellandur, Bengaluru 560103",
      isHeadquarters: true,
      active: true,
      createdAt: NOW_ISO,
      updatedAt: NOW_ISO,
    },
    {
      id: "brn-mum",
      code: "MUM-FIN",
      name: "Mumbai Finance & Enterprise Hub",
      city: "Mumbai",
      country: "India",
      timezone: "Asia/Kolkata",
      address: "Bandra Kurla Complex, Mumbai 400051",
      isHeadquarters: false,
      active: true,
      createdAt: NOW_ISO,
      updatedAt: NOW_ISO,
    },
    {
      id: "brn-hyd",
      code: "HYD-DEV",
      name: "Hyderabad Cloud, QA & Support Center",
      city: "Hyderabad",
      country: "India",
      timezone: "Asia/Kolkata",
      address: "HITEC City, Madhapur, Hyderabad 500081",
      isHeadquarters: false,
      active: true,
      createdAt: NOW_ISO,
      updatedAt: NOW_ISO,
    },
  ];

  const posSpecs: Array<Omit<PositionRecord, "id" | "active" | "createdAt" | "updatedAt">> = [
    { code: "POS-SYS-ADMIN", title: "System Administrator", departmentCode: "ADMIN", level: 1, defaultSystemRole: "ADMIN", description: "Technical platform administrator (mutually exclusive with CEO)." },
    { code: "POS-CHAIR", title: "Chairman / Owner", departmentCode: "EXEC", level: 1, defaultSystemRole: "CEO", description: "Apex organization owner and board chair." },
    { code: "POS-CEO", title: "Chief Executive Officer (CEO)", departmentCode: "EXEC", level: 1, defaultSystemRole: "CEO", description: "Enterprise executive supervision & strategy." },
    { code: "POS-COO", title: "Chief Operating Officer (COO)", departmentCode: "OPERATIONS", level: 1, defaultSystemRole: "CXO", description: "Global delivery operations & PMO leadership." },
    { code: "POS-CTO", title: "Chief Technology Officer (CTO)", departmentCode: "IT", level: 1, defaultSystemRole: "CXO", description: "IT architecture, cloud infra, & software delivery." },
    { code: "POS-CFO", title: "Chief Financial Officer (CFO)", departmentCode: "FINANCE", level: 1, defaultSystemRole: "CXO", description: "Corporate treasury, P&L, billing, & audits." },
    { code: "POS-CHRO", title: "Chief Human Resources Officer (CHRO)", departmentCode: "HR", level: 1, defaultSystemRole: "CXO", description: "People ops, talent strategy, & compensation." },
    { code: "POS-CISO", title: "Chief Information Security Officer (CISO)", departmentCode: "SECURITY", level: 1, defaultSystemRole: "CXO", description: "Enterprise cyber risk, SOC & zero-trust access." },
    { code: "POS-CLO", title: "Chief Legal Officer (CLO)", departmentCode: "LAW", level: 1, defaultSystemRole: "CXO", description: "Contracts, regulatory privacy, & IP law." },
    { code: "POS-CMO", title: "Chief Marketing Officer (CMO)", departmentCode: "SALES", level: 1, defaultSystemRole: "CXO", description: "Sales pipeline, B2B growth & brand strategy." },
    { code: "POS-HEAD-IT", title: "Head of IT", departmentCode: "IT", level: 2, defaultSystemRole: "DIRECTOR", description: "Department head for engineering & IT infra." },
    { code: "POS-HEAD-OPS", title: "Head of Operations", departmentCode: "OPERATIONS", level: 2, defaultSystemRole: "DIRECTOR", description: "Department head for PMO & delivery ops." },
    { code: "POS-HEAD-PROC", title: "Head of Procurement", departmentCode: "PROCUREMENT", level: 2, defaultSystemRole: "DIRECTOR", description: "Department head for vendors & purchasing." },
    { code: "POS-HEAD-QA", title: "Head of Quality Assurance", departmentCode: "QA", level: 2, defaultSystemRole: "DIRECTOR", description: "Department head for release quality & automation." },
    { code: "POS-HEAD-SUP", title: "Head of Customer Support", departmentCode: "SUPPORT", level: 2, defaultSystemRole: "DIRECTOR", description: "Department head for enterprise & consumer SLAs." },
    { code: "POS-SR-MGR", title: "Senior Delivery Manager", departmentCode: "IT", level: 3, defaultSystemRole: "SENIOR_MANAGER", description: "Cross-pod delivery and verification manager." },
    { code: "POS-IT-MGR", title: "IT Manager", departmentCode: "IT", level: 3, defaultSystemRole: "MANAGER", description: "Manages IT squads, assignments & approvals." },
    { code: "POS-HR-MGR", title: "HR Manager", departmentCode: "HR", level: 3, defaultSystemRole: "MANAGER", description: "Manages hiring, leaves, & people workflows." },
    { code: "POS-FIN-MGR", title: "Finance Manager", departmentCode: "FINANCE", level: 3, defaultSystemRole: "MANAGER", description: "Manages budgets, invoices, & payroll." },
    { code: "POS-TL-TECH", title: "Technical Lead", departmentCode: "IT", level: 4, defaultSystemRole: "TEAM_LEAD", description: "Daily sprint supervision & code review." },
    { code: "POS-TL-QA", title: "QA Lead", departmentCode: "QA", level: 4, defaultSystemRole: "TEAM_LEAD", description: "Regression gating & test execution leadership." },
    { code: "POS-TL-SEC", title: "Security Team Lead", departmentCode: "SECURITY", level: 4, defaultSystemRole: "TEAM_LEAD", description: "SOC triage & access reviews." },
    { code: "POS-SDE3", title: "SDE-3 (Senior Software Developer)", departmentCode: "IT", level: 5, defaultSystemRole: "SENIOR", description: "Senior engineering architect & mentor." },
    { code: "POS-SDE2", title: "SDE-2 (MERN Stack Developer)", departmentCode: "IT", level: 6, defaultSystemRole: "MID", description: "Core full-stack feature development." },
    { code: "POS-SDE1", title: "SDE-1 (Software Developer)", departmentCode: "IT", level: 6, defaultSystemRole: "JUNIOR", description: "Guided full-stack software development." },
    { code: "POS-QA-ENG", title: "QA Engineer", departmentCode: "QA", level: 6, defaultSystemRole: "MID", description: "Manual & automated test execution." },
    { code: "POS-AUD", title: "Internal Auditor", departmentCode: "FINANCE", level: 2, defaultSystemRole: "AUDITOR", description: "Independent financial, legal, & security audit review." },
    { code: "POS-INT", title: "Intern / Trainee", departmentCode: "IT", level: 6, defaultSystemRole: "INTERN", description: "Structured engineering & operations trainee." },
  ];

  const positions: PositionRecord[] = posSpecs.map((p, idx) => ({
    id: `pos-${idx + 1}`,
    ...p,
    active: true,
    createdAt: NOW_ISO,
    updatedAt: NOW_ISO,
  }));

  const holidays: HolidayRecord[] = [
    { id: "hol-1", name: "Republic Day", date: "2026-01-26", branchCode: "ALL", category: "PUBLIC", createdAt: NOW_ISO },
    { id: "hol-2", name: "Independence Day", date: "2026-08-15", branchCode: "ALL", category: "PUBLIC", createdAt: NOW_ISO },
    { id: "hol-3", name: "Gandhi Jayanti", date: "2026-10-02", branchCode: "ALL", category: "PUBLIC", createdAt: NOW_ISO },
    { id: "hol-4", name: "Diwali Corporate Holiday", date: "2026-11-08", branchCode: "ALL", category: "COMPANY", createdAt: NOW_ISO },
    { id: "hol-5", name: "Karnataka Rajyotsava", date: "2026-11-01", branchCode: "BLR-HQ", category: "OPTIONAL", createdAt: NOW_ISO },
  ];

  const approvalWorkflows: ApprovalWorkflowRecord[] = [
    {
      id: "wf-leave",
      requestType: "LEAVE",
      name: "Leave Approval Workflow",
      description: "Employee -> Reporting Manager -> HR",
      active: true,
      steps: [
        { stepOrder: 1, stepName: "Reporting Manager Review", approverDepartment: "REPORTING_MANAGER", minRole: "MANAGER" },
        { stepOrder: 2, stepName: "HR Final Sign-Off", approverDepartment: "HR", minRole: "SENIOR" },
      ],
      createdAt: NOW_ISO,
      updatedAt: NOW_ISO,
    },
    {
      id: "wf-expense",
      requestType: "EXPENSE",
      name: "Expense Reimbursement Workflow",
      description: "Employee -> Reporting Manager -> Finance (>2L requires Finance Director/CFO)",
      active: true,
      steps: [
        { stepOrder: 1, stepName: "Department Manager Check", approverDepartment: "REPORTING_MANAGER", minRole: "MANAGER" },
        { stepOrder: 2, stepName: "Finance Verification & Payout", approverDepartment: "FINANCE", minRole: "MANAGER", monetaryThresholdInr: 200000 },
      ],
      createdAt: NOW_ISO,
      updatedAt: NOW_ISO,
    },
    {
      id: "wf-purchase",
      requestType: "PURCHASE_REQUEST",
      name: "Procurement Purchase Workflow",
      description: "Employee -> Dept Manager -> Procurement -> Finance",
      active: true,
      steps: [
        { stepOrder: 1, stepName: "Department Head Approval", approverDepartment: "REPORTING_MANAGER", minRole: "MANAGER" },
        { stepOrder: 2, stepName: "Procurement Vendor Check", approverDepartment: "PROCUREMENT", minRole: "MANAGER" },
        { stepOrder: 3, stepName: "Finance Budget Sign-Off", approverDepartment: "FINANCE", minRole: "MANAGER" },
      ],
      createdAt: NOW_ISO,
      updatedAt: NOW_ISO,
    },
    {
      id: "wf-contract",
      requestType: "CLIENT_CONTRACT",
      name: "Client Contract Sign-Off",
      description: "Sales -> Legal -> Finance -> Executive Approval",
      active: true,
      steps: [
        { stepOrder: 1, stepName: "Legal MSA/DPA Review", approverDepartment: "LAW", minRole: "SENIOR" },
        { stepOrder: 2, stepName: "Finance Margin Check", approverDepartment: "FINANCE", minRole: "MANAGER" },
        { stepOrder: 3, stepName: "Executive Signature", approverDepartment: "EXEC", minRole: "CXO" },
      ],
      createdAt: NOW_ISO,
      updatedAt: NOW_ISO,
    },
  ];

  const approvalRequests: ApprovalRequestRecord[] = [
    {
      id: "apr-1",
      requestNumber: "APR-2026-101",
      requestType: "EXPENSE",
      title: "AWS & Oracle Cloud Load Test Cluster Credits",
      description: "Reimbursement for client load-testing burst instances.",
      requestedById: "usr-it-mid-011",
      departmentCode: "IT",
      workflowId: "wf-expense",
      currentStepOrder: 2,
      status: "UNDER_REVIEW",
      priority: "HIGH",
      amountInr: 42500,
      referenceEntityId: null,
      attachments: [],
      history: [
        {
          id: "ah-1",
          stepOrder: 0,
          stepName: "Submitted",
          actorId: "usr-it-mid-011",
          actorName: "Aditya Verma",
          actorRole: "MID",
          decision: "SUBMITTED",
          comments: "Submitted for B2B CRM stress test environment.",
          decidedAt: addSeedDays(-3),
        },
        {
          id: "ah-2",
          stepOrder: 1,
          stepName: "Department Manager Check",
          actorId: "usr-it-sr-008",
          actorName: "Neha Kulkarni",
          actorRole: "SENIOR_MANAGER",
          decision: "APPROVED",
          comments: "Verified against B2B CRM sprint budget.",
          decidedAt: addSeedDays(-2),
        },
      ],
      finalDecisionAt: null,
      createdAt: addSeedDays(-3),
      updatedAt: addSeedDays(-2),
    },
    {
      id: "apr-2",
      requestNumber: "APR-2026-102",
      requestType: "PURCHASE_REQUEST",
      title: "10x YubiKey 5C Hardware Security Keys for Engineering",
      description: "Zero-trust MFA hardware tokens for SOC2 compliance.",
      requestedById: "usr-sec-tl-112",
      departmentCode: "SECURITY",
      workflowId: "wf-purchase",
      currentStepOrder: 1,
      status: "SUBMITTED",
      priority: "URGENT",
      amountInr: 68000,
      referenceEntityId: "po-1",
      attachments: [],
      history: [
        {
          id: "ah-3",
          stepOrder: 0,
          stepName: "Submitted",
          actorId: "usr-sec-tl-112",
          actorName: "Raghavendra Nair",
          actorRole: "TEAM_LEAD",
          decision: "SUBMITTED",
          comments: "Urgent MFA coverage for new B2B release team.",
          decidedAt: addSeedDays(-1),
        },
      ],
      finalDecisionAt: null,
      createdAt: addSeedDays(-1),
      updatedAt: addSeedDays(-1),
    },
  ];

  const notifications: NotificationRecord[] = users.slice(0, 15).map((u, idx) => ({
    id: `ntf-${idx + 1}`,
    userId: u.id,
    category: idx % 2 === 0 ? "APPROVAL" : "SYSTEM",
    title: idx % 2 === 0 ? "Action Required: Pending Approval Queue" : "Welcome to Kernl EMS",
    message:
      idx % 2 === 0
        ? "Review pending workflow approvals in your Approvals Desk."
        : `Your ${u.departmentCode} portal (${u.position}) is active.`,
    linkUrl: idx % 2 === 0 ? "/approvals" : "/dashboard",
    read: false,
    createdAt: NOW_ISO,
  }));

  const attendance: AttendanceRecord[] = [
    {
      id: "att-1",
      userId: "usr-it-mid-011",
      departmentCode: "IT",
      date: "2026-12-29",
      checkInTime: "09:28",
      checkOutTime: null,
      status: "PRESENT",
      notes: "Working from BLR-HQ on B2B CRM sprint",
      createdAt: NOW_ISO,
      updatedAt: NOW_ISO,
    },
    {
      id: "att-2",
      userId: "usr-it-jr-016",
      departmentCode: "IT",
      date: "2026-12-29",
      checkInTime: "09:42",
      checkOutTime: null,
      status: "WFH",
      notes: "Smoke test automation prep",
      createdAt: NOW_ISO,
      updatedAt: NOW_ISO,
    },
  ];

  const jobs: JobOpeningRecord[] = [
    {
      id: "job-1",
      reqCode: "REQ-IT-2026-01",
      title: "Senior MERN Stack Engineer (SDE-3)",
      departmentCode: "IT",
      positionCode: "POS-SDE3",
      openings: 2,
      location: "BLR-HQ",
      status: "INTERVIEWING",
      hiringManagerId: "usr-it-sr-008",
      createdAt: addSeedDays(-14),
      updatedAt: NOW_ISO,
    },
    {
      id: "job-2",
      reqCode: "REQ-SEC-2026-02",
      title: "SOC Analyst L2",
      departmentCode: "SECURITY",
      positionCode: "POS-TL-SEC",
      openings: 1,
      location: "HYD-DEV",
      status: "OPEN",
      hiringManagerId: "usr-ciso-103",
      createdAt: addSeedDays(-7),
      updatedAt: NOW_ISO,
    },
  ];

  const candidates: CandidateRecord[] = [
    {
      id: "cnd-1",
      jobId: "job-1",
      name: "Siddhant Kapoor",
      email: "siddhant.k@example.com",
      stage: "TECHNICAL",
      rating: 4,
      interviewerId: "usr-it-tl-109",
      notes: "Strong Next.js 15 & PostgreSQL/Oracle query optimization.",
      createdAt: addSeedDays(-5),
      updatedAt: NOW_ISO,
    },
    {
      id: "cnd-2",
      jobId: "job-2",
      name: "Meghna Rao",
      email: "meghna.rao@example.com",
      stage: "FINAL_HR",
      rating: 5,
      interviewerId: "usr-mohit-hr-042",
      notes: "ISO 27001 & SIEM incident response background.",
      createdAt: addSeedDays(-3),
      updatedAt: NOW_ISO,
    },
  ];

  const appraisals: AppraisalRecord[] = [
    {
      id: "app-1",
      userId: "usr-it-mid-011",
      reviewerId: "usr-it-sr-008",
      departmentCode: "IT",
      cycle: "FY2026 Annual Review",
      rating: 5,
      summary: "Delivered B2B CRM RBAC middleware and reduced latency by 34%.",
      recommendedHikePct: 16,
      status: "SUBMITTED",
      createdAt: addSeedDays(-10),
      updatedAt: addSeedDays(-4),
    },
  ];

  const grievances: GrievanceRecord[] = [
    {
      id: "grv-1",
      ticketNumber: "GRV-2026-011",
      userId: "usr-sup-mid-119",
      departmentCode: "SUPPORT",
      category: "WORKPLACE",
      subject: "Night-Shift Cab Roster Delay at HYD Hub",
      description: "Shift drop cab arrived 35 minutes late twice this week.",
      status: "INVESTIGATING",
      assignedHrId: "usr-hr-sr-019",
      resolutionNotes: "Coordinating with Transport desk for dedicated vendor.",
      createdAt: addSeedDays(-2),
      updatedAt: NOW_ISO,
    },
  ];

  const policies: PolicyRecord[] = [
    {
      id: "pol-1",
      code: "POL-HR-001",
      title: "Leave, Hybrid Work & Attendance Policy",
      category: "HR",
      version: "v3.2",
      summary: "Covers annual leave accrual, core hours (09:30–18:30 IST), and WFH approval rules.",
      effectiveDate: "2026-01-01",
      ownerDepartment: "HR",
      published: true,
      createdAt: NOW_ISO,
      updatedAt: NOW_ISO,
    },
    {
      id: "pol-2",
      code: "POL-SEC-004",
      title: "Zero-Trust Access & Password Rotation Standard",
      category: "SECURITY",
      version: "v2.4",
      summary: "Enforces hardware MFA for finance/prod access and quarterly access reviews.",
      effectiveDate: "2026-04-01",
      ownerDepartment: "SECURITY",
      published: true,
      createdAt: NOW_ISO,
      updatedAt: NOW_ISO,
    },
    {
      id: "pol-3",
      code: "POL-FIN-002",
      title: "Delegated Monetary Approval Matrix",
      category: "FINANCE",
      version: "v2.0",
      summary: "Managers approve up to ₹2L; Finance Director/CFO/CEO sign off above ₹2L.",
      effectiveDate: "2026-01-15",
      ownerDepartment: "FINANCE",
      published: true,
      createdAt: NOW_ISO,
      updatedAt: NOW_ISO,
    },
  ];

  const softwareLicenses: SoftwareLicenseRecord[] = [
    {
      id: "lic-1",
      name: "GitHub Enterprise Cloud",
      vendor: "GitHub",
      totalSeats: 130,
      usedSeats: 108,
      annualCostInr: 1850000,
      renewalDate: "2027-03-31",
      ownerDepartment: "IT",
      status: "ACTIVE",
      createdAt: NOW_ISO,
      updatedAt: NOW_ISO,
    },
    {
      id: "lic-2",
      name: "Oracle Autonomous DB & OCI Compute",
      vendor: "Oracle Cloud",
      totalSeats: 50,
      usedSeats: 38,
      annualCostInr: 2400000,
      renewalDate: "2027-01-30",
      ownerDepartment: "IT",
      status: "EXPIRING_SOON",
      createdAt: NOW_ISO,
      updatedAt: NOW_ISO,
    },
  ];

  const meetingRooms: MeetingRoomRecord[] = [
    { id: "rm-1", name: "Turing Boardroom", branchCode: "BLR-HQ", floor: "4th Floor", capacity: 16, hasAvEquipment: true, active: true },
    { id: "rm-2", name: "Ramanujan War Room", branchCode: "BLR-HQ", floor: "3rd Floor", capacity: 8, hasAvEquipment: true, active: true },
    { id: "rm-3", name: "BKC Executive Suite", branchCode: "MUM-FIN", floor: "9th Floor", capacity: 10, hasAvEquipment: true, active: true },
  ];

  const roomBookings: RoomBookingRecord[] = [
    {
      id: "rmb-1",
      roomId: "rm-1",
      userId: "usr-ceo-002",
      departmentCode: "EXEC",
      title: "Q1 Enterprise Operations & Security Review",
      date: "2026-12-30",
      startTime: "10:30",
      endTime: "12:00",
      status: "CONFIRMED",
      createdAt: NOW_ISO,
    },
  ];

  const visitors: VisitorRecord[] = [
    {
      id: "vis-1",
      visitorName: "Karan Oberoi",
      company: "Meridian Retail Group (B2B Client)",
      hostUserId: "usr-cmo-104",
      branchCode: "BLR-HQ",
      purpose: "Enterprise SaaS Renewal & SLA Sign-Off",
      badgeCode: "VST-402",
      status: "CHECKED_IN",
      visitDate: "2026-12-29",
      createdAt: NOW_ISO,
    },
  ];

  const travelRequests: TravelRequestRecord[] = [
    {
      id: "trv-1",
      userId: "usr-sales-mgr-114",
      departmentCode: "SALES",
      destination: "Mumbai (MUM-FIN)",
      purpose: "BFSI Enterprise Client Pitch",
      startDate: "2027-01-06",
      endDate: "2027-01-08",
      estimatedCostInr: 34000,
      status: "PENDING",
      approvedById: null,
      createdAt: NOW_ISO,
      updatedAt: NOW_ISO,
    },
  ];

  const sprints: SprintRecord[] = [
    {
      id: "spr-1",
      name: "Sprint 24 — B2B RBAC & Reporting Engine",
      projectId: "project-1",
      departmentCode: "IT",
      goal: "Ship 12-department EMS portal and Oracle Free Tier export.",
      startDate: addSeedDays(-10),
      endDate: addSeedDays(4),
      plannedPoints: 55,
      completedPoints: 41,
      status: "ACTIVE",
      createdAt: addSeedDays(-10),
    },
    {
      id: "spr-2",
      name: "Sprint 18 — B2C UPI Instant Checkout",
      projectId: "project-2",
      departmentCode: "IT",
      goal: "Sub-300ms payment webhook reconciliation.",
      startDate: addSeedDays(-7),
      endDate: addSeedDays(7),
      plannedPoints: 40,
      completedPoints: 22,
      status: "ACTIVE",
      createdAt: addSeedDays(-7),
    },
  ];

  const timesheets: TimesheetRecord[] = [
    {
      id: "tms-1",
      userId: "usr-it-mid-011",
      projectId: "project-1",
      departmentCode: "IT",
      weekStart: "2026-12-22",
      hoursLogged: 40,
      billableHours: 36,
      summary: "B2B telemetry & manager verification queues.",
      status: "SUBMITTED",
      approvedById: null,
      createdAt: NOW_ISO,
    },
  ];

  const clients: ClientRecord[] = [
    {
      id: "cli-1",
      name: "Meridian Retail Group",
      industry: "Omnichannel Retail",
      tier: "B2B_ENTERPRISE",
      accountOwnerId: "usr-cmo-104",
      contactEmail: "procurement@meridian.example",
      annualValueInr: 14500000,
      status: "ACTIVE",
      createdAt: addSeedDays(-180),
      updatedAt: NOW_ISO,
    },
    {
      id: "cli-2",
      name: "FinEdge Payments Pvt Ltd",
      industry: "FinTech",
      tier: "B2B_ENTERPRISE",
      accountOwnerId: "usr-sales-mgr-114",
      contactEmail: "cto@finedge.example",
      annualValueInr: 9800000,
      status: "ONBOARDING",
      createdAt: addSeedDays(-30),
      updatedAt: NOW_ISO,
    },
  ];

  const leads: LeadRecord[] = [
    {
      id: "led-1",
      companyName: "Vanguard Logistics India",
      contactName: "Sandeep Malhotra",
      source: "INBOUND",
      stage: "PROPOSAL",
      estimatedValueInr: 7200000,
      ownerId: "usr-sales-mid-118",
      notes: "Interested in 500-seat fleet management SaaS portal.",
      createdAt: addSeedDays(-12),
      updatedAt: NOW_ISO,
    },
    {
      id: "led-2",
      companyName: "NovaHealth Clinics",
      contactName: "Dr. Kavita Rao",
      source: "PARTNER",
      stage: "QUALIFIED",
      estimatedValueInr: 4800000,
      ownerId: "usr-sales-mgr-114",
      notes: "Needs DPDP compliant patient portal.",
      createdAt: addSeedDays(-5),
      updatedAt: NOW_ISO,
    },
  ];

  const proposals: ProposalRecord[] = [
    {
      id: "prp-1",
      proposalNumber: "PRP-2026-089",
      clientName: "Vanguard Logistics India",
      title: "Enterprise Fleet SaaS Annual Subscription",
      amountInr: 7200000,
      preparedById: "usr-sales-mgr-114",
      status: "SENT",
      validUntil: "2027-01-31",
      createdAt: addSeedDays(-4),
    },
  ];

  const vendors: VendorRecord[] = [
    {
      id: "vnd-1",
      vendorCode: "VND-ORACLE-01",
      name: "Oracle Cloud Infrastructure India",
      category: "CLOUD",
      gstNumber: "29AABCO1234F1Z5",
      contactEmail: "enterprise-billing@oracle.example",
      rating: 5,
      status: "ACTIVE",
      createdAt: addSeedDays(-300),
      updatedAt: NOW_ISO,
    },
    {
      id: "vnd-2",
      vendorCode: "VND-APPLE-02",
      name: "Unicorn Enterprise Hardware Resellers",
      category: "HARDWARE",
      gstNumber: "27AABCU9988D1Z2",
      contactEmail: "b2b@unicorn.example",
      rating: 4,
      status: "ACTIVE",
      createdAt: addSeedDays(-120),
      updatedAt: NOW_ISO,
    },
  ];

  const purchaseOrders: PurchaseOrderRecord[] = [
    {
      id: "po-1",
      poNumber: "PO-2026-501",
      vendorId: "vnd-2",
      requestedById: "usr-sec-tl-112",
      departmentCode: "SECURITY",
      itemSummary: "10x YubiKey 5C NFC Security Keys",
      amountInr: 68000,
      status: "REQUESTED",
      approvalRequestId: "apr-2",
      createdAt: addSeedDays(-1),
      updatedAt: addSeedDays(-1),
    },
    {
      id: "po-2",
      poNumber: "PO-2026-498",
      vendorId: "vnd-1",
      requestedById: "usr-mohit-it-041",
      departmentCode: "IT",
      itemSummary: "OCI High-Availability Database Cluster Reserve",
      amountInr: 340000,
      status: "GOODS_RECEIVED",
      approvalRequestId: null,
      createdAt: addSeedDays(-20),
      updatedAt: addSeedDays(-3),
    },
  ];

  const testCases: TestCaseRecord[] = [
    {
      id: "tc-1",
      caseCode: "TC-RBAC-001",
      projectId: "project-1",
      title: "Verify Developer 403 Block on Direct Task Completion",
      suite: "REGRESSION",
      authorId: "usr-qa-tl-111",
      lastResult: "PASSED",
      automated: true,
      updatedAt: NOW_ISO,
    },
    {
      id: "tc-2",
      caseCode: "TC-FIN-004",
      projectId: "project-5",
      title: "Verify Finance >2L Expense Requires Director/CFO Sign-off",
      suite: "REGRESSION",
      authorId: "usr-qa-sr-116",
      lastResult: "PASSED",
      automated: true,
      updatedAt: NOW_ISO,
    },
    {
      id: "tc-3",
      caseCode: "TC-PAY-012",
      projectId: "project-2",
      title: "B2C UPI Timeout Idempotency Retry Check",
      suite: "SMOKE",
      authorId: "usr-qa-tl-111",
      lastResult: "FAILED",
      automated: false,
      updatedAt: NOW_ISO,
    },
  ];

  const defects: DefectRecord[] = [
    {
      id: "bug-1",
      bugKey: "BUG-412",
      projectId: "project-2",
      title: "Duplicate webhook retry increments loyalty points twice on slow 3G",
      severity: "CRITICAL",
      status: "IN_PROGRESS",
      reportedById: "usr-qa-sr-116",
      assignedToId: "usr-it-mid-011",
      createdAt: addSeedDays(-2),
      updatedAt: NOW_ISO,
    },
  ];

  const securityIncidents: SecurityIncidentRecord[] = [
    {
      id: "sec-1",
      incidentCode: "SEC-2026-019",
      title: "Repeated SSH Brute-Force Attempt Blocked on Staging Bastion",
      category: "ACCESS_ANOMALY",
      severity: "MEDIUM",
      status: "CONTAINED",
      commanderId: "usr-sec-tl-112",
      summary: "WAF & Fail2Ban blocked source CIDR automatically; keys rotated.",
      createdAt: addSeedDays(-3),
      updatedAt: addSeedDays(-2),
    },
  ];

  const vulnerabilities: VulnerabilityRecord[] = [
    {
      id: "vul-1",
      cveId: "CVE-2026-21401",
      assetName: "Legacy PDF Renderer Worker Container",
      severity: "HIGH",
      cvssScore: 7.8,
      status: "PATCHING",
      ownerId: "usr-sec-sr-117",
      dueDate: addSeedDays(5),
      createdAt: addSeedDays(-4),
    },
  ];

  const accessReviews: AccessReviewRecord[] = [
    {
      id: "acr-1",
      quarter: "2026-Q4",
      departmentCode: "FINANCE",
      reviewerId: "usr-ciso-103",
      accountsReviewed: 12,
      revocationsTriggered: 1,
      status: "COMPLETED",
      completedAt: addSeedDays(-6),
      createdAt: addSeedDays(-15),
    },
  ];

  const supportTickets: SupportTicketRecord[] = [
    {
      id: "sup-1",
      ticketNumber: "SUP-2026-881",
      customerName: "Meridian Retail Group",
      customerTier: "ENTERPRISE_B2B",
      subject: "SAML Metadata Certificate Expiring in 14 Days",
      priority: "HIGH",
      status: "IN_PROGRESS",
      slaBreached: false,
      assignedToId: "usr-sup-tl-113",
      csatScore: null,
      createdAt: addSeedDays(-1),
      updatedAt: NOW_ISO,
    },
    {
      id: "sup-2",
      ticketNumber: "SUP-2026-879",
      customerName: "Consumer App User #99412",
      customerTier: "PRO_B2C",
      subject: "Invoice GST Receipt Download Not Rendering PDF",
      priority: "MEDIUM",
      status: "RESOLVED",
      slaBreached: false,
      assignedToId: "usr-sup-mid-119",
      csatScore: 5,
      createdAt: addSeedDays(-4),
      updatedAt: addSeedDays(-2),
    },
  ];

  return {
    branches,
    positions,
    holidays,
    approvalWorkflows,
    approvalRequests,
    notifications,
    attendance,
    jobs,
    candidates,
    appraisals,
    grievances,
    policies,
    softwareLicenses,
    meetingRooms,
    roomBookings,
    visitors,
    travelRequests,
    sprints,
    timesheets,
    clients,
    leads,
    proposals,
    vendors,
    purchaseOrders,
    testCases,
    defects,
    securityIncidents,
    vulnerabilities,
    accessReviews,
    supportTickets,
  };
}
