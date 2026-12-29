import type {
  CommentRecord,
  ItIncidentRecord,
  ProjectMemberRecord,
  ProjectRecord,
  TaskRecord,
  UserRow,
} from "@/lib/org-types";
import { NOW_ISO, addSeedDays } from "./shared";

export function buildItSeedData(rosterUsers: UserRow[]): {
  projects: ProjectRecord[];
  projectMembers: ProjectMemberRecord[];
  tasks: TaskRecord[];
  comments: CommentRecord[];
  itIncidents: ItIncidentRecord[];
} {
  const projects: ProjectRecord[] = [
    {
      id: "project-1",
      title: "B2B Enterprise Multi-Tenant SaaS & Oracle Migration",
      description:
        "Migrate B2B enterprise data repositories to Oracle Autonomous DB Free Tier with tenant-level RBAC.",
      departmentCode: "IT",
      assignedAt: addSeedDays(-6),
      deadline: addSeedDays(14),
      completedAt: null,
      state: "ONGOING",
      health: "On Track",
      progress: 65,
      ownerId: "usr-mohit-it-041",
      deletedAt: null,
      createdAt: NOW_ISO,
      updatedAt: NOW_ISO,
    },
    {
      id: "project-2",
      title: "B2C Consumer App v3 & Growth Funnel",
      description:
        "Launch redesigned B2C mobile & web storefront with instant UPI/card checkout and push notifications.",
      departmentCode: "IT",
      assignedAt: addSeedDays(-3),
      deadline: addSeedDays(10),
      completedAt: null,
      state: "ONGOING",
      health: "At Risk",
      progress: 45,
      ownerId: "usr-it-dir-008",
      deletedAt: null,
      createdAt: NOW_ISO,
      updatedAt: addSeedDays(1),
    },
    {
      id: "project-3",
      title: "B2B/B2C Engineering & Campus Hiring Drive",
      description:
        "Standardize technical interviews, role grading, and onboarding tracks from Intern to Director.",
      departmentCode: "HR",
      assignedAt: addSeedDays(-12),
      deadline: addSeedDays(12),
      completedAt: null,
      state: "ONGOING",
      health: "On Track",
      progress: 70,
      ownerId: "usr-mohit-hr-042",
      deletedAt: null,
      createdAt: NOW_ISO,
      updatedAt: NOW_ISO,
    },
    {
      id: "project-4",
      title: "B2B MSA Automation & B2C DPDP/GDPR Compliance",
      description:
        "Automate enterprise B2B contract redlines and publish B2C consumer data-deletion & consent workflows.",
      departmentCode: "LAW",
      assignedAt: addSeedDays(-8),
      deadline: addSeedDays(16),
      completedAt: null,
      state: "ONGOING",
      health: "On Track",
      progress: 55,
      ownerId: "usr-mohit-law-043",
      deletedAt: null,
      createdAt: NOW_ISO,
      updatedAt: NOW_ISO,
    },
    {
      id: "project-5",
      title: "B2B ARR Billing & B2C Subscription Reconciliation",
      description:
        "Unify enterprise B2B annual invoicing with high-volume B2C consumer payment gateway settlements.",
      departmentCode: "FINANCE",
      assignedAt: addSeedDays(-5),
      deadline: addSeedDays(18),
      completedAt: null,
      state: "PLANNING",
      health: "On Track",
      progress: 25,
      ownerId: "usr-mohit-fin-044",
      deletedAt: null,
      createdAt: NOW_ISO,
      updatedAt: NOW_ISO,
    },
    {
      id: "project-6",
      title: "Zero-Trust Corporate HQ & Vendor Governance",
      description:
        "Standardize physical badge access, laptop MDM provisioning, and SaaS vendor renewals across all offices.",
      departmentCode: "ADMIN",
      assignedAt: addSeedDays(-9),
      deadline: addSeedDays(20),
      completedAt: null,
      state: "ONGOING",
      health: "On Track",
      progress: 60,
      ownerId: "usr-admin-001",
      deletedAt: null,
      createdAt: NOW_ISO,
      updatedAt: NOW_ISO,
    },
    {
      id: "project-7",
      title: "SOC2 Type II & ISO 27001 Certification",
      description:
        "Completed cross-functional security & compliance audit for B2B enterprise customers.",
      departmentCode: "IT",
      assignedAt: addSeedDays(-45),
      deadline: addSeedDays(-5),
      completedAt: addSeedDays(-6),
      state: "COMPLETED",
      health: "Completed",
      progress: 100,
      ownerId: "usr-cto-003",
      deletedAt: null,
      createdAt: addSeedDays(-45),
      updatedAt: addSeedDays(-6),
    },
    {
      id: "project-8",
      title: "Multi-Region OCI & Oracle High-Availability Cluster",
      description:
        "Active-active Kubernetes workloads paired with Oracle Autonomous DB failover and observability.",
      departmentCode: "IT",
      assignedAt: addSeedDays(-10),
      deadline: addSeedDays(22),
      completedAt: null,
      state: "ONGOING",
      health: "On Track",
      progress: 50,
      ownerId: "usr-it-mgr-009",
      deletedAt: null,
      createdAt: NOW_ISO,
      updatedAt: NOW_ISO,
    },
    {
      id: "project-9",
      title: "B2B/B2C Zero-Trust AppSec & E2E Automation Suite",
      description:
        "Continuous regression, API RBAC penetration checks, and OWASP hardening across release trains.",
      departmentCode: "IT",
      assignedAt: addSeedDays(-7),
      deadline: addSeedDays(15),
      completedAt: null,
      state: "ONGOING",
      health: "On Track",
      progress: 72,
      ownerId: "usr-it-sr-012",
      deletedAt: null,
      createdAt: NOW_ISO,
      updatedAt: NOW_ISO,
    },
    {
      id: "project-10",
      title: "Enterprise Telemetry & B2C Personalization Engine",
      description:
        "Streaming BI analytics, customer churn scoring, and UI design system unification.",
      departmentCode: "IT",
      assignedAt: addSeedDays(-4),
      deadline: addSeedDays(25),
      completedAt: null,
      state: "PLANNING",
      health: "On Track",
      progress: 30,
      ownerId: "usr-it-dir-008",
      deletedAt: null,
      createdAt: NOW_ISO,
      updatedAt: NOW_ISO,
    },
  ];

  const baseMembers: ProjectMemberRecord[] = [
    // Mohit active across all 5 department flagship teams + core leadership
    { id: "pm-1", projectId: "project-1", userId: "usr-cto-003", role: "CXO", position: "CTO Sponsor", createdAt: NOW_ISO },
    { id: "pm-1b", projectId: "project-1", userId: "usr-mohit-it-041", role: "CXO", position: "IT Executive Lead (Mohit)", createdAt: NOW_ISO },
    { id: "pm-2", projectId: "project-1", userId: "usr-it-mgr-009", role: "MANAGER", position: "Oracle DBA Lead", createdAt: NOW_ISO },
    { id: "pm-3", projectId: "project-1", userId: "usr-it-sr-011", role: "SENIOR", position: "B2B Architect", createdAt: NOW_ISO },
    { id: "pm-4", projectId: "project-1", userId: "usr-it-mid-013", role: "MID", position: "B2B API Engineer", createdAt: NOW_ISO },
    { id: "pm-5", projectId: "project-1", userId: "usr-it-int-016", role: "INTERN", position: "Engineering Intern", createdAt: NOW_ISO },

    { id: "pm-6", projectId: "project-2", userId: "usr-it-dir-008", role: "SENIOR_MANAGER", position: "Senior Engineering Manager", createdAt: NOW_ISO },
    { id: "pm-7", projectId: "project-2", userId: "usr-it-mgr-010", role: "MANAGER", position: "B2C App Manager", createdAt: NOW_ISO },
    { id: "pm-8", projectId: "project-2", userId: "usr-it-sr-012", role: "SENIOR", position: "B2C Tech Lead", createdAt: NOW_ISO },

    { id: "pm-11", projectId: "project-3", userId: "usr-chro-004", role: "CXO", position: "CHRO Sponsor", createdAt: NOW_ISO },
    { id: "pm-11b", projectId: "project-3", userId: "usr-mohit-hr-042", role: "CXO", position: "HR Executive Lead (Mohit)", createdAt: NOW_ISO },
    { id: "pm-12", projectId: "project-3", userId: "usr-hr-dir-017", role: "DIRECTOR", position: "People Ops Director", createdAt: NOW_ISO },
    { id: "pm-13", projectId: "project-3", userId: "usr-hr-sr-019", role: "SENIOR", position: "Senior HRBP", createdAt: NOW_ISO },
    { id: "pm-14", projectId: "project-3", userId: "usr-hr-jr-021", role: "JUNIOR", position: "HR Coordinator", createdAt: NOW_ISO },
    { id: "pm-15", projectId: "project-3", userId: "usr-hr-int-022", role: "INTERN", position: "HR Intern", createdAt: NOW_ISO },

    { id: "pm-16", projectId: "project-4", userId: "usr-clo-005", role: "CXO", position: "CLO Sponsor", createdAt: NOW_ISO },
    { id: "pm-16b", projectId: "project-4", userId: "usr-mohit-law-043", role: "CXO", position: "Legal Executive Lead (Mohit)", createdAt: NOW_ISO },
    { id: "pm-17", projectId: "project-4", userId: "usr-law-mgr-024", role: "MANAGER", position: "B2B Contracts Lead", createdAt: NOW_ISO },
    { id: "pm-18", projectId: "project-4", userId: "usr-law-sr-025", role: "SENIOR", position: "B2C Privacy Counsel", createdAt: NOW_ISO },
    { id: "pm-19", projectId: "project-4", userId: "usr-law-jr-027", role: "JUNIOR", position: "Junior Paralegal", createdAt: NOW_ISO },
    { id: "pm-20", projectId: "project-4", userId: "usr-law-int-028", role: "INTERN", position: "Legal Intern", createdAt: NOW_ISO },

    { id: "pm-21", projectId: "project-5", userId: "usr-cfo-006", role: "CXO", position: "CFO Sponsor", createdAt: NOW_ISO },
    { id: "pm-21b", projectId: "project-5", userId: "usr-mohit-fin-044", role: "CXO", position: "Finance Executive Lead (Mohit)", createdAt: NOW_ISO },
    { id: "pm-22", projectId: "project-5", userId: "usr-fin-mgr-030", role: "MANAGER", position: "Revenue & Payments Lead", createdAt: NOW_ISO },
    { id: "pm-23", projectId: "project-5", userId: "usr-fin-sr-031", role: "SENIOR", position: "Senior FP&A Analyst", createdAt: NOW_ISO },
    { id: "pm-24", projectId: "project-5", userId: "usr-fin-jr-033", role: "JUNIOR", position: "Junior Accountant", createdAt: NOW_ISO },
    { id: "pm-25", projectId: "project-5", userId: "usr-fin-int-034", role: "INTERN", position: "Finance Intern", createdAt: NOW_ISO },

    { id: "pm-26a", projectId: "project-6", userId: "usr-admin-001", role: "ADMIN", position: "Principal Platform & Admin Head (Mohit)", createdAt: NOW_ISO },
    { id: "pm-26", projectId: "project-6", userId: "usr-cao-007", role: "CXO", position: "CAO Sponsor", createdAt: NOW_ISO },
    { id: "pm-27", projectId: "project-6", userId: "usr-adm-mgr-036", role: "MANAGER", position: "Procurement Manager", createdAt: NOW_ISO },
    { id: "pm-28", projectId: "project-6", userId: "usr-adm-sr-037", role: "SENIOR", position: "IT Assets Lead", createdAt: NOW_ISO },
    { id: "pm-29", projectId: "project-6", userId: "usr-adm-jr-039", role: "JUNIOR", position: "Junior Admin Exec", createdAt: NOW_ISO },
    { id: "pm-30", projectId: "project-6", userId: "usr-adm-int-040", role: "INTERN", position: "Admin Intern", createdAt: NOW_ISO },
  ];

  // Auto-assign ~75% of extra employees (EMP-045 .. EMP-100) into teams while keeping ~18 on available bench (teamStatus: null)
  const assignedSet = new Set(baseMembers.map((m) => m.userId));
  const extraMembers: ProjectMemberRecord[] = [];
  let itBucket = 0;

  for (const user of rosterUsers) {
    if (assignedSet.has(user.id) || user.id === "usr-ceo-002" || user.id === "usr-it-mid-014") {
      continue;
    }
    const num = Number.parseInt(user.employeeId.replace("EMP-", ""), 10) || 0;
    // Keep roughly every 4th extra employee unassigned on the bench (teamStatus: null)
    if (num >= 45 && num % 4 === 0) {
      continue;
    }
    let projectId = "project-6";
    if (user.departmentCode === "IT") {
      const itProjects = ["project-1", "project-2", "project-8", "project-9", "project-10"];
      projectId = itProjects[itBucket % itProjects.length];
      itBucket += 1;
    } else if (user.departmentCode === "HR") {
      projectId = "project-3";
    } else if (user.departmentCode === "LAW") {
      projectId = "project-4";
    } else if (user.departmentCode === "FINANCE") {
      projectId = "project-5";
    } else {
      projectId = "project-6";
    }

    assignedSet.add(user.id);
    extraMembers.push({
      id: `pm-auto-${user.employeeId.toLowerCase()}`,
      projectId,
      userId: user.id,
      role: user.systemRole,
      position: user.position,
      createdAt: NOW_ISO,
    });
  }

  const projectMembers = [...baseMembers, ...extraMembers];

  const tasks: TaskRecord[] = [
    { id: "task-1", title: "Provision Oracle 23ai Free Tier tablespaces & wallet", description: "Validate oracle/schema.sql against Autonomous DB Free Tier.", status: "COMPLETED", priority: "HIGH", dueDate: addSeedDays(1), completedAt: addSeedDays(-1), order: 0, assignedToId: "usr-it-mgr-009", createdById: "usr-cto-003", projectId: "project-1", departmentCode: "IT", deletedAt: null, createdAt: NOW_ISO, updatedAt: NOW_ISO },
    { id: "task-2", title: "Implement B2B tenant isolation middleware", description: "Ensure B2B enterprise workspaces enforce department & org boundaries.", status: "IN_PROGRESS", priority: "HIGH", dueDate: addSeedDays(4), completedAt: null, order: 1, assignedToId: "usr-it-sr-011", createdById: "usr-cto-003", projectId: "project-1", departmentCode: "IT", deletedAt: null, createdAt: NOW_ISO, updatedAt: NOW_ISO },
    { id: "task-3", title: "Write API smoke test script for /data store", description: "Verify CRUD endpoints for IT B2B projects.", status: "REVIEW", priority: "MEDIUM", dueDate: addSeedDays(6), completedAt: null, order: 2, assignedToId: "usr-it-int-016", createdById: "usr-it-sr-011", projectId: "project-1", departmentCode: "IT", deletedAt: null, createdAt: NOW_ISO, updatedAt: NOW_ISO },
    { id: "task-3b", title: "Build MERN tenant role audit filter", description: "SDE-2 submission awaiting Manager verification.", status: "REVIEW", priority: "HIGH", dueDate: addSeedDays(3), completedAt: null, order: 3, assignedToId: "usr-it-mid-013", createdById: "usr-it-mgr-009", projectId: "project-1", departmentCode: "IT", deletedAt: null, createdAt: NOW_ISO, updatedAt: NOW_ISO },
    { id: "task-3c", title: "Implement JWT session refresh middleware", description: "B2B API authentication hardening.", status: "TODO", priority: "URGENT", dueDate: addSeedDays(2), completedAt: null, order: 4, assignedToId: "usr-it-jr-015", createdById: "usr-it-mgr-009", projectId: "project-1", departmentCode: "IT", deletedAt: null, createdAt: NOW_ISO, updatedAt: NOW_ISO },
    { id: "task-4", title: "Optimize B2C mobile checkout latency under 200ms", description: "Profile B2C consumer app payment callback flow.", status: "REVIEW", priority: "URGENT", dueDate: addSeedDays(2), completedAt: null, order: 0, assignedToId: "usr-it-sr-012", createdById: "usr-it-dir-008", projectId: "project-2", departmentCode: "IT", deletedAt: null, createdAt: NOW_ISO, updatedAt: NOW_ISO },
    { id: "task-5", title: "Build B2C onboarding carousel screens", description: "Implement responsive screens for new consumer signups.", status: "COMPLETED", priority: "MEDIUM", dueDate: addSeedDays(-2), completedAt: addSeedDays(-2), order: 1, assignedToId: "usr-it-mid-014", createdById: "usr-it-mgr-010", projectId: "project-7", departmentCode: "IT", deletedAt: null, createdAt: addSeedDays(-20), updatedAt: addSeedDays(-6) },
    { id: "task-6", title: "Publish FY26 compensation bands across all 5 departments", description: "Align Intern through Director salary bands with CFO approval.", status: "IN_PROGRESS", priority: "HIGH", dueDate: addSeedDays(7), completedAt: null, order: 0, assignedToId: "usr-hr-sr-019", createdById: "usr-chro-004", projectId: "project-3", departmentCode: "HR", deletedAt: null, createdAt: NOW_ISO, updatedAt: NOW_ISO },
    { id: "task-7", title: "Audit B2B Enterprise MSA indemnification clauses", description: "Standardize SLA credits and liability caps for Tier-1 B2B clients.", status: "IN_PROGRESS", priority: "HIGH", dueDate: addSeedDays(6), completedAt: null, order: 0, assignedToId: "usr-law-mgr-024", createdById: "usr-clo-005", projectId: "project-4", departmentCode: "LAW", deletedAt: null, createdAt: NOW_ISO, updatedAt: NOW_ISO },
    { id: "task-8", title: "Update B2C consumer privacy notice for DPDP Act", description: "Review consent screens with B2C engineering lead.", status: "TODO", priority: "MEDIUM", dueDate: addSeedDays(9), completedAt: null, order: 1, assignedToId: "usr-law-sr-025", createdById: "usr-clo-005", projectId: "project-4", departmentCode: "LAW", deletedAt: null, createdAt: NOW_ISO, updatedAt: NOW_ISO },
    { id: "task-9", title: "Reconcile Q2 B2B ARR & B2C Stripe/UPI settlements", description: "Prepare consolidated revenue report for CFO & CEO.", status: "IN_PROGRESS", priority: "HIGH", dueDate: addSeedDays(8), completedAt: null, order: 0, assignedToId: "usr-fin-sr-031", createdById: "usr-cfo-006", projectId: "project-5", departmentCode: "FINANCE", deletedAt: null, createdAt: NOW_ISO, updatedAt: NOW_ISO },
    { id: "task-10", title: "Renew cloud & SaaS vendor contracts for Q3", description: "Consolidate seat licenses across IT, HR, Law, and Finance.", status: "IN_PROGRESS", priority: "MEDIUM", dueDate: addSeedDays(11), completedAt: null, order: 0, assignedToId: "usr-adm-mgr-036", createdById: "usr-cao-007", projectId: "project-6", departmentCode: "ADMIN", deletedAt: null, createdAt: NOW_ISO, updatedAt: NOW_ISO },
  ];

  const comments: CommentRecord[] = [
    { id: "comment-1", body: "Oracle 23ai Free Tier DDL validated for all 5 departments.", taskId: "task-1", userId: "usr-it-mgr-009", deletedAt: null, createdAt: NOW_ISO, updatedAt: NOW_ISO },
    { id: "comment-2", body: "B2B MSA template signed off by CLO — ready for Legal Manager rollout.", taskId: "task-7", userId: "usr-clo-005", deletedAt: null, createdAt: NOW_ISO, updatedAt: NOW_ISO },
  ];

  const itIncidents: ItIncidentRecord[] = [
    {
      id: "incd-1",
      incidentNumber: "INC-2026-012",
      title: "B2C UPI Webhook Latency Spike (>1.8s p95)",
      severity: "SEV2",
      status: "MITIGATED",
      serviceArea: "B2C_APP",
      projectId: "project-2",
      commanderId: "usr-it-sr-012",
      reportedById: "usr-it-mgr-010",
      summary: "Connection pool tuned and circuit breaker enabled; monitoring checkout p95.",
      resolvedAt: null,
      createdAt: addSeedDays(-1),
      updatedAt: NOW_ISO,
    },
    {
      id: "incd-2",
      incidentNumber: "INC-2026-011",
      title: "Oracle Dev Wallet TLS Certificate Rotation",
      severity: "SEV3",
      status: "RESOLVED",
      serviceArea: "ORACLE_DB",
      projectId: "project-1",
      commanderId: "usr-it-mgr-009",
      reportedById: "usr-it-mgr-009",
      summary: "Rotated mTLS wallet cleanly with zero downtime across staging pods.",
      resolvedAt: addSeedDays(-3),
      createdAt: addSeedDays(-4),
      updatedAt: addSeedDays(-3),
    },
  ];

  return { projects, projectMembers, tasks, comments, itIncidents };
}
