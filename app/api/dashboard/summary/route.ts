import { NextResponse } from "next/server";
import { isApiResponse, requireUser } from "@/lib/api";
import {
  accessReviewsRepo,
  adminAssetsRepo,
  adminTicketsRepo,
  announcementsRepo,
  appraisalsRepo,
  approvalRequestsRepo,
  attendanceRepo,
  auditRepo,
  branchesRepo,
  candidatesRepo,
  clientsRepo,
  complianceRepo,
  defectsRepo,
  departmentBudgetsRepo,
  departmentsRepo,
  financeExpensesRepo,
  financeInvoicesRepo,
  grievancesRepo,
  hrLeavesRepo,
  itIncidentsRepo,
  jobsRepo,
  leadsRepo,
  legalContractsRepo,
  meetingRoomsRepo,
  notificationsRepo,
  payrollRunsRepo,
  positionsRepo,
  projectMembersRepo,
  projectsRepo,
  proposalsRepo,
  purchaseOrdersRepo,
  roomBookingsRepo,
  securityIncidentsRepo,
  softwareLicensesRepo,
  sprintsRepo,
  staffingRequestsRepo,
  supportTicketsRepo,
  tasksRepo,
  teamsRepo,
  testCasesRepo,
  timesheetsRepo,
  travelRequestsRepo,
  usersRepo,
  vendorsRepo,
  visitorsRepo,
  vulnerabilitiesRepo,
} from "@/lib/db/repositories";
import {
  canViewProject,
  controlsDepartment,
  getEmsPersona,
  getRoleRank,
  isAuditor,
  isGlobalController,
} from "@/lib/rbac";

export async function GET() {
  const actor = await requireUser();
  if (isApiResponse(actor)) return actor;

  const persona = getEmsPersona(actor);
  const globalCtrl = isGlobalController(actor);
  const auditor = isAuditor(actor);
  const dept = actor.departmentCode;

  // Common safe personal / public feeds for every authenticated user
  const [
    allProjects,
    allMembers,
    allTasks,
    allTeams,
    allAnnouncements,
    allUsers,
    myNotifications,
    myApprovals,
  ] = await Promise.all([
    projectsRepo.list(),
    projectMembersRepo.listAll(),
    tasksRepo.list(),
    teamsRepo.list(),
    announcementsRepo.list(),
    usersRepo.listActive(),
    notificationsRepo.listForUser(actor.id),
    approvalRequestsRepo.list(),
  ]);

  const userMap = new Map(allUsers.map((u) => [u.id, u]));
  const projectMap = new Map(allProjects.map((p) => [p.id, p]));

  const visibleProjects = allProjects
    .filter((p) => {
      const mIds = allMembers.filter((m) => m.projectId === p.id).map((m) => m.userId);
      if (actor.systemRole === "CXO") {
        return p.departmentCode === dept || controlsDepartment(actor, p.departmentCode);
      }
      return canViewProject(actor, p, mIds);
    })
    .map((p) => ({
      ...p,
      members: allMembers
        .filter((m) => m.projectId === p.id)
        .map((m) => {
          const u = userMap.get(m.userId);
          return {
            id: m.id,
            position: m.position,
            user: u ? { id: u.id, name: u.name, position: u.position, systemRole: u.systemRole } : null,
          };
        }),
      _count: { tasks: allTasks.filter((t) => t.projectId === p.id).length },
    }));

  const visibleTeams = allTeams
    .filter((t) => {
      if (globalCtrl || auditor) return true;
      if (actor.systemRole === "CXO") return t.departmentCode === dept || controlsDepartment(actor, t.departmentCode);
      if (getRoleRank(actor.systemRole) >= getRoleRank("TEAM_LEAD")) return t.departmentCode === dept;
      return t.leadUserId === actor.id || (t.projectId ? allMembers.some((m) => m.projectId === t.projectId && m.userId === actor.id) : false);
    })
    .map((t) => {
      const lead = userMap.get(t.leadUserId);
      const proj = t.projectId ? projectMap.get(t.projectId) : null;
      const members = t.projectId
        ? allMembers
            .filter((m) => m.projectId === t.projectId)
            .map((m) => {
              const u = userMap.get(m.userId);
              return u ? { id: u.id, name: u.name, position: m.position || u.position, systemRole: u.systemRole } : null;
            })
            .filter((x): x is NonNullable<typeof x> => Boolean(x))
        : [];
      return {
        ...t,
        projectTitle: proj?.title ?? null,
        memberCount: members.length,
        lead: lead ? { id: lead.id, name: lead.name, email: lead.email, systemRole: lead.systemRole, position: lead.position } : null,
        members,
      };
    });

  const visibleTasks = allTasks
    .filter((t) => {
      if (globalCtrl || auditor) return true;
      if (getRoleRank(actor.systemRole) >= getRoleRank("TEAM_LEAD")) {
        return t.departmentCode === dept || controlsDepartment(actor, t.departmentCode);
      }
      return t.assignedToId === actor.id || t.createdById === actor.id;
    })
    .map((t) => {
      const assignee = t.assignedToId ? userMap.get(t.assignedToId) : null;
      const proj = projectMap.get(t.projectId);
      return {
        ...t,
        assignedTo: assignee ? { id: assignee.id, name: assignee.name, position: assignee.position } : null,
        project: proj ? { id: proj.id, title: proj.title, departmentCode: proj.departmentCode } : null,
      };
    });

  const visibleAnnouncements = allAnnouncements
    .filter((a) => globalCtrl || auditor || a.departmentCode === "ALL" || a.departmentCode === dept)
    .map((a) => ({
      ...a,
      authorName: userMap.get(a.authorId)?.name ?? "Leadership",
      authorRole: userMap.get(a.authorId)?.systemRole ?? "CEO",
    }));

  const scopedStaff = allUsers
    .filter((u) => {
      if (globalCtrl || auditor) return true;
      return u.departmentCode === dept || controlsDepartment(actor, u.departmentCode);
    })
    .map((u) => ({
      id: u.id,
      employeeId: u.employeeId,
      name: u.name,
      email: u.email,
      systemRole: u.systemRole,
      departmentCode: u.departmentCode,
      position: u.position,
      teamStatus: u.teamStatus,
      availability: u.availability,
    }));

  const pendingApprovals = myApprovals
    .filter((r) => {
      if (globalCtrl || auditor) return true;
      if (r.requestedById === actor.id) return true;
      return r.departmentCode === dept || controlsDepartment(actor, r.departmentCode);
    })
    .slice(0, 12);

  // Domain-specific telemetry loaded ONLY for authorized personas
  const domainMetrics: Record<string, unknown> = {
    unreadNotifications: myNotifications.filter((n) => !n.read).length,
    pendingApprovalCount: pendingApprovals.filter((a) => ["SUBMITTED", "UNDER_REVIEW", "ESCALATED"].includes(a.status)).length,
  };

  if (persona === "SUPER_ADMIN") {
    const [depts, posList, brList, audits, licenses] = await Promise.all([
      departmentsRepo.list(),
      positionsRepo.list(),
      branchesRepo.list(),
      auditRepo.list(12),
      softwareLicensesRepo.list(),
    ]);
    domainMetrics.superAdmin = {
      totalUsers: allUsers.length,
      departmentCount: depts.length,
      activePositions: posList.filter((p) => p.active).length,
      branchCount: brList.filter((b) => b.active).length,
      licenseSeatsUsed: licenses.reduce((s, l) => s + l.usedSeats, 0),
      recentAudits: audits.slice(0, 8),
      departments: depts.map((d) => ({
        ...d,
        employeeCount: allUsers.filter((u) => u.departmentCode === d.code).length,
        projectCount: allProjects.filter((p) => p.departmentCode === d.code).length,
      })),
    };
  }

  if (persona === "CHAIRMAN" || persona === "CEO" || persona === "AUDITOR") {
    const [depts, budgets, invoices, expenses, leads, secInc, compliance, audits] = await Promise.all([
      departmentsRepo.list(),
      departmentBudgetsRepo.list(),
      financeInvoicesRepo.list(),
      financeExpensesRepo.list(),
      leadsRepo.list(),
      securityIncidentsRepo.list(),
      complianceRepo.list(),
      auditRepo.list(10),
    ]);
    domainMetrics.enterpriseOverview = {
      totalRevenueInr: invoices.filter((i) => i.status === "PAID").reduce((s, i) => s + i.amount, 0),
      outstandingInvoicesInr: invoices.filter((i) => i.status !== "PAID").reduce((s, i) => s + i.amount, 0),
      approvedExpenditureInr: expenses.filter((e) => e.status === "APPROVED" || e.status === "PAID").reduce((s, e) => s + e.amount, 0),
      salesPipelineInr: leads.filter((l) => l.stage !== "CLOSED_LOST").reduce((s, l) => s + l.estimatedValueInr, 0),
      openSecurityIncidents: secInc.filter((s) => s.status !== "CLOSED").length,
      complianceAlerts: compliance.filter((c) => c.status !== "COMPLIANT").length,
      departments: depts.map((d) => ({
        ...d,
        employeeCount: allUsers.filter((u) => u.departmentCode === d.code).length,
        projectCount: allProjects.filter((p) => p.departmentCode === d.code).length,
        annualBudgetInr: budgets.find((b) => b.departmentCode === d.code)?.annualBudget ?? 0,
      })),
      recentAudits: audits.slice(0, 6),
    };
  }

  if (persona === "CTO" || (dept === "IT" && getRoleRank(actor.systemRole) >= getRoleRank("MANAGER"))) {
    const [incidents, tickets, assets, licenses] = await Promise.all([
      itIncidentsRepo.list(),
      adminTicketsRepo.list(),
      adminAssetsRepo.list(),
      softwareLicensesRepo.list(),
    ]);
    domainMetrics.it = {
      openIncidents: incidents.filter((i) => i.status !== "RESOLVED").length,
      criticalIncidents: incidents.filter((i) => i.severity === "SEV1" && i.status !== "RESOLVED").length,
      openTickets: tickets.filter((t) => t.status === "OPEN" || t.status === "IN_PROGRESS").length,
      assignedDevices: assets.filter((a) => a.status === "ASSIGNED").length,
      totalDevices: assets.length,
      expiringLicenses: licenses.filter((l) => l.status !== "ACTIVE").length,
      recentIncidents: incidents.slice(0, 4),
    };
  }

  if (persona === "CFO" || (dept === "FINANCE" && getRoleRank(actor.systemRole) >= getRoleRank("SENIOR"))) {
    const [budgets, invoices, expenses, increments, payroll] = await Promise.all([
      departmentBudgetsRepo.list(),
      financeInvoicesRepo.list(),
      financeExpensesRepo.list(),
      salaryIncrementsRepoSafe(),
      payrollRunsRepo.list(),
    ]);
    domainMetrics.finance = {
      totalRevenueInr: invoices.filter((i) => i.status === "PAID").reduce((s, i) => s + i.amount, 0),
      outstandingInvoicesInr: invoices.filter((i) => i.status !== "PAID").reduce((s, i) => s + i.amount, 0),
      pendingExpensesCount: expenses.filter((e) => e.status === "PENDING").length,
      pendingIncrementsCount: increments.filter((i) => i.status === "PENDING").length,
      latestPayrollInr: payroll[0]?.totalMonthlyDisbursement ?? 0,
      totalAnnualBudgetsInr: budgets.reduce((s, b) => s + b.annualBudget, 0),
    };
  }

  if (persona === "CHRO" || (dept === "HR" && getRoleRank(actor.systemRole) >= getRoleRank("SENIOR"))) {
    const [leaves, staffing, jobs, candidates, attendance, appraisals, grievances] = await Promise.all([
      hrLeavesRepo.list(),
      staffingRequestsRepo.list(),
      jobsRepo.list(),
      candidatesRepo.list(),
      attendanceRepo.list(),
      appraisalsRepo.list(),
      grievancesRepo.list(),
    ]);
    domainMetrics.hr = {
      openJobs: jobs.filter((j) => j.status === "OPEN" || j.status === "INTERVIEWING").length,
      activeCandidates: candidates.filter((c) => c.stage !== "REJECTED" && c.stage !== "HIRED").length,
      pendingLeaves: leaves.filter((l) => l.status === "PENDING").length,
      openStaffingRequests: staffing.filter((s) => s.status === "PENDING").length,
      attendancePresentToday: attendance.filter((a) => a.status === "PRESENT" || a.status === "WFH").length,
      pendingAppraisals: appraisals.filter((a) => a.status !== "ACKNOWLEDGED").length,
      openGrievances: grievances.filter((g) => g.status === "OPEN" || g.status === "INVESTIGATING").length,
    };
  }

  if (persona === "CLO" || (dept === "LAW" && getRoleRank(actor.systemRole) >= getRoleRank("SENIOR"))) {
    const [contracts, compliance] = await Promise.all([
      legalContractsRepo.list(),
      complianceRepo.list(),
    ]);
    domainMetrics.law = {
      activeContracts: contracts.length,
      pendingReviewContracts: contracts.filter((c) => c.status !== "SIGNED").length,
      signedContracts: contracts.filter((c) => c.status === "SIGNED").length,
      complianceControls: compliance.length,
      complianceRisks: compliance.filter((c) => c.status !== "COMPLIANT").length,
    };
  }

  if (persona === "CISO" || dept === "SECURITY") {
    const [secInc, vulns, reviews] = await Promise.all([
      securityIncidentsRepo.list(),
      vulnerabilitiesRepo.list(),
      accessReviewsRepo.list(),
    ]);
    domainMetrics.security = {
      openIncidents: secInc.filter((s) => s.status !== "CLOSED").length,
      criticalOrHighVulns: vulns.filter((v) => v.status !== "MITIGATED" && (v.severity === "CRITICAL" || v.severity === "HIGH")).length,
      totalVulns: vulns.length,
      accessReviewsCompleted: reviews.filter((r) => r.status === "COMPLETED").length,
    };
  }

  if (persona === "COO" || dept === "OPERATIONS") {
    const [sprints, timesheets] = await Promise.all([sprintsRepo.list(), timesheetsRepo.list()]);
    domainMetrics.operations = {
      activeSprints: sprints.filter((s) => s.status === "ACTIVE").length,
      completedPoints: sprints.reduce((sum, s) => sum + s.completedPoints, 0),
      plannedPoints: sprints.reduce((sum, s) => sum + s.plannedPoints, 0),
      pendingTimesheets: timesheets.filter((t) => t.status === "SUBMITTED").length,
    };
  }

  if (persona === "CMO" || dept === "SALES") {
    const [clients, leads, proposals] = await Promise.all([
      clientsRepo.list(),
      leadsRepo.list(),
      proposalsRepo.list(),
    ]);
    domainMetrics.sales = {
      activeClients: clients.filter((c) => c.status === "ACTIVE").length,
      totalLeads: leads.length,
      pipelineValueInr: leads.filter((l) => l.stage !== "CLOSED_LOST").reduce((s, l) => s + l.estimatedValueInr, 0),
      pendingProposals: proposals.filter((p) => p.status === "SENT" || p.status === "DRAFT").length,
    };
  }

  if (dept === "PROCUREMENT" || globalCtrl) {
    const [vendors, pos] = await Promise.all([vendorsRepo.list(), purchaseOrdersRepo.list()]);
    domainMetrics.procurement = {
      activeVendors: vendors.filter((v) => v.status === "ACTIVE").length,
      pendingPOs: pos.filter((p) => p.status === "REQUESTED").length,
      totalPoSpendInr: pos.reduce((s, p) => s + p.amountInr, 0),
    };
  }

  if (dept === "QA" || globalCtrl) {
    const [cases, bugs] = await Promise.all([testCasesRepo.list(), defectsRepo.list()]);
    domainMetrics.qa = {
      totalTestCases: cases.length,
      passedTests: cases.filter((c) => c.lastResult === "PASSED").length,
      failedTests: cases.filter((c) => c.lastResult === "FAILED").length,
      openDefects: bugs.filter((b) => b.status !== "CLOSED" && b.status !== "VERIFIED").length,
    };
  }

  if (dept === "SUPPORT" || globalCtrl) {
    const tickets = await supportTicketsRepo.list();
    domainMetrics.support = {
      openTickets: tickets.filter((t) => t.status === "OPEN" || t.status === "IN_PROGRESS").length,
      escalatedTickets: tickets.filter((t) => t.status === "ESCALATED").length,
      slaBreaches: tickets.filter((t) => t.slaBreached).length,
    };
  }

  if (dept === "ADMIN" || globalCtrl) {
    const [rooms, bookings, visitors, travels, assets] = await Promise.all([
      meetingRoomsRepo.list(),
      roomBookingsRepo.list(),
      visitorsRepo.list(),
      travelRequestsRepo.list(),
      adminAssetsRepo.list(),
    ]);
    domainMetrics.adminOps = {
      activeRooms: rooms.filter((r) => r.active).length,
      confirmedBookings: bookings.filter((b) => b.status === "CONFIRMED").length,
      visitorsToday: visitors.length,
      pendingTravel: travels.filter((t) => t.status === "PENDING").length,
      assetsInStock: assets.filter((a) => a.status === "IN_STOCK").length,
    };
  }

  // Personal portal summary for every user (leaves + attendance today + payslip info)
  const [myLeaves, myAttendance, deptBudgets] = await Promise.all([
    hrLeavesRepo.list(),
    attendanceRepo.list(),
    departmentBudgetsRepo.list(),
  ]);

  domainMetrics.personal = {
    myPendingLeaves: myLeaves.filter((l) => l.userId === actor.id && l.status === "PENDING").length,
    myTodayAttendance: myAttendance.find((a) => a.userId === actor.id && a.date === new Date().toISOString().slice(0, 10)) ?? null,
    deptBudgetInr: deptBudgets.find((b) => b.departmentCode === dept)?.annualBudget ?? null,
  };

  return NextResponse.json({
    persona,
    tier:
      globalCtrl || actor.systemRole === "CXO" || actor.systemRole === "AUDITOR"
        ? "EXECUTIVE"
        : getRoleRank(actor.systemRole) >= getRoleRank("TEAM_LEAD")
          ? "MANAGER"
          : "DEVELOPER",
    projects: visibleProjects,
    tasks: visibleTasks,
    teams: visibleTeams,
    employees: scopedStaff,
    announcements: visibleAnnouncements,
    approvals: pendingApprovals,
    domainMetrics,
  });
}

async function salaryIncrementsRepoSafe() {
  const { salaryIncrementsRepo } = await import("@/lib/db/repositories");
  return salaryIncrementsRepo.list();
}
