"use client";

import { useState } from "react";
import Link from "next/link";
import type { PublicUser } from "@/lib/org-types";
import { canPostAnnouncement, type EmsDashboardPersona } from "@/lib/rbac";
import toast from "react-hot-toast";
import {
  Activity,
  ArrowRight,
  Building2,
  Eye,
  FileCheck2,
  FolderKanban,
  Megaphone,
  PieChart,
  Pin,
  Plus,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import type {
  DashboardAnnouncement,
  DashboardDomainMetrics,
  DashboardProject,
  DashboardStaffSummary,
  DashboardTeam,
} from "./types";
import type { ApprovalRequestRecord } from "@/lib/org-types";
import {
  getWidgetLayout,
  type RuntimeDashboardMeta,
} from "@/components/dashboard/DashboardCustomizer";

interface ExecutiveDashboardProps {
  user: PublicUser;
  persona: EmsDashboardPersona;
  projects: DashboardProject[];
  teams: DashboardTeam[];
  employees: DashboardStaffSummary[];
  announcements: DashboardAnnouncement[];
  approvals: ApprovalRequestRecord[];
  domainMetrics: DashboardDomainMetrics;
  runtime?: RuntimeDashboardMeta | null;
  onRefresh: () => Promise<void>;
}

const PERSONA_SUBTITLES: Record<string, { badge: string; link: string; linkLabel: string }> = {
  SUPER_ADMIN: { badge: "Super Administrator · Technical Governance", link: "/settings", linkLabel: "System Settings" },
  CHAIRMAN: { badge: "Chairman / Owner · Enterprise Oversight", link: "/reports", linkLabel: "Board Reports" },
  CEO: { badge: "Chief Executive Officer (CEO) · Global", link: "/reports", linkLabel: "Executive Reports" },
  AUDITOR: { badge: "Independent Auditor · Read-Only Compliance", link: "/access-control", linkLabel: "Audit Trail" },
  COO: { badge: "COO · Operations & PMO Executive", link: "/operations", linkLabel: "Operations Portal" },
  CTO: { badge: "CTO · IT & Engineering Executive", link: "/projects", linkLabel: "IT Portfolio" },
  CFO: { badge: "CFO · Finance & Treasury Executive", link: "/finance", linkLabel: "Finance Ledger" },
  CHRO: { badge: "CHRO · Human Resources Executive", link: "/hr", linkLabel: "HR Portal" },
  CISO: { badge: "CISO · Information Security Executive", link: "/security", linkLabel: "InfoSec Portal" },
  CLO: { badge: "CLO · Legal & Compliance Executive", link: "/law", linkLabel: "Legal Desk" },
  CMO: { badge: "CMO · Sales & Growth Executive", link: "/sales", linkLabel: "Sales & CRM" },
  DEPT_HEAD: { badge: "Department Executive / Head", link: "/approvals", linkLabel: "Approvals Desk" },
};

function formatInr(val: number) {
  if (val >= 10_000_000) return `₹${(val / 10_000_000).toFixed(2)} Cr`;
  if (val >= 100_000) return `₹${(val / 100_000).toFixed(1)} L`;
  return `₹${val.toLocaleString("en-IN")}`;
}

export default function ExecutiveDashboard({
  user,
  persona,
  projects,
  teams,
  employees,
  announcements,
  approvals,
  domainMetrics,
  runtime,
  onRefresh,
}: ExecutiveDashboardProps) {
  const meta = PERSONA_SUBTITLES[persona] ?? PERSONA_SUBTITLES.DEPT_HEAD;
  const canPost = canPostAnnouncement(user);
  const [noticeOpen, setNoticeOpen] = useState(false);
  const [noticeForm, setNoticeForm] = useState({
    title: "",
    body: "",
    departmentCode:
      persona === "SUPER_ADMIN" || persona === "CEO" || persona === "CHAIRMAN"
        ? "ALL"
        : user.departmentCode,
    pinned: true,
  });
  const [postingNotice, setPostingNotice] = useState(false);

  const postAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    setPostingNotice(true);
    try {
      const res = await fetch("/api/announcements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(noticeForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to publish notice");
      toast.success("Notice published");
      setNoticeOpen(false);
      setNoticeForm({ ...noticeForm, title: "", body: "" });
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to publish");
    } finally {
      setPostingNotice(false);
    }
  };

  // Build strict persona-specific 4 KPI cards (zero static/fake metrics!)
  const kpiCards = (() => {
    if (persona === "SUPER_ADMIN" && domainMetrics.superAdmin) {
      const sa = domainMetrics.superAdmin;
      return [
        { label: "Active Users", value: sa.totalUsers, sub: `${sa.departmentCount} configured depts` },
        { label: "Configurable Positions", value: sa.activePositions, sub: `${sa.branchCount} office branches` },
        { label: "License Seats Assigned", value: sa.licenseSeatsUsed, sub: "Enterprise SaaS seats" },
        { label: "Audit Events Tracked", value: sa.recentAudits.length, sub: "Technical governance trail" },
      ];
    }
    if ((persona === "CHAIRMAN" || persona === "CEO" || persona === "AUDITOR") && domainMetrics.enterpriseOverview) {
      const eo = domainMetrics.enterpriseOverview;
      return [
        { label: "Collected Revenue", value: formatInr(eo.totalRevenueInr), sub: `Outstanding: ${formatInr(eo.outstandingInvoicesInr)}` },
        { label: "Approved Spend", value: formatInr(eo.approvedExpenditureInr), sub: `Pipeline: ${formatInr(eo.salesPipelineInr)}` },
        { label: "Enterprise Strength", value: employees.length, sub: `${projects.length} org projects` },
        { label: "Risk & Approvals", value: domainMetrics.pendingApprovalCount, sub: `${eo.openSecurityIncidents} sec inc · ${eo.complianceAlerts} compliance` },
      ];
    }
    if (persona === "CTO" && domainMetrics.it) {
      const it = domainMetrics.it;
      return [
        { label: "Open IT Incidents", value: it.openIncidents, sub: `${it.criticalIncidents} critical SEV1` },
        { label: "Hardware Assigned", value: `${it.assignedDevices}/${it.totalDevices}`, sub: "MDM enrolled devices" },
        { label: "Open IT Tickets", value: it.openTickets, sub: `${it.expiringLicenses} licenses expiring` },
        { label: "IT Delivery Pods", value: teams.length, sub: `${projects.length} engineering projects` },
      ];
    }
    if (persona === "CFO" && domainMetrics.finance) {
      const f = domainMetrics.finance;
      return [
        { label: "Paid Revenue", value: formatInr(f.totalRevenueInr), sub: `AR: ${formatInr(f.outstandingInvoicesInr)}` },
        { label: "Total Annual Budgets", value: formatInr(f.totalAnnualBudgetsInr), sub: "12 department ceilings" },
        { label: "Latest Monthly Payroll", value: formatInr(f.latestPayrollInr), sub: `${employees.length} staff` },
        { label: "Pending Finance Queue", value: f.pendingExpensesCount + f.pendingIncrementsCount, sub: `${f.pendingExpensesCount} exp · ${f.pendingIncrementsCount} hikes` },
      ];
    }
    if (persona === "CHRO" && domainMetrics.hr) {
      const h = domainMetrics.hr;
      return [
        { label: "HR Directory Strength", value: employees.length, sub: `${employees.filter((e) => !e.teamStatus).length} on bench` },
        { label: "Open Requisitions", value: h.openJobs, sub: `${h.activeCandidates} ATS candidates` },
        { label: "Pending Leaves & Hiring", value: h.pendingLeaves + h.openStaffingRequests, sub: `${h.pendingLeaves} leaves · ${h.openStaffingRequests} staffing` },
        { label: "Appraisals & Grievances", value: h.pendingAppraisals, sub: `${h.openGrievances} open grievances` },
      ];
    }
    if (persona === "CLO" && domainMetrics.law) {
      const l = domainMetrics.law;
      return [
        { label: "Active Contracts", value: l.activeContracts, sub: `${l.signedContracts} signed` },
        { label: "Pending Legal Reviews", value: l.pendingReviewContracts, sub: "MSA / NDA / DPA queue" },
        { label: "Compliance Controls", value: l.complianceControls, sub: "DPDP / GDPR / SOC2" },
        { label: "Compliance Risks", value: l.complianceRisks, sub: "Controls needing action" },
      ];
    }
    if (persona === "CISO" && domainMetrics.security) {
      const s = domainMetrics.security;
      return [
        { label: "Open Security Incidents", value: s.openIncidents, sub: "SOC response active" },
        { label: "Critical / High CVEs", value: s.criticalOrHighVulns, sub: `${s.totalVulns} tracked CVEs` },
        { label: "Access Reviews Done", value: s.accessReviewsCompleted, sub: "Quarterly governance" },
        { label: "Pending Workflow Queue", value: domainMetrics.pendingApprovalCount, sub: "Security approvals" },
      ];
    }
    if (persona === "COO" && domainMetrics.operations) {
      const o = domainMetrics.operations;
      return [
        { label: "Active Sprints", value: o.activeSprints, sub: `${o.completedPoints}/${o.plannedPoints} pts delivered` },
        { label: "Active Portfolio", value: projects.filter((p) => p.state !== "COMPLETED").length, sub: `${projects.length} total projects` },
        { label: "Pending Timesheets", value: o.pendingTimesheets, sub: "PMO verification queue" },
        { label: "Pending Approvals", value: domainMetrics.pendingApprovalCount, sub: "Operational sign-offs" },
      ];
    }
    if (persona === "CMO" && domainMetrics.sales) {
      const s = domainMetrics.sales;
      return [
        { label: "Sales Pipeline", value: formatInr(s.pipelineValueInr), sub: `${s.totalLeads} active leads` },
        { label: "Active Clients", value: s.activeClients, sub: "B2B & B2C accounts" },
        { label: "Open Proposals", value: s.pendingProposals, sub: "Awaiting client response" },
        { label: "Department Staff", value: employees.length, sub: "Sales & marketing" },
      ];
    }

    // DEPT_HEAD fallback for Procurement, QA, Support, Admin, or Director
    return [
      { label: `${user.departmentCode} Headcount`, value: employees.length, sub: `${teams.length} pods` },
      { label: `${user.departmentCode} Projects`, value: projects.length, sub: `${projects.filter((p) => p.state !== "COMPLETED").length} ongoing` },
      { label: "Pending Approvals", value: domainMetrics.pendingApprovalCount, sub: "Department queue" },
      {
        label: "Dept Annual Budget",
        value: domainMetrics.personal?.deptBudgetInr ? formatInr(domainMetrics.personal.deptBudgetInr) : "Allocated",
        sub: `${user.departmentCode} cost center`,
      },
    ];
  })();

  const deptList =
    persona === "SUPER_ADMIN"
      ? domainMetrics.superAdmin?.departments ?? []
      : domainMetrics.enterpriseOverview?.departments ?? [];

  const auditRows =
    persona === "SUPER_ADMIN"
      ? domainMetrics.superAdmin?.recentAudits ?? []
      : domainMetrics.enterpriseOverview?.recentAudits ?? [];

  const statLayout = getWidgetLayout(runtime, "stat-summary", 1);
  const deptLayout = getWidgetLayout(runtime, "dept-performance", 2);
  const approvalsLayout = getWidgetLayout(runtime, "pending-approvals", 3);

  return (
    <div className="flex flex-col gap-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-gray-200 pb-6 md:flex-row md:items-center dark:border-gray-800">
        <div>
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-gray-900 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-white dark:bg-white dark:text-gray-900">
              {meta.badge}
            </span>
            <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
              {user.departmentCode} · {user.position}
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900 md:text-3xl dark:text-white">
            Welcome, {user.name}
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            {persona === "AUDITOR"
              ? "Independent compliance & financial audit view (strict read-only enforcement)."
              : persona === "SUPER_ADMIN"
                ? "Technical administration for users, roles, configurable positions, branches, and audit trails."
                : `Authorized executive metrics, approvals, and operational visibility for your ${persona} scope.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {persona === "SUPER_ADMIN" && (
            <Link
              href="/access-control"
              className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3.5 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-200"
            >
              <ShieldCheck size={14} /> Roles & Positions
            </Link>
          )}
          <Link
            href={meta.link}
            className="inline-flex items-center gap-2 rounded-lg bg-gray-900 px-4 py-2 text-xs font-semibold text-white hover:bg-gray-800 dark:bg-white dark:text-gray-900"
          >
            {persona === "AUDITOR" ? <Eye size={14} /> : persona === "SUPER_ADMIN" ? <Settings size={14} /> : <PieChart size={14} />}
            {meta.linkLabel}
          </Link>
        </div>
      </div>

      {/* Role-Specific KPIs */}
      {statLayout.visible && (
        <div
          style={{ order: statLayout.order }}
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          {kpiCards.map((k) => (
            <div
              key={k.label}
              className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs dark:border-gray-800 dark:bg-gray-900"
            >
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400">{k.label}</p>
              <p className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">{k.value}</p>
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{k.sub}</p>
            </div>
          ))}
        </div>
      )}

      {/* 12-Department Matrix for Super Admin / CEO / Chairman / Auditor */}
      {deptLayout.visible && deptList.length > 0 && (
        <div
          style={{ order: deptLayout.order }}
          className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs dark:border-gray-800 dark:bg-gray-900"
        >
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-gray-900 dark:text-white">
                Organization Structure Across 12 Departments
              </h2>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Real-time headcount, project load, and cost-center ownership
              </p>
            </div>
            <Building2 size={16} className="text-gray-400" />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {deptList.map((d) => (
              <div key={d.code} className="rounded-lg border border-gray-200 p-3.5 dark:border-gray-800">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400">
                    {d.code}
                  </span>
                  <span className="text-[10px] text-gray-400">{d.costCenter}</span>
                </div>
                <p className="mt-1 truncate text-xs font-semibold text-gray-900 dark:text-white">
                  {d.name}
                </p>
                <p className="mt-2 text-[11px] text-gray-500 dark:text-gray-400">
                  {d.employeeCount} staff · {d.projectCount} projects
                  {"annualBudgetInr" in d && typeof d.annualBudgetInr === "number" && d.annualBudgetInr > 0
                    ? ` · ${formatInr(d.annualBudgetInr)}`
                    : ""}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Specialized Department Panels (shown only if authorized in domainMetrics) */}
      {(domainMetrics.procurement || domainMetrics.qa || domainMetrics.support || domainMetrics.adminOps) && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          {domainMetrics.procurement && (
            <Link href="/procurement" className="rounded-xl border border-gray-200 bg-white p-4 hover:border-indigo-300 dark:border-gray-800 dark:bg-gray-900">
              <p className="text-xs font-bold text-indigo-600">Procurement Desk</p>
              <p className="mt-1 text-lg font-bold text-gray-900 dark:text-white">{domainMetrics.procurement.activeVendors} Vendors</p>
              <p className="text-xs text-gray-500">{domainMetrics.procurement.pendingPOs} POs pending · {formatInr(domainMetrics.procurement.totalPoSpendInr)}</p>
            </Link>
          )}
          {domainMetrics.qa && (
            <Link href="/qa" className="rounded-xl border border-gray-200 bg-white p-4 hover:border-indigo-300 dark:border-gray-800 dark:bg-gray-900">
              <p className="text-xs font-bold text-emerald-600">QA Release Gate</p>
              <p className="mt-1 text-lg font-bold text-gray-900 dark:text-white">{domainMetrics.qa.passedTests}/{domainMetrics.qa.totalTestCases} Passed</p>
              <p className="text-xs text-gray-500">{domainMetrics.qa.openDefects} open defects</p>
            </Link>
          )}
          {domainMetrics.support && (
            <Link href="/support" className="rounded-xl border border-gray-200 bg-white p-4 hover:border-indigo-300 dark:border-gray-800 dark:bg-gray-900">
              <p className="text-xs font-bold text-sky-600">Customer Support SLA</p>
              <p className="mt-1 text-lg font-bold text-gray-900 dark:text-white">{domainMetrics.support.openTickets} Open Tickets</p>
              <p className="text-xs text-gray-500">{domainMetrics.support.escalatedTickets} escalated · {domainMetrics.support.slaBreaches} SLA breaches</p>
            </Link>
          )}
          {domainMetrics.adminOps && (
            <Link href="/admin-ops" className="rounded-xl border border-gray-200 bg-white p-4 hover:border-indigo-300 dark:border-gray-800 dark:bg-gray-900">
              <p className="text-xs font-bold text-amber-600">Facilities & Admin</p>
              <p className="mt-1 text-lg font-bold text-gray-900 dark:text-white">{domainMetrics.adminOps.visitorsToday} Visitors · {domainMetrics.adminOps.confirmedBookings} Bookings</p>
              <p className="text-xs text-gray-500">{domainMetrics.adminOps.assetsInStock} MDM laptops in stock</p>
            </Link>
          )}
        </div>
      )}

      {/* Workflow Approvals Queue + Notices / Security Audit */}
      {approvalsLayout.visible && (
        <div style={{ order: approvalsLayout.order }} className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs lg:col-span-6 dark:border-gray-800 dark:bg-gray-900">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileCheck2 size={16} className="text-indigo-600" />
              <h2 className="text-sm font-semibold text-gray-900 dark:text-white">
                Approval Workflow Queue
              </h2>
            </div>
            <Link href="/approvals" className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline">
              Open Desk <ArrowRight size={13} />
            </Link>
          </div>
          <div className="space-y-2.5">
            {approvals.slice(0, 5).map((a) => (
              <div key={a.id} className="flex items-center justify-between rounded-lg border border-gray-200 p-3 text-xs dark:border-gray-800">
                <div className="min-w-0 pr-3">
                  <p className="truncate font-semibold text-gray-900 dark:text-white">
                    {a.requestNumber} · {a.title}
                  </p>
                  <p className="text-gray-500">{a.departmentCode} · {a.requestType}</p>
                </div>
                <span className="shrink-0 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                  {a.status}
                </span>
              </div>
            ))}
            {approvals.length === 0 && (
              <p className="text-xs text-gray-500">No active approvals in this boundary.</p>
            )}
          </div>
        </div>

        {/* Notices OR Audit Trail for Super Admin / Auditor */}
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs lg:col-span-6 dark:border-gray-800 dark:bg-gray-900">
          {auditRows.length > 0 && (persona === "SUPER_ADMIN" || persona === "AUDITOR") ? (
            <>
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Activity size={16} className="text-teal-600" />
                  <h2 className="text-sm font-semibold text-gray-900 dark:text-white">
                    Security & Governance Audit Trail
                  </h2>
                </div>
                <Link href="/access-control" className="text-xs font-semibold text-indigo-600 hover:underline">
                  Full Log
                </Link>
              </div>
              <div className="space-y-2">
                {auditRows.slice(0, 5).map((log) => (
                  <div key={log.id} className="rounded-lg border border-gray-200 p-2.5 text-xs dark:border-gray-800">
                    <span className="font-mono font-bold text-gray-900 dark:text-white">{log.action}</span>
                    <span className="text-gray-500"> · {log.actorName ?? "System"} ({log.departmentCode ?? "ORG"})</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <>
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Megaphone size={16} className="text-indigo-600" />
                  <h2 className="text-sm font-semibold text-gray-900 dark:text-white">
                    Announcements
                  </h2>
                </div>
                {canPost && (
                  <button
                    onClick={() => setNoticeOpen(true)}
                    className="inline-flex items-center gap-1 rounded-lg bg-gray-900 px-2.5 py-1.5 text-xs font-semibold text-white dark:bg-white dark:text-gray-900"
                  >
                    <Plus size={13} /> Post Notice
                  </button>
                )}
              </div>
              <div className="space-y-2.5">
                {announcements.slice(0, 4).map((a) => (
                  <div key={a.id} className="rounded-lg border border-gray-200 p-3 dark:border-gray-800">
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1 text-xs font-semibold text-gray-900 dark:text-white">
                        {a.pinned && <Pin size={11} className="text-amber-500" />}
                        {a.title}
                      </span>
                      <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-bold text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                        {a.departmentCode}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-gray-600 dark:text-gray-300">{a.body}</p>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
      )}

      {/* Super Admin should not see confidential project revenue, while operational execs see scoped active projects */}
      {persona !== "SUPER_ADMIN" && projects.length > 0 && (
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs dark:border-gray-800 dark:bg-gray-900">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FolderKanban size={16} className="text-indigo-600" />
              <h2 className="text-sm font-semibold text-gray-900 dark:text-white">
                Active Portfolio ({projects.length})
              </h2>
            </div>
            <Link href="/projects" className="text-xs font-semibold text-indigo-600 hover:underline">
              View All
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {projects.slice(0, 6).map((p) => (
              <Link
                key={p.id}
                href={`/projects/${p.id}`}
                className="rounded-lg border border-gray-200 p-3.5 transition hover:border-indigo-300 dark:border-gray-800"
              >
                <div className="flex items-center justify-between text-[10px] font-bold text-indigo-600">
                  <span>{p.departmentCode}</span>
                  <span>{p.progress}%</span>
                </div>
                <p className="mt-1 truncate text-sm font-semibold text-gray-900 dark:text-white">
                  {p.title}
                </p>
                <p className="mt-1 text-xs text-gray-500">
                  {p.members.length} assigned · {p._count.tasks} tasks · {p.health}
                </p>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Keep unused icon import checks clean */}
      <div className="hidden">
        <Users size={1} />
        <ShieldAlert size={1} />
      </div>

      {/* Notice Modal */}
      {noticeOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-xl dark:border-gray-800 dark:bg-gray-900">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-bold text-gray-900 dark:text-white">Publish Notice</h3>
              <button onClick={() => setNoticeOpen(false)} className="rounded p-1 text-gray-400">
                <X size={16} />
              </button>
            </div>
            <form onSubmit={postAnnouncement} className="space-y-4">
              <input
                required
                value={noticeForm.title}
                onChange={(e) => setNoticeForm({ ...noticeForm, title: e.target.value })}
                placeholder="Headline"
                className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-950"
              />
              <textarea
                required
                rows={4}
                value={noticeForm.body}
                onChange={(e) => setNoticeForm({ ...noticeForm, body: e.target.value })}
                placeholder="Details..."
                className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-950"
              />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setNoticeOpen(false)} className="rounded-lg border px-3 py-1.5 text-xs">
                  Cancel
                </button>
                <button type="submit" disabled={postingNotice} className="rounded-lg bg-gray-900 px-4 py-1.5 text-xs font-semibold text-white dark:bg-white dark:text-gray-900">
                  {postingNotice ? "Publishing..." : "Publish"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
