"use client";

import { useEffect, useState } from "react";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import Navbar from "@/components/ui/Navbar";
import useAuth from "@/hooks/useAuth";
import { hasPermission } from "@/lib/rbac";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Download, Lock, Printer } from "lucide-react";

interface DepartmentMetric {
  code: string;
  name: string;
  headcount: number;
  projectCount: number;
  annualBudgetInr: number | null;
}

interface EmsReportPayload {
  generatedAt: string;
  scope: string;
  executive: {
    totalHeadcount: number;
    departmentsCovered: number;
    activeProjects: number;
    completedProjects: number;
    pendingApprovals: number;
    departmentBreakdown: DepartmentMetric[];
  };
  hr: {
    attendanceLogs: number;
    openJobs: number;
    pendingLeaves: number;
    benchHeadcount: number;
  };
  finance: {
    totalInvoicedInr: number;
    paidRevenueInr: number;
    approvedExpenseInr: number;
    latestMonthlyPayrollInr: number;
    receivablesInr?: number;
    netOperatingSurplusInr?: number;
  } | null;
  operationsAndIt: {
    openTasks: number;
    inReviewTasks: number;
    completedTasks: number;
    activeSprints: number;
    openItIncidents: number;
  };
  legal: {
    totalContracts: number;
    signedContracts: number;
    complianceControls: number;
    atRiskCompliance: number;
  } | null;
  commercial: {
    activeClients: number;
    pipelineValueInr: number;
    openPurchaseOrders: number;
    poSpendInr: number;
  };
  qualitySecuritySupport: {
    testPassRatePct: number;
    openDefects: number;
    openSecurityIncidents: number;
    openVulnerabilities: number;
    openSupportTickets: number;
    slaBreaches: number;
  };
}

export default function ReportsPage() {
  const { user } = useAuth();
  const [report, setReport] = useState<EmsReportPayload | null>(null);
  const [forbidden, setForbidden] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const res = await fetch("/api/reports");
        if (res.status === 403) {
          setForbidden(true);
          return;
        }
        if (res.ok) {
          setReport(await res.json());
        }
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const canExport = user ? hasPermission(user, "reports:export") : false;

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
        <Navbar />
        <main className="mx-auto max-w-7xl px-4 py-8 md:px-8">
          <div className="mb-6 flex flex-col justify-between gap-4 border-b border-gray-200 pb-5 sm:flex-row sm:items-center dark:border-gray-800">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                Enterprise Reports & Analytics
              </h1>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Real-time analytics aggregated strictly within your RBAC department boundary.
              </p>
            </div>
            {report && (
              <div className="flex flex-wrap gap-2 print:hidden">
                {canExport && (
                  <>
                    <a
                      href="/api/reports?format=csv"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-200"
                    >
                      <Download size={14} /> CSV
                    </a>
                    <a
                      href="/api/reports?format=xlsx"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50/50 px-3 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300"
                    >
                      <Download size={14} /> Excel (.xls)
                    </a>
                    <a
                      href="/api/reports?format=pdf"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50/50 px-3 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-900/50 dark:bg-indigo-950/30 dark:text-indigo-300"
                    >
                      <Download size={14} /> PDF File
                    </a>
                  </>
                )}
                <button
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-2 rounded-lg bg-gray-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-gray-800 dark:bg-white dark:text-gray-900"
                >
                  <Printer size={14} /> Print
                </button>
              </div>
            )}
          </div>

          {loading ? (
            <div className="h-64 animate-pulse rounded-xl bg-gray-200 dark:bg-gray-900" />
          ) : forbidden ? (
            <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center dark:border-gray-800 dark:bg-gray-900">
              <Lock size={28} className="mx-auto mb-3 text-amber-500" />
              <h2 className="text-base font-bold text-gray-900 dark:text-white">
                Restricted Reporting Desk
              </h2>
              <p className="mt-1 text-xs text-gray-500">
                Analytics reports require Team Lead, Senior Specialist, Manager, CXO, Auditor, or CEO/Admin authority.
              </p>
            </div>
          ) : report ? (
            <div className="space-y-6">
              {/* Top Executive Metrics */}
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
                <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
                  <p className="text-xs text-gray-500">Scope Headcount</p>
                  <p className="mt-1 text-2xl font-bold text-gray-900 dark:text-white">
                    {report.executive.totalHeadcount}
                  </p>
                </div>
                <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
                  <p className="text-xs text-gray-500">Active / Done Projects</p>
                  <p className="mt-1 text-2xl font-bold text-gray-900 dark:text-white">
                    {report.executive.activeProjects} / {report.executive.completedProjects}
                  </p>
                </div>
                <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
                  <p className="text-xs text-gray-500">Pending Approvals</p>
                  <p className="mt-1 text-2xl font-bold text-amber-600">
                    {report.executive.pendingApprovals}
                  </p>
                </div>
                <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
                  <p className="text-xs text-gray-500">QA Pass Rate</p>
                  <p className="mt-1 text-2xl font-bold text-emerald-600">
                    {report.qualitySecuritySupport.testPassRatePct}%
                  </p>
                </div>
                <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
                  <p className="text-xs text-gray-500">Open Security CVEs</p>
                  <p className="mt-1 text-2xl font-bold text-rose-600">
                    {report.qualitySecuritySupport.openVulnerabilities}
                  </p>
                </div>
              </div>

              {/* Department Strength Chart */}
              <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
                <h2 className="mb-4 text-sm font-semibold text-gray-900 dark:text-white">
                  Headcount & Active Projects by Department ({report.scope})
                </h2>
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={report.executive.departmentBreakdown}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis dataKey="code" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="headcount" name="Staff" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="projectCount" name="Projects" fill="#10b981" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Domain Report Cards */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
                  <h3 className="text-sm font-bold text-gray-900 dark:text-white">HR Report</h3>
                  <ul className="mt-3 space-y-1.5 text-xs text-gray-600 dark:text-gray-300">
                    <li>Open Hiring Requisitions: <strong>{report.hr.openJobs}</strong></li>
                    <li>Pending Leave Requests: <strong>{report.hr.pendingLeaves}</strong></li>
                    <li>Available Bench Staff: <strong>{report.hr.benchHeadcount}</strong></li>
                    <li>Attendance Logs Recorded: <strong>{report.hr.attendanceLogs}</strong></li>
                  </ul>
                </div>

                <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
                  <h3 className="text-sm font-bold text-gray-900 dark:text-white">Operations & IT Report</h3>
                  <ul className="mt-3 space-y-1.5 text-xs text-gray-600 dark:text-gray-300">
                    <li>Open / In-Review Tasks: <strong>{report.operationsAndIt.openTasks} / {report.operationsAndIt.inReviewTasks}</strong></li>
                    <li>Verified Completed Tasks: <strong>{report.operationsAndIt.completedTasks}</strong></li>
                    <li>Active Agile Sprints: <strong>{report.operationsAndIt.activeSprints}</strong></li>
                    <li>Open IT Incidents: <strong>{report.operationsAndIt.openItIncidents}</strong></li>
                  </ul>
                </div>

                <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
                  <h3 className="text-sm font-bold text-gray-900 dark:text-white">Sales & Procurement</h3>
                  <ul className="mt-3 space-y-1.5 text-xs text-gray-600 dark:text-gray-300">
                    <li>Active B2B Clients: <strong>{report.commercial.activeClients}</strong></li>
                    <li>Sales Pipeline: <strong>₹{report.commercial.pipelineValueInr.toLocaleString("en-IN")}</strong></li>
                    <li>Open Purchase Orders: <strong>{report.commercial.openPurchaseOrders}</strong></li>
                    <li>Total PO Spend: <strong>₹{report.commercial.poSpendInr.toLocaleString("en-IN")}</strong></li>
                  </ul>
                </div>

                {report.finance && (
                  <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
                    <h3 className="text-sm font-bold text-gray-900 dark:text-white">Finance P&L Report</h3>
                    <ul className="mt-3 space-y-1.5 text-xs text-gray-600 dark:text-gray-300">
                      <li>Total Invoiced: <strong>₹{report.finance.totalInvoicedInr.toLocaleString("en-IN")}</strong></li>
                      <li>Collected Revenue: <strong>₹{report.finance.paidRevenueInr.toLocaleString("en-IN")}</strong></li>
                      <li>Receivables Pending: <strong>₹{(report.finance.receivablesInr ?? 0).toLocaleString("en-IN")}</strong></li>
                      <li>Approved Expenses: <strong>₹{report.finance.approvedExpenseInr.toLocaleString("en-IN")}</strong></li>
                      <li>Monthly Payroll Run: <strong>₹{report.finance.latestMonthlyPayrollInr.toLocaleString("en-IN")}</strong></li>
                      <li>Net Operating Surplus: <strong className="text-emerald-600">₹{(report.finance.netOperatingSurplusInr ?? 0).toLocaleString("en-IN")}</strong></li>
                    </ul>
                  </div>
                )}

                {report.legal && (
                  <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
                    <h3 className="text-sm font-bold text-gray-900 dark:text-white">Legal & Compliance</h3>
                    <ul className="mt-3 space-y-1.5 text-xs text-gray-600 dark:text-gray-300">
                      <li>Active / Signed Contracts: <strong>{report.legal.totalContracts} / {report.legal.signedContracts}</strong></li>
                      <li>Compliance Controls: <strong>{report.legal.complianceControls}</strong></li>
                      <li>Attention Required: <strong>{report.legal.atRiskCompliance}</strong></li>
                    </ul>
                  </div>
                )}

                <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
                  <h3 className="text-sm font-bold text-gray-900 dark:text-white">QA, Security & Support</h3>
                  <ul className="mt-3 space-y-1.5 text-xs text-gray-600 dark:text-gray-300">
                    <li>Open Defects: <strong>{report.qualitySecuritySupport.openDefects}</strong></li>
                    <li>Open Security Incidents: <strong>{report.qualitySecuritySupport.openSecurityIncidents}</strong></li>
                    <li>Open Support Tickets: <strong>{report.qualitySecuritySupport.openSupportTickets}</strong></li>
                    <li>Support SLA Breaches: <strong>{report.qualitySecuritySupport.slaBreaches}</strong></li>
                  </ul>
                </div>
              </div>
            </div>
          ) : null}
        </main>
      </div>
    </ProtectedRoute>
  );
}
