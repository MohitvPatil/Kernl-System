"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import Navbar from "@/components/ui/Navbar";
import useAuth from "@/hooks/useAuth";
import type {
  EmployeeView,
  ExpenseCategory,
  FinanceExpenseRecord,
  FinanceInvoiceRecord,
  PayrollRunRecord,
  RevenueStreamType,
  SystemRole,
} from "@/lib/org-types";
import {
  canApproveFinanceExpense,
  canApproveSalaryIncrement,
  canManageInvoicesAndPayroll,
  canProposeSalaryIncrement,
  canViewFullFinanceLedger,
  isGlobalController,
} from "@/lib/rbac";
import toast from "react-hot-toast";
import {
  Check,
  DollarSign,
  Download,
  FileSpreadsheet,
  IndianRupee,
  Lock,
  Plus,
  Receipt,
  ShieldAlert,
  TrendingUp,
  Wallet,
  X,
} from "lucide-react";

function downloadCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const escape = (val: string | number) => `"${String(val).replace(/"/g, '""')}"`;
  const csv = [headers.map(escape).join(","), ...rows.map((r) => r.map(escape).join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

interface OverviewResponse {
  scope: "ENTERPRISE" | "DEPARTMENT";
  summary: {
    b2bCollected: number;
    b2cCollected: number;
    totalNetRevenue: number;
    pendingReceivables: number;
    approvedExpensesTotal: number;
    pendingExpensesTotal: number;
    annualPayrollCommitment: number;
    monthlyPayrollBurn: number;
    netProfitLossYtd: number;
    pendingIncrementsCount: number;
    pendingExpensesCount: number;
    lastPayrollMonth: string | null;
  };
  departmentBreakdown: Array<{
    departmentCode: string;
    departmentName: string;
    headcount: number;
    annualBudget: number;
    annualPayroll: number;
    approvedExpenses: number;
    totalCommittedAnnual: number;
    revenueCollected: number;
  }>;
}

interface IncrementItem {
  id: string;
  targetUserId: string;
  departmentCode: string;
  currentSalary: string;
  proposedSalary: string;
  incrementPercent: number;
  effectiveDate: string;
  reason: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  requiresExecutiveApproval: boolean;
  reviewNotes: string | null;
  createdAt: string;
  targetUser: {
    id: string;
    employeeId: string;
    name: string;
    position: string;
    departmentCode: string;
    systemRole: SystemRole;
  } | null;
  requestedBy: { id: string; name: string; departmentCode: string } | null;
  reviewedBy: { id: string; name: string } | null;
}

interface InvoiceItem extends FinanceInvoiceRecord {
  projectTitle: string | null;
}

interface ExpenseItem extends FinanceExpenseRecord {
  projectTitle: string | null;
  requestedBy: { id: string; name: string } | null;
  approvedBy: { id: string; name: string } | null;
}

interface PayrollRosterItem {
  userId: string;
  employeeId: string;
  name: string;
  departmentCode: string;
  systemRole: SystemRole;
  position: string;
  salary: string;
  annualSalaryNum: number;
  monthlyGross: number;
}

const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

export default function FinancePortalPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState<"overview" | "increments" | "invoices" | "expenses" | "payroll">(
    "overview"
  );
  const [overview, setOverview] = useState<OverviewResponse | null>(null);
  const [increments, setIncrements] = useState<IncrementItem[]>([]);
  const [invoices, setInvoices] = useState<InvoiceItem[]>([]);
  const [expenses, setExpenses] = useState<ExpenseItem[]>([]);
  const [payrollRoster, setPayrollRoster] = useState<PayrollRosterItem[]>([]);
  const [payrollRuns, setPayrollRuns] = useState<PayrollRunRecord[]>([]);
  const [projects, setProjects] = useState<Array<{ id: string; title: string; departmentCode: string }>>([]);
  const [employees, setEmployees] = useState<EmployeeView[]>([]);
  const [loading, setLoading] = useState(true);
  const [accessDenied, setAccessDenied] = useState(false);

  // Modals
  const [invoiceModal, setInvoiceModal] = useState(false);
  const [invForm, setInvForm] = useState({
    invoiceNumber: "",
    projectId: "",
    departmentCode: "IT",
    clientName: "",
    revenueStream: "B2B_CONTRACT" as RevenueStreamType,
    contractValue: "",
    amount: "",
    status: "SENT" as "DRAFT" | "SENT" | "PAID" | "OVERDUE",
    dueDate: "2026-06-15",
    notes: "",
  });

  const [expenseModal, setExpenseModal] = useState(false);
  const [expForm, setExpForm] = useState({
    title: "",
    category: "CLOUD_INFRA" as ExpenseCategory,
    departmentCode: "IT",
    projectId: "",
    vendorName: "",
    amount: "",
    incurredAt: "2026-05-14",
    notes: "",
  });

  const [incModal, setIncModal] = useState(false);
  const [incForm, setIncForm] = useState({
    targetUserId: "",
    proposedSalaryNum: "",
    effectiveDate: "2026-06-01",
    reason: "",
  });

  const [payrollMonth, setPayrollMonth] = useState("2026-05");

  const fullLedger = user ? canViewFullFinanceLedger(user) : false;
  const canManageBilling = user ? canManageInvoicesAndPayroll(user) : false;
  const canEditBudgets = user
    ? isGlobalController(user) ||
      (user.departmentCode === "FINANCE" &&
        (user.systemRole === "CXO" || user.systemRole === "DIRECTOR"))
    : false;

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [ovRes, incRes, invRes, expRes, projRes, empRes] = await Promise.all([
        fetch("/api/finance/overview"),
        fetch("/api/finance/increments"),
        fetch("/api/finance/invoices"),
        fetch("/api/finance/expenses"),
        fetch("/api/projects"),
        fetch("/api/employees"),
      ]);

      if (ovRes.status === 403 && incRes.ok) {
        // e.g. HR Senior who can view/propose increments but not full P&L
        setOverview(null);
        setAccessDenied(false);
      } else if (ovRes.status === 403) {
        setAccessDenied(true);
        setLoading(false);
        return;
      } else if (ovRes.ok) {
        setOverview(await ovRes.json());
      }

      if (incRes.ok) setIncrements(await incRes.json());
      if (invRes.ok) setInvoices(await invRes.json());
      if (expRes.ok) setExpenses(await expRes.json());
      if (projRes.ok) setProjects(await projRes.json());
      if (empRes.ok) setEmployees(await empRes.json());

      const payRes = await fetch("/api/finance/payroll");
      if (payRes.ok) {
        const payData = await payRes.json();
        setPayrollRoster(payData.roster || []);
        setPayrollRuns(payData.runs || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleReviewIncrement = async (id: string, action: "APPROVE" | "REJECT") => {
    const res = await fetch(`/api/finance/increments/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.message || "Action failed");
      return;
    }
    toast.success(
      action === "APPROVE"
        ? "Increment approved and employee salary updated in /data/users.json"
        : "Increment rejected"
    );
    await loadAll();
  };

  const handleCreateIncrement = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/finance/increments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        targetUserId: incForm.targetUserId,
        proposedSalaryNum: Number(incForm.proposedSalaryNum),
        effectiveDate: incForm.effectiveDate,
        reason: incForm.reason,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.message || "Failed to submit increment");
      return;
    }
    toast.success(`Increment (${data.incrementPercent}%) submitted for Finance approval`);
    setIncModal(false);
    setIncForm({ targetUserId: "", proposedSalaryNum: "", effectiveDate: "2026-06-01", reason: "" });
    await loadAll();
  };

  const handleCreateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/finance/invoices", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...invForm,
        projectId: invForm.projectId || null,
        contractValue: Number(invForm.contractValue),
        amount: Number(invForm.amount),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.message || "Failed to create invoice");
      return;
    }
    toast.success(`Invoice ${data.invoiceNumber} created`);
    setInvoiceModal(false);
    await loadAll();
  };

  const handleInvoiceStatus = async (id: string, status: "SENT" | "PAID" | "OVERDUE") => {
    const res = await fetch(`/api/finance/invoices/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.message || "Failed to update invoice");
      return;
    }
    toast.success(`Invoice marked ${status}`);
    await loadAll();
  };

  const handleCreateExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/finance/expenses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...expForm,
        projectId: expForm.projectId || null,
        amount: Number(expForm.amount),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.message || "Failed to submit expense");
      return;
    }
    toast.success("Expense submitted for Finance review");
    setExpenseModal(false);
    await loadAll();
  };

  const handleReviewExpense = async (id: string, action: "APPROVE" | "MARK_PAID" | "REJECT") => {
    const res = await fetch(`/api/finance/expenses/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.message || "Action failed");
      return;
    }
    toast.success(`Expense updated (${data.status})`);
    await loadAll();
  };

  const handleUpdateBudget = async (departmentCode: string, currentBudget: number) => {
    const raw = window.prompt(
      `Enter new FY2026-27 annual budget (INR) for ${departmentCode}:`,
      String(currentBudget)
    );
    if (!raw) return;
    const annualBudget = Number(raw);
    if (!Number.isFinite(annualBudget) || annualBudget <= 0) {
      toast.error("Invalid budget amount");
      return;
    }
    const res = await fetch("/api/finance/budgets", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ departmentCode, annualBudget }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.message || "Budget update failed");
      return;
    }
    toast.success(`${departmentCode} budget updated`);
    await loadAll();
  };

  const handleRunPayroll = async () => {
    if (!window.confirm(`Process monthly payroll run for ${payrollMonth}?`)) return;
    const res = await fetch("/api/finance/payroll", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ month: payrollMonth }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.message || "Payroll run failed");
      return;
    }
    toast.success(`Processed payroll for ${data.month} (${data.employeeCount} employees)`);
    await loadAll();
  };

  const proposableEmployees = user
    ? employees.filter((e) => canProposeSalaryIncrement(user, e))
    : [];

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-gray-50 transition-colors dark:bg-gray-950">
        <Navbar />

        {accessDenied ? (
          <main className="mx-auto max-w-3xl px-4 py-16 text-center">
            <div className="rounded-2xl border border-red-200 bg-white p-10 dark:border-red-900/40 dark:bg-gray-900">
              <ShieldAlert size={40} className="mx-auto mb-4 text-red-500" />
              <h1 className="text-xl font-bold text-gray-900 dark:text-white">
                Finance Portal Restricted
              </h1>
              <p className="mt-2 text-sm text-gray-500">
                Corporate Finance data is accessible only to Finance staff, Management, HR (for
                increments), CEO, and System Admin.
              </p>
            </div>
          </main>
        ) : (
          <main className="mx-auto max-w-7xl px-4 py-8 md:px-8">
            <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div>
                <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
                  <Wallet size={24} />
                  Corporate Finance & Payroll Portal
                </h1>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  Client project revenue (B2B & B2C), P&amp;L, department budgets, expense
                  approvals, and HR increment approvals.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {proposableEmployees.length > 0 && (
                  <button
                    onClick={() => setIncModal(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-4 py-2 text-xs font-bold text-gray-800 hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                  >
                    <TrendingUp size={14} /> Propose Increment
                  </button>
                )}
                {user && (
                  <button
                    onClick={() => {
                      setExpForm((p) => ({
                        ...p,
                        departmentCode: user.departmentCode,
                        projectId: projects[0]?.id || "",
                      }));
                      setExpenseModal(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-4 py-2 text-xs font-bold text-gray-800 hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                  >
                    <Receipt size={14} /> Submit Expense
                  </button>
                )}
                {canManageBilling && (
                  <button
                    onClick={() => {
                      setInvForm((p) => ({ ...p, projectId: projects[0]?.id || "" }));
                      setInvoiceModal(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-gray-900 px-4 py-2 text-xs font-bold text-white hover:bg-gray-800 dark:bg-white dark:text-gray-900"
                  >
                    <Plus size={14} /> New Client Invoice
                  </button>
                )}
              </div>
            </div>

            {/* Tabs */}
            <div className="mb-6 flex flex-wrap gap-2 border-b border-gray-200 pb-3 dark:border-gray-800">
              {[
                { id: "overview", label: "P&L & Department Budgets" },
                {
                  id: "increments",
                  label: `HR Increment Approvals (${increments.filter((i) => i.status === "PENDING").length})`,
                },
                { id: "invoices", label: `Client Invoices & B2C Revenue (${invoices.length})` },
                {
                  id: "expenses",
                  label: `Expenses & Payouts (${expenses.filter((e) => e.status === "PENDING").length})`,
                },
                ...(fullLedger ? [{ id: "payroll", label: "Payroll & Salary Ledger" }] : []),
              ].map((t) => (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id as typeof tab)}
                  className={`rounded-lg px-4 py-2 text-xs font-bold transition ${
                    tab === t.id
                      ? "bg-gray-900 text-white dark:bg-white dark:text-gray-900"
                      : "text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-900"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {loading ? (
              <div className="rounded-2xl border border-gray-200 bg-white p-12 text-center text-sm text-gray-400 dark:border-gray-800 dark:bg-gray-900">
                Loading financial ledger from /data...
              </div>
            ) : tab === "overview" && overview ? (
              <div className="space-y-6">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
                  <div className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
                    <p className="text-xs text-gray-500">Collected Client Revenue</p>
                    <p className="mt-1 text-xl font-bold text-emerald-600">
                      {inr(overview.summary.totalNetRevenue)}
                    </p>
                    <p className="mt-1 text-[11px] text-gray-400">
                      B2B: {inr(overview.summary.b2bCollected)} · B2C: {inr(overview.summary.b2cCollected)}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
                    <p className="text-xs text-gray-500">Pending Receivables</p>
                    <p className="mt-1 text-xl font-bold text-amber-600">
                      {inr(overview.summary.pendingReceivables)}
                    </p>
                    <p className="mt-1 text-[11px] text-gray-400">Awaiting client settlement</p>
                  </div>
                  <div className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
                    <p className="text-xs text-gray-500">Annualized Payroll</p>
                    <p className="mt-1 text-xl font-bold text-gray-900 dark:text-white">
                      {inr(overview.summary.annualPayrollCommitment)}
                    </p>
                    <p className="mt-1 text-[11px] text-gray-400">
                      Monthly: {inr(overview.summary.monthlyPayrollBurn)}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
                    <p className="text-xs text-gray-500">Approved OpEx</p>
                    <p className="mt-1 text-xl font-bold text-red-600">
                      {inr(overview.summary.approvedExpensesTotal)}
                    </p>
                    <p className="mt-1 text-[11px] text-gray-400">
                      Pending: {inr(overview.summary.pendingExpensesTotal)}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
                    <p className="text-xs text-gray-500">Net Operating Cash P&amp;L</p>
                    <p
                      className={`mt-1 text-xl font-bold ${
                        overview.summary.netProfitLossYtd >= 0
                          ? "text-emerald-600"
                          : "text-red-600"
                      }`}
                    >
                      {inr(overview.summary.netProfitLossYtd)}
                    </p>
                    <p className="mt-1 text-[11px] text-gray-400">
                      Scope: {overview.scope}
                    </p>
                  </div>
                </div>

                {/* Department Budgets */}
                <div className="flex justify-end">
                  <button
                    onClick={() =>
                      downloadCsv(
                        `kernl-payroll-${payrollMonth}.csv`,
                        ["Employee ID", "Name", "Department", "Role", "Position", "Annual CTC", "Monthly Gross"],
                        payrollRoster.map((r) => [
                          r.employeeId,
                          r.name,
                          r.departmentCode,
                          r.systemRole,
                          r.position,
                          r.salary,
                          r.monthlyGross,
                        ])
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-200"
                  >
                    <Download size={14} /> Export Payroll CSV
                  </button>
                </div>

                <div className="overflow-x-auto rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
                  <div className="border-b border-gray-100 px-5 py-4 dark:border-gray-800">
                    <h2 className="text-sm font-bold text-gray-900 dark:text-white">
                      Department Annual Budgets vs Committed Spend (FY2026-27)
                    </h2>
                  </div>
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-gray-100 bg-gray-50 uppercase text-gray-500 dark:border-gray-800 dark:bg-gray-950">
                      <tr>
                        <th className="px-4 py-3">Department</th>
                        <th className="px-4 py-3">Staff</th>
                        <th className="px-4 py-3">Annual Budget</th>
                        <th className="px-4 py-3">Annual Payroll</th>
                        <th className="px-4 py-3">Approved OpEx</th>
                        <th className="px-4 py-3">Revenue Collected</th>
                        <th className="px-4 py-3">Remaining Budget</th>
                        {canEditBudgets && <th className="px-4 py-3 text-right">Action</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                      {overview.departmentBreakdown.map((d) => {
                        const remaining = d.annualBudget - d.totalCommittedAnnual;
                        return (
                          <tr key={d.departmentCode}>
                            <td className="px-4 py-3 font-bold text-gray-900 dark:text-white">
                              {d.departmentCode}{" "}
                              <span className="font-normal text-gray-500">· {d.departmentName}</span>
                            </td>
                            <td className="px-4 py-3">{d.headcount}</td>
                            <td className="px-4 py-3 font-semibold">{inr(d.annualBudget)}</td>
                            <td className="px-4 py-3">{inr(d.annualPayroll)}</td>
                            <td className="px-4 py-3">{inr(d.approvedExpenses)}</td>
                            <td className="px-4 py-3 font-semibold text-emerald-600">
                              {inr(d.revenueCollected)}
                            </td>
                            <td
                              className={`px-4 py-3 font-bold ${
                                remaining >= 0 ? "text-gray-900 dark:text-white" : "text-red-600"
                              }`}
                            >
                              {inr(remaining)}
                            </td>
                            {canEditBudgets && (
                              <td className="px-4 py-3 text-right">
                                <button
                                  onClick={() => handleUpdateBudget(d.departmentCode, d.annualBudget)}
                                  className="rounded-lg border border-gray-200 px-2.5 py-1 text-[11px] font-semibold hover:bg-gray-50 dark:border-gray-700"
                                >
                                  Edit Budget
                                </button>
                              </td>
                            )}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : tab === "increments" ? (
              <div className="space-y-4">
                {increments.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-gray-200 bg-white p-10 text-center text-sm text-gray-400 dark:border-gray-800 dark:bg-gray-900">
                    No salary increment requests found.
                  </div>
                ) : (
                  increments.map((inc) => {
                    const canApprove =
                      user &&
                      inc.targetUser &&
                      canApproveSalaryIncrement(
                        user,
                        inc.incrementPercent,
                        inc.targetUser.systemRole
                      );
                    return (
                      <div
                        key={inc.id}
                        className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900"
                      >
                        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="rounded bg-gray-100 px-2 py-0.5 text-[10px] font-bold text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                                {inc.departmentCode}
                              </span>
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                                  inc.status === "PENDING"
                                    ? "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400"
                                    : inc.status === "APPROVED"
                                      ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400"
                                      : "bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-400"
                                }`}
                              >
                                {inc.status}
                              </span>
                              {inc.requiresExecutiveApproval && (
                                <span className="rounded-full bg-purple-50 px-2.5 py-0.5 text-[10px] font-bold text-purple-700 dark:bg-purple-950/60 dark:text-purple-300">
                                  &gt;20% Exec Approval (Director / CFO / CEO)
                                </span>
                              )}
                            </div>

                            <h3 className="text-base font-bold text-gray-900 dark:text-white">
                              {inc.targetUser?.name || "Employee"}{" "}
                              <span className="text-xs font-semibold text-blue-600">
                                {inc.targetUser?.employeeId}
                              </span>
                            </h3>
                            <p className="text-xs text-gray-600 dark:text-gray-300">
                              {inc.currentSalary} →{" "}
                              <span className="font-bold text-emerald-600">
                                {inc.proposedSalary} (+{inc.incrementPercent}%)
                              </span>{" "}
                              · Effective {inc.effectiveDate} · Proposed by{" "}
                              <span className="font-semibold">
                                {inc.requestedBy?.name || "HR"}
                              </span>
                            </p>
                            <p className="text-xs text-gray-500">“{inc.reason}”</p>
                          </div>

                          {inc.status === "PENDING" && (
                            <div className="flex items-center gap-2">
                              {canApprove ? (
                                <>
                                  <button
                                    onClick={() => handleReviewIncrement(inc.id, "APPROVE")}
                                    className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                                  >
                                    <Check size={13} /> Approve &amp; Apply
                                  </button>
                                  <button
                                    onClick={() => handleReviewIncrement(inc.id, "REJECT")}
                                    className="inline-flex items-center gap-1 rounded-xl border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 dark:border-red-900/40"
                                  >
                                    <X size={13} /> Reject
                                  </button>
                                </>
                              ) : (
                                <span className="inline-flex items-center gap-1 rounded-xl bg-gray-100 px-3 py-2 text-[11px] font-semibold text-gray-500 dark:bg-gray-800">
                                  <Lock size={12} />{" "}
                                  {inc.requiresExecutiveApproval
                                    ? "Requires Finance Director / CFO / CEO"
                                    : "Finance Manager+ Approval"}
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            ) : tab === "invoices" ? (
              <div className="space-y-3">
                <div className="flex justify-end">
                  <button
                    onClick={() =>
                      downloadCsv(
                        "kernl-client-invoices.csv",
                        ["Invoice #", "Client", "Stream", "Project", "Contract Value", "Invoice Amount", "Status", "Due Date"],
                        invoices.map((inv) => [
                          inv.invoiceNumber,
                          inv.clientName,
                          inv.revenueStream,
                          inv.projectTitle || "",
                          inv.contractValue,
                          inv.amount,
                          inv.status,
                          inv.dueDate,
                        ])
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-200"
                  >
                    <Download size={14} /> Export Invoices CSV
                  </button>
                </div>
                <div className="overflow-x-auto rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
                  <table className="w-full text-left text-xs">
                  <thead className="border-b border-gray-100 bg-gray-50 uppercase text-gray-500 dark:border-gray-800 dark:bg-gray-950">
                    <tr>
                      <th className="px-4 py-3">Invoice #</th>
                      <th className="px-4 py-3">Client / Stream</th>
                      <th className="px-4 py-3">Project</th>
                      <th className="px-4 py-3">Contract Value</th>
                      <th className="px-4 py-3">Invoice Amount</th>
                      <th className="px-4 py-3">Status</th>
                      {canManageBilling && <th className="px-4 py-3 text-right">Actions</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {invoices.map((inv) => (
                      <tr key={inv.id}>
                        <td className="px-4 py-3 font-mono font-bold text-gray-900 dark:text-white">
                          {inv.invoiceNumber}
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-gray-900 dark:text-white">
                            {inv.clientName}
                          </p>
                          <p className="text-[11px] text-gray-400">{inv.revenueStream}</p>
                        </td>
                        <td className="px-4 py-3">
                          {inv.projectId ? (
                            <Link
                              href={`/projects/${inv.projectId}`}
                              className="font-semibold text-blue-600 hover:underline"
                            >
                              {inv.projectTitle || inv.projectId}
                            </Link>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className="px-4 py-3">{inr(inv.contractValue)}</td>
                        <td className="px-4 py-3 font-bold text-gray-900 dark:text-white">
                          {inr(inv.amount)}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                              inv.status === "PAID"
                                ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400"
                                : inv.status === "OVERDUE"
                                  ? "bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-400"
                                  : "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400"
                            }`}
                          >
                            {inv.status}
                          </span>
                        </td>
                        {canManageBilling && (
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex gap-1.5">
                              {inv.status !== "PAID" && (
                                <button
                                  onClick={() => handleInvoiceStatus(inv.id, "PAID")}
                                  className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-700"
                                >
                                  Mark Paid
                                </button>
                              )}
                              {inv.status === "DRAFT" && (
                                <button
                                  onClick={() => handleInvoiceStatus(inv.id, "SENT")}
                                  className="rounded-lg border border-gray-200 px-2.5 py-1 text-[11px] font-semibold"
                                >
                                  Send
                                </button>
                              )}
                            </div>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              </div>
            ) : tab === "expenses" ? (
              <div className="space-y-4">
                {expenses.map((exp) => {
                  const canApprove = user ? canApproveFinanceExpense(user, exp.amount) : false;
                  return (
                    <div
                      key={exp.id}
                      className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900"
                    >
                      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded bg-gray-100 px-2 py-0.5 text-[10px] font-bold text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                              {exp.departmentCode} · {exp.category}
                            </span>
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                                exp.status === "PAID" || exp.status === "APPROVED"
                                  ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400"
                                  : exp.status === "PENDING"
                                    ? "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400"
                                    : "bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-400"
                              }`}
                            >
                              {exp.status}
                            </span>
                            {exp.requiresExecutiveApproval && (
                              <span className="rounded-full bg-purple-50 px-2.5 py-0.5 text-[10px] font-bold text-purple-700 dark:bg-purple-950/60 dark:text-purple-300">
                                &gt;₹2,00,000 Exec Approval
                              </span>
                            )}
                          </div>
                          <h3 className="text-base font-bold text-gray-900 dark:text-white">
                            {exp.title} — <span className="text-red-600">{inr(exp.amount)}</span>
                          </h3>
                          <p className="text-xs text-gray-500">
                            Vendor: {exp.vendorName} · Requested by{" "}
                            {exp.requestedBy?.name || "Manager"} · Incurred {exp.incurredAt}
                            {exp.projectTitle ? ` · Project: ${exp.projectTitle}` : ""}
                          </p>
                        </div>

                        {exp.status === "PENDING" && (
                          <div className="flex items-center gap-2">
                            {canApprove ? (
                              <>
                                <button
                                  onClick={() => handleReviewExpense(exp.id, "APPROVE")}
                                  className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                                >
                                  <Check size={13} /> Approve
                                </button>
                                <button
                                  onClick={() => handleReviewExpense(exp.id, "REJECT")}
                                  className="inline-flex items-center gap-1 rounded-xl border border-red-200 px-3 py-2 text-xs font-semibold text-red-600"
                                >
                                  <X size={13} /> Reject
                                </button>
                              </>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-xl bg-gray-100 px-3 py-2 text-[11px] font-semibold text-gray-500 dark:bg-gray-800">
                                <Lock size={12} />{" "}
                                {exp.requiresExecutiveApproval
                                  ? "Requires Finance Director / CFO / CEO"
                                  : "Finance Manager+ Approval"}
                              </span>
                            )}
                          </div>
                        )}
                        {exp.status === "APPROVED" && canApprove && (
                          <button
                            onClick={() => handleReviewExpense(exp.id, "MARK_PAID")}
                            className="inline-flex items-center gap-1 rounded-xl bg-gray-900 px-3.5 py-2 text-xs font-bold text-white dark:bg-white dark:text-gray-900"
                          >
                            <DollarSign size={13} /> Mark Payout Paid
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-6">
                {canManageBilling && (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
                    <div>
                      <h2 className="text-sm font-bold text-gray-900 dark:text-white">
                        Execute Monthly Payroll Run
                      </h2>
                      <p className="text-xs text-gray-500">
                        Snapshot all active employee salaries for monthly disbursement in{" "}
                        <span className="font-mono">/data/payroll_runs.json</span>.
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="month"
                        value={payrollMonth}
                        onChange={(e) => setPayrollMonth(e.target.value)}
                        className="rounded-xl border border-gray-200 px-3 py-2 text-xs dark:border-gray-700 dark:bg-gray-950 dark:text-white"
                      />
                      <button
                        onClick={handleRunPayroll}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-gray-900 px-4 py-2 text-xs font-bold text-white dark:bg-white dark:text-gray-900"
                      >
                        <FileSpreadsheet size={14} /> Run Payroll
                      </button>
                    </div>
                  </div>
                )}

                {payrollRuns.length > 0 && (
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                    {payrollRuns.map((run) => (
                      <div
                        key={run.id}
                        className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-sm font-bold text-gray-900 dark:text-white">
                            {run.month}
                          </span>
                          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                            {run.status}
                          </span>
                        </div>
                        <p className="mt-2 text-lg font-bold text-gray-900 dark:text-white">
                          {inr(run.totalMonthlyDisbursement)}
                        </p>
                        <p className="text-xs text-gray-400">
                          {run.employeeCount} employees · Annualized: {inr(run.totalAnnualCommitment)}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex justify-end">
                  <button
                    onClick={() =>
                      downloadCsv(
                        `kernl-payroll-${payrollMonth}.csv`,
                        ["Employee ID", "Name", "Department", "Role", "Position", "Annual CTC", "Monthly Gross"],
                        payrollRoster.map((r) => [
                          r.employeeId,
                          r.name,
                          r.departmentCode,
                          r.systemRole,
                          r.position,
                          r.salary,
                          r.monthlyGross,
                        ])
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-200"
                  >
                    <Download size={14} /> Export Payroll CSV
                  </button>
                </div>

                <div className="overflow-x-auto rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-gray-100 bg-gray-50 uppercase text-gray-500 dark:border-gray-800 dark:bg-gray-950">
                      <tr>
                        <th className="px-4 py-3">Employee</th>
                        <th className="px-4 py-3">Department</th>
                        <th className="px-4 py-3">Role</th>
                        <th className="px-4 py-3">Annual CTC</th>
                        <th className="px-4 py-3">Monthly Gross</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                      {payrollRoster.map((r) => (
                        <tr key={r.userId}>
                          <td className="px-4 py-3">
                            <span className="font-bold text-gray-900 dark:text-white">
                              {r.name}
                            </span>{" "}
                            <span className="text-blue-600">{r.employeeId}</span>
                            <div className="text-[11px] text-gray-400">{r.position}</div>
                          </td>
                          <td className="px-4 py-3">{r.departmentCode}</td>
                          <td className="px-4 py-3">{r.systemRole}</td>
                          <td className="px-4 py-3 font-semibold">{r.salary}</td>
                          <td className="px-4 py-3 font-bold text-emerald-600">
                            {inr(r.monthlyGross)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </main>
        )}

        {/* Propose Increment Modal */}
        {incModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
            <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-gray-800 dark:bg-gray-950">
              <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4 dark:border-gray-800">
                <h2 className="text-sm font-bold text-gray-900 dark:text-white">
                  Propose Salary Increment
                </h2>
                <button onClick={() => setIncModal(false)} className="text-gray-400">
                  <X size={16} />
                </button>
              </div>
              <form onSubmit={handleCreateIncrement} className="space-y-3 px-6 py-5">
                <select
                  value={incForm.targetUserId}
                  onChange={(e) => setIncForm({ ...incForm, targetUserId: e.target.value })}
                  className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                  required
                >
                  <option value="">Select employee...</option>
                  {proposableEmployees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.name} ({emp.departmentCode} · {emp.salary || "N/A"})
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  placeholder="Proposed Annual Salary (INR numeric)"
                  value={incForm.proposedSalaryNum}
                  onChange={(e) => setIncForm({ ...incForm, proposedSalaryNum: e.target.value })}
                  className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                  required
                />
                <input
                  type="date"
                  value={incForm.effectiveDate}
                  onChange={(e) => setIncForm({ ...incForm, effectiveDate: e.target.value })}
                  className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                  required
                />
                <textarea
                  rows={2}
                  placeholder="Appraisal / increment justification..."
                  value={incForm.reason}
                  onChange={(e) => setIncForm({ ...incForm, reason: e.target.value })}
                  className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                  required
                />
                <button className="w-full rounded-xl bg-gray-900 py-2.5 text-sm font-bold text-white dark:bg-white dark:text-gray-900">
                  <IndianRupee size={13} className="mr-1 inline" /> Submit to Finance
                </button>
              </form>
            </div>
          </div>
        )}

        {/* New Invoice Modal */}
        {invoiceModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
            <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-gray-800 dark:bg-gray-950">
              <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4 dark:border-gray-800">
                <h2 className="text-sm font-bold text-gray-900 dark:text-white">
                  Create Client Invoice / Revenue Entry
                </h2>
                <button onClick={() => setInvoiceModal(false)} className="text-gray-400">
                  <X size={16} />
                </button>
              </div>
              <form onSubmit={handleCreateInvoice} className="space-y-3 px-6 py-5">
                <div className="grid grid-cols-2 gap-3">
                  <input
                    placeholder="INV-B2B-2026-004"
                    value={invForm.invoiceNumber}
                    onChange={(e) => setInvForm({ ...invForm, invoiceNumber: e.target.value })}
                    className="rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                    required
                  />
                  <select
                    value={invForm.revenueStream}
                    onChange={(e) =>
                      setInvForm({
                        ...invForm,
                        revenueStream: e.target.value as RevenueStreamType,
                      })
                    }
                    className="rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                  >
                    <option value="B2B_CONTRACT">B2B Client Contract</option>
                    <option value="B2C_SUBSCRIPTION">B2C Subscription</option>
                  </select>
                </div>
                <input
                  placeholder="Client Name (e.g. Acme Corp)"
                  value={invForm.clientName}
                  onChange={(e) => setInvForm({ ...invForm, clientName: e.target.value })}
                  className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                  required
                />
                <select
                  value={invForm.projectId}
                  onChange={(e) => setInvForm({ ...invForm, projectId: e.target.value })}
                  className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                >
                  <option value="">-- Optional Project Link --</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title} ({p.departmentCode})
                    </option>
                  ))}
                </select>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="number"
                    placeholder="Contract Value (INR)"
                    value={invForm.contractValue}
                    onChange={(e) => setInvForm({ ...invForm, contractValue: e.target.value })}
                    className="rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                    required
                  />
                  <input
                    type="number"
                    placeholder="Invoice Amount (INR)"
                    value={invForm.amount}
                    onChange={(e) => setInvForm({ ...invForm, amount: e.target.value })}
                    className="rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <select
                    value={invForm.status}
                    onChange={(e) =>
                      setInvForm({
                        ...invForm,
                        status: e.target.value as "DRAFT" | "SENT" | "PAID" | "OVERDUE",
                      })
                    }
                    className="rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                  >
                    <option value="SENT">SENT</option>
                    <option value="PAID">PAID</option>
                    <option value="DRAFT">DRAFT</option>
                  </select>
                  <input
                    type="date"
                    value={invForm.dueDate}
                    onChange={(e) => setInvForm({ ...invForm, dueDate: e.target.value })}
                    className="rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                    required
                  />
                </div>
                <button className="w-full rounded-xl bg-gray-900 py-2.5 text-sm font-bold text-white dark:bg-white dark:text-gray-900">
                  Save Invoice
                </button>
              </form>
            </div>
          </div>
        )}

        {/* Submit Expense Modal */}
        {expenseModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
            <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-gray-800 dark:bg-gray-950">
              <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4 dark:border-gray-800">
                <h2 className="text-sm font-bold text-gray-900 dark:text-white">
                  Submit Expense / Vendor Payout
                </h2>
                <button onClick={() => setExpenseModal(false)} className="text-gray-400">
                  <X size={16} />
                </button>
              </div>
              <form onSubmit={handleCreateExpense} className="space-y-3 px-6 py-5">
                <input
                  placeholder="Expense Title"
                  value={expForm.title}
                  onChange={(e) => setExpForm({ ...expForm, title: e.target.value })}
                  className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                  required
                />
                <div className="grid grid-cols-2 gap-3">
                  <select
                    value={expForm.category}
                    onChange={(e) =>
                      setExpForm({ ...expForm, category: e.target.value as ExpenseCategory })
                    }
                    className="rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                  >
                    <option value="CLOUD_INFRA">Cloud Infra</option>
                    <option value="SAAS_LICENSE">SaaS License</option>
                    <option value="VENDOR_PAYOUT">Vendor Payout</option>
                    <option value="REIMBURSEMENT">Reimbursement</option>
                    <option value="MARKETING">Marketing</option>
                    <option value="LEGAL_ADMIN">Legal / Admin</option>
                  </select>
                  <select
                    value={expForm.departmentCode}
                    onChange={(e) => setExpForm({ ...expForm, departmentCode: e.target.value })}
                    className="rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                  >
                    <option value="IT">IT</option>
                    <option value="HR">HR</option>
                    <option value="LAW">LAW</option>
                    <option value="FINANCE">FINANCE</option>
                    <option value="ADMIN">ADMIN</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    placeholder="Vendor Name"
                    value={expForm.vendorName}
                    onChange={(e) => setExpForm({ ...expForm, vendorName: e.target.value })}
                    className="rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                    required
                  />
                  <input
                    type="number"
                    placeholder="Amount (INR)"
                    value={expForm.amount}
                    onChange={(e) => setExpForm({ ...expForm, amount: e.target.value })}
                    className="rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                    required
                  />
                </div>
                <input
                  type="date"
                  value={expForm.incurredAt}
                  onChange={(e) => setExpForm({ ...expForm, incurredAt: e.target.value })}
                  className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                  required
                />
                <button className="w-full rounded-xl bg-gray-900 py-2.5 text-sm font-bold text-white dark:bg-white dark:text-gray-900">
                  Submit for Approval
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    </ProtectedRoute>
  );
}
