"use client";

import { useCallback, useEffect, useState } from "react";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import Navbar from "@/components/ui/Navbar";
import useAuth from "@/hooks/useAuth";
import { isAuditor, isGlobalController } from "@/lib/rbac";
import type {
  ApprovalRequestRecord,
  ApprovalRequestType,
  ApprovalWorkflowRecord,
  Priority,
} from "@/lib/org-types";
import toast from "react-hot-toast";
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  FileCheck2,
  Plus,
  RotateCcw,
  X,
  XCircle,
} from "lucide-react";

interface EnrichedApprovalRequest extends ApprovalRequestRecord {
  requestedByName: string;
  requestedByRole: string;
  workflowName: string;
  currentStepName: string;
  canCurrentUserApprove: boolean;
}

const STATUS_STYLE: Record<string, string> = {
  DRAFT: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300",
  SUBMITTED: "bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300",
  UNDER_REVIEW: "bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300",
  APPROVED: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300",
  REJECTED: "bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300",
  RETURNED: "bg-orange-50 text-orange-700 dark:bg-orange-950/60 dark:text-orange-300",
  CANCELLED: "bg-gray-200 text-gray-600 dark:bg-gray-800 dark:text-gray-400",
  ESCALATED: "bg-purple-50 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300",
};

export default function ApprovalsPage() {
  const { user } = useAuth();
  const [workflows, setWorkflows] = useState<ApprovalWorkflowRecord[]>([]);
  const [requests, setRequests] = useState<EnrichedApprovalRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState("ALL");
  const [busyId, setBusyId] = useState<string | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState<{
    requestType: ApprovalRequestType;
    title: string;
    description: string;
    priority: Priority;
    amountInr: string;
  }>({
    requestType: "EXPENSE",
    title: "",
    description: "",
    priority: "MEDIUM",
    amountInr: "",
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/approvals");
      if (res.ok) {
        const data = await res.json();
        setWorkflows(data.workflows ?? []);
        setRequests(data.requests ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSubmitRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const parsedAmount = form.amountInr.trim() ? Number(form.amountInr) : null;
      const res = await fetch("/api/approvals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requestType: form.requestType,
          title: form.title,
          description: form.description,
          priority: form.priority,
          amountInr: parsedAmount,
          submitImmediately: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to submit approval request");
      toast.success(`Submitted ${data.requestNumber}`);
      setCreateOpen(false);
      setForm({ requestType: "EXPENSE", title: "", description: "", priority: "MEDIUM", amountInr: "" });
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Submission failed");
    }
  };

  const handleDecision = async (
    id: string,
    action: "APPROVE" | "REJECT" | "RETURN" | "ESCALATE" | "CANCEL"
  ) => {
    setBusyId(id);
    try {
      const res = await fetch(`/api/approvals/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Action blocked");
      toast.success(`Request updated: ${data.status}`);
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Decision failed");
    } finally {
      setBusyId(null);
    }
  };

  const filtered = requests.filter((r) =>
    filterStatus === "ALL" ? true : r.status === filterStatus
  );

  const auditorReadOnly = user ? isAuditor(user) : false;
  const canConfigWf = user ? isGlobalController(user) : false;
  const [wfOpen, setWfOpen] = useState(false);
  const [wfForm, setWfForm] = useState({
    requestType: "EXPENSE" as ApprovalRequestType,
    name: "",
    description: "",
    step1Name: "Department Manager Check",
    step1Dept: "REPORTING_MANAGER",
  });

  const handleCreateWorkflow = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/v1/approvals/workflows", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        requestType: wfForm.requestType,
        name: wfForm.name,
        description: wfForm.description,
        steps: [
          {
            stepOrder: 1,
            stepName: wfForm.step1Name,
            approverDepartment: wfForm.step1Dept,
            minRole: "MANAGER",
          },
        ],
      }),
    });
    const out = await res.json();
    if (!res.ok) return toast.error(out.error || "Failed to configure workflow");
    toast.success(`Configured workflow "${out.name}"`);
    setWfOpen(false);
    setWfForm({ ...wfForm, name: "", description: "" });
    await loadData();
  };

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
        <Navbar />
        <main className="mx-auto max-w-7xl px-4 py-8 md:px-8">
          <div className="mb-6 flex flex-col justify-between gap-4 border-b border-gray-200 pb-5 sm:flex-row sm:items-center dark:border-gray-800">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                Centralized Approval Workflow Engine
              </h1>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Multi-stage approvals with delegated monetary limits, separation of duties, and immutable audit trails.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {canConfigWf && (
                <button
                  onClick={() => setWfOpen(true)}
                  className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3.5 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-200"
                >
                  Configure Workflow
                </button>
              )}
              {!auditorReadOnly && (
                <button
                  onClick={() => setCreateOpen(true)}
                  className="inline-flex items-center gap-2 rounded-lg bg-gray-900 px-4 py-2 text-xs font-semibold text-white hover:bg-gray-800 dark:bg-white dark:text-gray-900"
                >
                  <Plus size={14} />
                  New Approval Request
                </button>
              )}
            </div>
          </div>

          {/* Configured Workflow Templates */}
          <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {workflows.map((wf) => (
              <div
                key={wf.id}
                className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900"
              >
                <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  {wf.requestType.replace("_", " ")}
                </span>
                <p className="mt-1 text-sm font-semibold text-gray-900 dark:text-white">
                  {wf.name}
                </p>
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{wf.description}</p>
              </div>
            ))}
          </div>

          {/* Status Filter */}
          <div className="mb-4 flex flex-wrap gap-2">
            {["ALL", "SUBMITTED", "UNDER_REVIEW", "ESCALATED", "RETURNED", "APPROVED", "REJECTED"].map(
              (s) => (
                <button
                  key={s}
                  onClick={() => setFilterStatus(s)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    filterStatus === s
                      ? "bg-gray-900 text-white dark:bg-white dark:text-gray-900"
                      : "border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-300"
                  }`}
                >
                  {s.replace("_", " ")}
                </button>
              )
            )}
          </div>

          {/* Requests Feed */}
          {loading ? (
            <div className="h-48 animate-pulse rounded-xl bg-gray-200 dark:bg-gray-900" />
          ) : (
            <div className="space-y-4">
              {filtered.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs dark:border-gray-800 dark:bg-gray-900"
                >
                  <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-400">
                          {item.requestNumber}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            STATUS_STYLE[item.status] ?? STATUS_STYLE.SUBMITTED
                          }`}
                        >
                          {item.status.replace("_", " ")}
                        </span>
                        <span className="rounded bg-gray-100 px-2 py-0.5 text-[10px] font-bold text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                          {item.departmentCode} · {item.workflowName}
                        </span>
                        {item.amountInr !== null && (
                          <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                            ₹{item.amountInr.toLocaleString("en-IN")}
                          </span>
                        )}
                      </div>
                      <h3 className="mt-2 text-base font-bold text-gray-900 dark:text-white">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-xs text-gray-600 dark:text-gray-300">
                        {item.description}
                      </p>
                      <p className="mt-2 flex flex-wrap items-center gap-3 text-xs text-gray-500">
                        <span>
                          Requested by <strong className="text-gray-800 dark:text-gray-200">{item.requestedByName}</strong> ({item.requestedByRole})
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock size={12} /> Current Stage: Step {item.currentStepOrder} —{" "}
                          {item.currentStepName}
                        </span>
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {item.canCurrentUserApprove && (
                        <>
                          <button
                            disabled={busyId === item.id}
                            onClick={() => handleDecision(item.id, "APPROVE")}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                          >
                            <CheckCircle2 size={13} /> Approve Step
                          </button>
                          <button
                            disabled={busyId === item.id}
                            onClick={() => handleDecision(item.id, "RETURN")}
                            className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100 disabled:opacity-50 dark:border-amber-900 dark:bg-amber-950/60 dark:text-amber-300"
                          >
                            <RotateCcw size={13} /> Return
                          </button>
                          <button
                            disabled={busyId === item.id}
                            onClick={() => handleDecision(item.id, "ESCALATE")}
                            className="inline-flex items-center gap-1 rounded-lg border border-purple-200 bg-purple-50 px-3 py-1.5 text-xs font-semibold text-purple-700 hover:bg-purple-100 disabled:opacity-50 dark:border-purple-900 dark:bg-purple-950/50 dark:text-purple-300"
                          >
                            <ArrowUpRight size={13} /> Escalate
                          </button>
                          <button
                            disabled={busyId === item.id}
                            onClick={() => handleDecision(item.id, "REJECT")}
                            className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
                          >
                            <XCircle size={13} /> Reject
                          </button>
                        </>
                      )}

                      {user &&
                        item.requestedById === user.id &&
                        !["APPROVED", "REJECTED", "CANCELLED"].includes(item.status) && (
                          <button
                            disabled={busyId === item.id}
                            onClick={() => handleDecision(item.id, "CANCEL")}
                            className="inline-flex items-center gap-1 rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-100 dark:border-gray-700 dark:text-gray-300"
                          >
                            Cancel Request
                          </button>
                        )}
                    </div>
                  </div>

                  {/* Immutable Approval History Trail */}
                  <div className="mt-4 border-t border-gray-100 pt-3 dark:border-gray-800">
                    <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-gray-400">
                      <FileCheck2 size={12} /> Immutable Approval History
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {item.history.map((h) => (
                        <div
                          key={h.id}
                          className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-1.5 text-xs dark:border-gray-800 dark:bg-gray-950"
                        >
                          <span className="font-semibold text-gray-900 dark:text-white">
                            {h.stepName}
                          </span>{" "}
                          · <span className="text-indigo-600 dark:text-indigo-400">{h.decision}</span>{" "}
                          by {h.actorName} ({h.actorRole})
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ))}

              {filtered.length === 0 && (
                <div className="rounded-xl border border-dashed border-gray-200 bg-white p-10 text-center text-sm text-gray-500 dark:border-gray-800 dark:bg-gray-900">
                  <AlertTriangle size={20} className="mx-auto mb-2 text-gray-400" />
                  No approval requests match this filter inside your access boundary.
                </div>
              )}
            </div>
          )}

          {/* Create Request Modal */}
          {createOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
              <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-xl dark:border-gray-800 dark:bg-gray-900">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-base font-bold text-gray-900 dark:text-white">
                    Submit Approval Workflow Request
                  </h2>
                  <button
                    onClick={() => setCreateOpen(false)}
                    className="rounded p-1 text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"
                  >
                    <X size={16} />
                  </button>
                </div>
                <form onSubmit={handleSubmitRequest} className="space-y-4">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-gray-700 dark:text-gray-300">
                      Workflow Type
                    </label>
                    <select
                      value={form.requestType}
                      onChange={(e) =>
                        setForm({ ...form, requestType: e.target.value as ApprovalRequestType })
                      }
                      className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-950"
                    >
                      <option value="EXPENSE">Expense Reimbursement</option>
                      <option value="PURCHASE_REQUEST">Procurement Purchase Request</option>
                      <option value="LEAVE">Leave Approval</option>
                      <option value="CLIENT_CONTRACT">Client Contract Sign-off</option>
                      <option value="IT_ACCESS">IT Access Request</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-gray-700 dark:text-gray-300">
                      Title
                    </label>
                    <input
                      required
                      value={form.title}
                      onChange={(e) => setForm({ ...form, title: e.target.value })}
                      className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-950"
                      placeholder="Q1 Cloud Security Audit Tooling"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-gray-700 dark:text-gray-300">
                        Priority
                      </label>
                      <select
                        value={form.priority}
                        onChange={(e) => setForm({ ...form, priority: e.target.value as Priority })}
                        className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-950"
                      >
                        <option value="LOW">LOW</option>
                        <option value="MEDIUM">MEDIUM</option>
                        <option value="HIGH">HIGH</option>
                        <option value="URGENT">URGENT</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-gray-700 dark:text-gray-300">
                        Amount (₹ INR)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={form.amountInr}
                        onChange={(e) => setForm({ ...form, amountInr: e.target.value })}
                        className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-950"
                        placeholder="Optional"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-gray-700 dark:text-gray-300">
                      Justification
                    </label>
                    <textarea
                      required
                      rows={3}
                      value={form.description}
                      onChange={(e) => setForm({ ...form, description: e.target.value })}
                      className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-950"
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setCreateOpen(false)}
                      className="rounded-lg border border-gray-200 px-3.5 py-2 text-xs font-semibold dark:border-gray-700"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="rounded-lg bg-gray-900 px-4 py-2 text-xs font-semibold text-white dark:bg-white dark:text-gray-900"
                    >
                      Submit Workflow
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Configure Workflow Modal (Admin / CEO) */}
          {wfOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
              <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-xl dark:border-gray-800 dark:bg-gray-900">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-base font-bold text-gray-900 dark:text-white">
                    Configure Approval Workflow
                  </h2>
                  <button
                    onClick={() => setWfOpen(false)}
                    className="rounded p-1 text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"
                  >
                    <X size={16} />
                  </button>
                </div>
                <form onSubmit={handleCreateWorkflow} className="space-y-3 text-xs">
                  <select
                    value={wfForm.requestType}
                    onChange={(e) =>
                      setWfForm({ ...wfForm, requestType: e.target.value as ApprovalRequestType })
                    }
                    className="w-full rounded-lg border border-gray-200 px-3 py-2 dark:border-gray-700 dark:bg-gray-950"
                  >
                    <option value="EXPENSE">EXPENSE</option>
                    <option value="PURCHASE_REQUEST">PURCHASE_REQUEST</option>
                    <option value="LEAVE">LEAVE</option>
                    <option value="CLIENT_CONTRACT">CLIENT_CONTRACT</option>
                    <option value="IT_ACCESS">IT_ACCESS</option>
                  </select>
                  <input
                    required
                    placeholder="Workflow Name"
                    value={wfForm.name}
                    onChange={(e) => setWfForm({ ...wfForm, name: e.target.value })}
                    className="w-full rounded-lg border border-gray-200 px-3 py-2 dark:border-gray-700 dark:bg-gray-950"
                  />
                  <input
                    required
                    placeholder="Description"
                    value={wfForm.description}
                    onChange={(e) => setWfForm({ ...wfForm, description: e.target.value })}
                    className="w-full rounded-lg border border-gray-200 px-3 py-2 dark:border-gray-700 dark:bg-gray-950"
                  />
                  <input
                    required
                    placeholder="Stage 1 Name"
                    value={wfForm.step1Name}
                    onChange={(e) => setWfForm({ ...wfForm, step1Name: e.target.value })}
                    className="w-full rounded-lg border border-gray-200 px-3 py-2 dark:border-gray-700 dark:bg-gray-950"
                  />
                  <input
                    required
                    placeholder="Stage 1 Dept (REPORTING_MANAGER, FINANCE, HR, LAW)"
                    value={wfForm.step1Dept}
                    onChange={(e) => setWfForm({ ...wfForm, step1Dept: e.target.value })}
                    className="w-full rounded-lg border border-gray-200 px-3 py-2 dark:border-gray-700 dark:bg-gray-950"
                  />
                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setWfOpen(false)}
                      className="rounded-lg border px-3 py-1.5"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="rounded-lg bg-indigo-600 px-4 py-1.5 font-semibold text-white"
                    >
                      Save Workflow
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </main>
      </div>
    </ProtectedRoute>
  );
}
