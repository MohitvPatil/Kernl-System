"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import Navbar from "@/components/ui/Navbar";
import useAuth from "@/hooks/useAuth";
import type { EmployeeView, LeaveType, SystemRole } from "@/lib/org-types";
import {
  ALL_ROLES,
  ROLE_META,
  canApproveLeaveRequest,
  canApproveStaffingRequests,
  canProposeSalaryIncrement,
  canRequestStaffingFromHR,
} from "@/lib/rbac";
import HrExtendedTabs from "@/components/ems/HrExtendedTabs";
import toast from "react-hot-toast";
import {
  BriefcaseBusiness,
  CalendarDays,
  Check,
  ExternalLink,
  FileText,
  IndianRupee,
  MessageSquare,
  Plus,
  RefreshCw,
  UserPlus,
  X,
} from "lucide-react";

interface LeaveRequestItem {
  id: string;
  userId: string;
  departmentCode: string;
  leaveType: LeaveType;
  startDate: string;
  endDate: string;
  days: number;
  reason: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  reviewedById: string | null;
  reviewNotes: string | null;
  createdAt: string;
  employeeName?: string;
  position?: string;
  reviewedByName?: string | null;
}

interface StaffingRequestItem {
  id: string;
  type: "NEW_HIRE" | "TRANSFER";
  status: "PENDING" | "APPROVED" | "REJECTED" | "COMPLETED";
  requestedById: string;
  targetProjectId: string;
  targetProjectTitle: string;
  departmentCode: string;
  targetUserId: string | null;
  requestedRole: SystemRole;
  requestedPosition: string;
  skills: string;
  notes: string;
  reviewNotes: string | null;
  createdAt: string;
  requestedBy: { id: string; name: string; position: string; departmentCode: string } | null;
  targetUser: {
    id: string;
    employeeId: string;
    name: string;
    position: string;
    departmentCode: string;
    teamStatus: string | null;
    currentProjectId: string | null;
  } | null;
  reviewedBy: { id: string; name: string } | null;
  fulfilledUser: { id: string; employeeId: string; name: string } | null;
}

interface ProjectOption {
  id: string;
  title: string;
  departmentCode: string;
}

export default function HRPortalPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState<"requests" | "directory" | "leaves" | "extended">("requests");
  const [requests, setRequests] = useState<StaffingRequestItem[]>([]);
  const [leaves, setLeaves] = useState<LeaveRequestItem[]>([]);
  const [employees, setEmployees] = useState<EmployeeView[]>([]);
  const [projects, setProjects] = useState<ProjectOption[]>([]);
  const [benchFilter, setBenchFilter] = useState<"ALL" | "NULL" | "ASSIGNED">("ALL");
  const [loading, setLoading] = useState(true);
  const [leaveModalOpen, setLeaveModalOpen] = useState(false);
  const [leaveForm, setLeaveForm] = useState({
    leaveType: "ANNUAL" as LeaveType,
    startDate: "2026-05-04",
    endDate: "2026-05-06",
    days: "3",
    reason: "",
  });

  // New Staffing Request Modal (for IT Managers / Directors / CXOs)
  const [reqModalOpen, setReqModalOpen] = useState(false);
  const [reqForm, setReqForm] = useState({
    type: "NEW_HIRE" as "NEW_HIRE" | "TRANSFER",
    targetProjectId: "",
    targetUserId: "",
    requestedRole: "MID" as SystemRole,
    requestedPosition: "",
    skills: "",
    notes: "",
  });

  // Fulfill New Hire Modal (for HR Approvers)
  const [hireTargetReq, setHireTargetReq] = useState<StaffingRequestItem | null>(null);
  const [directHireOpen, setDirectHireOpen] = useState(false);
  const [hireForm, setHireForm] = useState({
    employeeId: "",
    name: "",
    email: "",
    password: "",
    systemRole: "MID" as SystemRole,
    departmentCode: "IT",
    position: "",
    salary: "₹12,00,000",
    assignImmediately: true,
  });

  // Propose Salary Increment to Finance Modal
  const [incTarget, setIncTarget] = useState<EmployeeView | null>(null);
  const [incForm, setIncForm] = useState({
    proposedSalaryNum: "",
    effectiveDate: "2026-06-01",
    reason: "",
  });

  const isHRApprover = user ? canApproveStaffingRequests(user) : false;
  const canRequest = user ? canRequestStaffingFromHR(user) : false;

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [empRes, projRes, reqRes, leaveRes] = await Promise.all([
        fetch("/api/employees"),
        fetch("/api/projects"),
        fetch("/api/hr/requests"),
        fetch("/api/hr/leaves"),
      ]);
      if (empRes.ok) setEmployees(await empRes.json());
      if (projRes.ok) {
        const pData = await projRes.json();
        setProjects(Array.isArray(pData) ? pData : []);
      }
      if (reqRes.ok) {
        setRequests(await reqRes.json());
      } else {
        setRequests([]);
      }
      if (leaveRes.ok) {
        setLeaves(await leaveRes.json());
      } else {
        setLeaves([]);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleApplyLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/hr/leaves", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...leaveForm,
        days: Number(leaveForm.days) || 1,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.message || "Leave application failed");
      return;
    }
    toast.success("Leave request submitted");
    setLeaveModalOpen(false);
    setLeaveForm({ leaveType: "ANNUAL", startDate: "2026-05-04", endDate: "2026-05-06", days: "3", reason: "" });
    await loadAll();
  };

  const handleReviewLeave = async (id: string, action: "APPROVE" | "REJECT") => {
    const reviewNotes =
      action === "REJECT" ? window.prompt("Optional note:") || "Declined" : undefined;
    const res = await fetch("/api/hr/leaves", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, action, reviewNotes }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.message || "Could not review leave");
      return;
    }
    toast.success(`Leave ${action === "APPROVE" ? "approved" : "rejected"}`);
    await loadAll();
  };

  const handleProposeIncrement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!incTarget) return;
    const proposedNum = Number(incForm.proposedSalaryNum);
    if (!Number.isFinite(proposedNum) || proposedNum <= 0) {
      toast.error("Enter a valid numeric proposed annual salary");
      return;
    }

    const res = await fetch("/api/finance/increments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        targetUserId: incTarget.id,
        proposedSalaryNum: proposedNum,
        effectiveDate: incForm.effectiveDate,
        reason: incForm.reason,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.message || "Failed to submit increment request");
      return;
    }
    toast.success(`Increment proposal (${data.incrementPercent}%) sent to Finance for approval`);
    setIncTarget(null);
    setIncForm({ proposedSalaryNum: "", effectiveDate: "2026-06-01", reason: "" });
  };

  const handleSubmitRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/hr/requests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(reqForm),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.message || "Failed to submit request");
      return;
    }
    toast.success("Staffing request sent to HR");
    setReqModalOpen(false);
    setReqForm({
      type: "NEW_HIRE",
      targetProjectId: projects[0]?.id || "",
      targetUserId: "",
      requestedRole: "MID",
      requestedPosition: "",
      skills: "",
      notes: "",
    });
    await loadAll();
  };

  const handleApproveTransfer = async (reqItem: StaffingRequestItem) => {
    const res = await fetch(`/api/hr/requests/${reqItem.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "APPROVE_TRANSFER" }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.message || "Transfer failed");
      return;
    }
    toast.success("Transfer approved and team assignment updated");
    await loadAll();
  };

  const handleReject = async (reqItem: StaffingRequestItem) => {
    const reason = window.prompt("Reason for rejecting request (optional):") || "Declined by HR";
    const res = await fetch(`/api/hr/requests/${reqItem.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "REJECT", reviewNotes: reason }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.message || "Reject failed");
      return;
    }
    toast.success("Request rejected");
    await loadAll();
  };

  const handleFulfillNewHire = async (e: React.FormEvent) => {
    e.preventDefault();
    if (hireTargetReq) {
      const res = await fetch(`/api/hr/requests/${hireTargetReq.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "FULFILL_NEW_HIRE",
          assignImmediately: hireForm.assignImmediately,
          hire: {
            employeeId: hireForm.employeeId,
            name: hireForm.name,
            email: hireForm.email,
            password: hireForm.password.trim() || undefined,
            systemRole: hireForm.systemRole,
            departmentCode: hireForm.departmentCode,
            position: hireForm.position,
            salary: hireForm.salary,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.message || "Hire failed");
        return;
      }
      toast.success(`Hired ${hireForm.name} and fulfilled request`);
      setHireTargetReq(null);
      await loadAll();
      return;
    }

    // Direct HR hire onto bench (teamStatus: null)
    const res = await fetch("/api/employees", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        employeeId: hireForm.employeeId,
        name: hireForm.name,
        email: hireForm.email,
        password: hireForm.password.trim() || undefined,
        systemRole: hireForm.systemRole,
        departmentCode: hireForm.departmentCode,
        position: hireForm.position,
        salary: hireForm.salary,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.message || "Hiring failed");
      return;
    }
    toast.success(`Hired ${data.name} (${data.employeeId}) onto available bench (teamStatus: null)`);
    setDirectHireOpen(false);
    await loadAll();
  };

  const filteredEmployees = employees.filter((e) => {
    if (benchFilter === "NULL") return e.teamStatus === null;
    if (benchFilter === "ASSIGNED") return e.teamStatus !== null;
    return true;
  });

  const benchCount = employees.filter((e) => e.teamStatus === null).length;
  const pendingCount = requests.filter((r) => r.status === "PENDING").length;

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-gray-50 transition-colors dark:bg-gray-950">
        <Navbar />

        <main className="mx-auto max-w-7xl px-4 py-8 md:px-8">
          <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
                <BriefcaseBusiness size={24} />
                HR Portal & Staffing Desk
              </h1>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Manage hiring, cross-team transfers, bench availability (`teamStatus: null`), and
                employee PDF resumes.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setLeaveModalOpen(true)}
                className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-800 hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-900 dark:text-white"
              >
                <CalendarDays size={15} />
                Apply Leave / WFH
              </button>
              {canRequest && (
                <button
                  onClick={() => {
                    setReqForm((prev) => ({
                      ...prev,
                      targetProjectId: projects[0]?.id || "",
                    }));
                    setReqModalOpen(true);
                  }}
                  className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-800 hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                >
                  <Plus size={15} />
                  Request Staff from HR
                </button>
              )}
              {isHRApprover && (
                <button
                  onClick={() => {
                    setHireTargetReq(null);
                    setHireForm({
                      employeeId: "",
                      name: "",
                      email: "",
                      password: "",
                      systemRole: "MID",
                      departmentCode: "IT",
                      position: "",
                      salary: "₹12,00,000",
                      assignImmediately: false,
                    });
                    setDirectHireOpen(true);
                  }}
                  className="inline-flex items-center gap-2 rounded-xl bg-gray-900 px-4 py-2.5 text-sm font-bold text-white hover:bg-gray-800 dark:bg-white dark:text-gray-900"
                >
                  <UserPlus size={15} />
                  Hire New Employee
                </button>
              )}
            </div>
          </div>

          {/* Summary Strip */}
          <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
              <p className="text-xs text-gray-500">Pending HR Requests</p>
              <p className="mt-1 text-2xl font-bold text-amber-600">{pendingCount}</p>
            </div>
            <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
              <p className="text-xs text-gray-500">Available Bench (teamStatus: null)</p>
              <p className="mt-1 text-2xl font-bold text-emerald-600">{benchCount}</p>
            </div>
            <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
              <p className="text-xs text-gray-500">Assigned to Teams</p>
              <p className="mt-1 text-2xl font-bold text-blue-600">
                {employees.length - benchCount}
              </p>
            </div>
            <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
              <p className="text-xs text-gray-500">Resumes Uploaded (PDF)</p>
              <p className="mt-1 text-2xl font-bold text-gray-900 dark:text-white">
                {employees.filter((e) => Boolean(e.resumeFileName)).length}
              </p>
            </div>
          </div>

          {/* Tabs */}
          <div className="mb-6 flex gap-2 border-b border-gray-200 pb-3 dark:border-gray-800">
            <button
              onClick={() => setTab("requests")}
              className={`rounded-lg px-4 py-2 text-xs font-bold ${
                tab === "requests"
                  ? "bg-gray-900 text-white dark:bg-white dark:text-gray-900"
                  : "text-gray-500 hover:bg-gray-100 dark:text-gray-400"
              }`}
            >
              Manager Staffing Requests ({requests.length})
            </button>
            <button
              onClick={() => setTab("directory")}
              className={`rounded-lg px-4 py-2 text-xs font-bold ${
                tab === "directory"
                  ? "bg-gray-900 text-white dark:bg-white dark:text-gray-900"
                  : "text-gray-500 hover:bg-gray-100 dark:text-gray-400"
              }`}
            >
              Bench & Employee Lifecycle ({employees.length})
            </button>
            <button
              onClick={() => setTab("leaves")}
              className={`rounded-lg px-4 py-2 text-xs font-bold ${
                tab === "leaves"
                  ? "bg-gray-900 text-white dark:bg-white dark:text-gray-900"
                  : "text-gray-500 hover:bg-gray-100 dark:text-gray-400"
              }`}
            >
              Leaves &amp; WFH ({leaves.length})
            </button>
            <button
              onClick={() => setTab("extended")}
              className={`rounded-lg px-4 py-2 text-xs font-bold ${
                tab === "extended"
                  ? "bg-gray-900 text-white dark:bg-white dark:text-gray-900"
                  : "text-gray-500 hover:bg-gray-100 dark:text-gray-400"
              }`}
            >
              ATS, Appraisals &amp; Grievances
            </button>
          </div>

          {loading ? (
            <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center text-sm text-gray-400 dark:border-gray-800 dark:bg-gray-900">
              Loading HR workflows from /data...
            </div>
          ) : tab === "requests" ? (
            requests.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-gray-200 bg-white p-12 text-center text-sm text-gray-400 dark:border-gray-800 dark:bg-gray-900">
                {canRequest || isHRApprover
                  ? "No staffing requests yet."
                  : "Staffing requests are visible to Managers+ and HR."}
              </div>
            ) : (
              <div className="space-y-4">
                {requests.map((r) => (
                  <div
                    key={r.id}
                    className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900"
                  >
                    <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                              r.type === "NEW_HIRE"
                                ? "bg-purple-50 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300"
                                : "bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300"
                            }`}
                          >
                            {r.type === "NEW_HIRE" ? "New Hire" : "Cross-Team Transfer"}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                              r.status === "PENDING"
                                ? "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400"
                                : r.status === "COMPLETED"
                                  ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400"
                                  : "bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-400"
                            }`}
                          >
                            {r.status}
                          </span>
                          <span className="text-xs text-gray-400">
                            {new Date(r.createdAt).toLocaleDateString()}
                          </span>
                        </div>

                        <h3 className="text-base font-bold text-gray-900 dark:text-white">
                          {r.requestedPosition}{" "}
                          <span className="text-xs font-semibold text-gray-400">
                            ({r.requestedRole})
                          </span>
                        </h3>
                        <p className="text-xs text-gray-600 dark:text-gray-300">
                          Project:{" "}
                          <Link
                            href={`/projects/${r.targetProjectId}`}
                            className="font-semibold text-blue-600 hover:underline"
                          >
                            {r.targetProjectTitle}
                          </Link>{" "}
                          · Requested by{" "}
                          <span className="font-semibold">{r.requestedBy?.name || "Manager"}</span>
                        </p>
                        {r.targetUser && (
                          <p className="text-xs text-gray-500">
                            Employee to transfer:{" "}
                            <span className="font-semibold text-gray-800 dark:text-gray-200">
                              {r.targetUser.name} ({r.targetUser.employeeId})
                            </span>{" "}
                            · Current status: {r.targetUser.teamStatus ?? "null (bench)"}
                          </p>
                        )}
                        {r.skills && (
                          <p className="text-xs text-gray-500">Skills: {r.skills}</p>
                        )}
                        {r.notes && (
                          <p className="text-xs text-gray-600 dark:text-gray-400">“{r.notes}”</p>
                        )}
                        {r.fulfilledUser && (
                          <p className="text-xs font-semibold text-emerald-600">
                            Fulfilled with: {r.fulfilledUser.name} ({r.fulfilledUser.employeeId})
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {r.requestedBy && (
                          <Link
                            href={`/chat?roomType=DM&peerId=${r.requestedBy.id}`}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
                          >
                            <MessageSquare size={13} />
                            Chat
                          </Link>
                        )}

                        {isHRApprover && r.status === "PENDING" && (
                          <>
                            {r.type === "TRANSFER" ? (
                              <button
                                onClick={() => handleApproveTransfer(r)}
                                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                              >
                                <RefreshCw size={13} />
                                Approve Transfer
                              </button>
                            ) : (
                              <button
                                onClick={() => {
                                  setHireTargetReq(r);
                                  setHireForm({
                                    employeeId: "",
                                    name: "",
                                    email: "",
                                    password: "",
                                    systemRole: r.requestedRole,
                                    departmentCode: r.departmentCode,
                                    position: r.requestedPosition,
                                    salary: "₹14,00,000",
                                    assignImmediately: true,
                                  });
                                  setDirectHireOpen(true);
                                }}
                                className="inline-flex items-center gap-1.5 rounded-xl bg-gray-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-gray-800 dark:bg-white dark:text-gray-900"
                              >
                                <Check size={13} />
                                Hire & Assign
                              </button>
                            )}
                            <button
                              onClick={() => handleReject(r)}
                              className="inline-flex items-center gap-1 rounded-xl border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 dark:border-red-900/40 dark:hover:bg-red-950/30"
                            >
                              <X size={13} />
                              Reject
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : tab === "extended" ? (
            <HrExtendedTabs canManageHr={Boolean(isHRApprover)} />
          ) : tab === "directory" ? (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {[
                  { id: "ALL", label: `All (${employees.length})` },
                  { id: "NULL", label: `Bench / Available (teamStatus: null) (${benchCount})` },
                  { id: "ASSIGNED", label: `Assigned (${employees.length - benchCount})` },
                ].map((f) => (
                  <button
                    key={f.id}
                    onClick={() => setBenchFilter(f.id as typeof benchFilter)}
                    className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold ${
                      benchFilter === f.id
                        ? "bg-gray-900 text-white dark:bg-white dark:text-gray-900"
                        : "border border-gray-200 bg-white text-gray-600 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-300"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="overflow-x-auto rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-gray-100 bg-gray-50 uppercase tracking-wider text-gray-500 dark:border-gray-800 dark:bg-gray-950">
                    <tr>
                      <th className="px-4 py-3">Employee</th>
                      <th className="px-4 py-3">Dept / Role</th>
                      <th className="px-4 py-3">Team Status</th>
                      <th className="px-4 py-3">Tasks (Done / On It / Sched)</th>
                      <th className="px-4 py-3">PDF Resume</th>
                      <th className="px-4 py-3 text-right">Contact</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {filteredEmployees.map((emp) => (
                      <tr key={emp.id}>
                        <td className="px-4 py-3">
                          <div className="font-bold text-gray-900 dark:text-white">
                            {emp.name}{" "}
                            <span className="text-blue-600 dark:text-blue-400">
                              {emp.employeeId}
                            </span>
                          </div>
                          <div className="text-gray-500">{emp.position}</div>
                        </td>
                        <td className="px-4 py-3">
                          <span className="rounded bg-gray-100 px-2 py-0.5 font-semibold text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                            {emp.departmentCode} · {emp.systemRole}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          {emp.teamStatus === null ? (
                            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400">
                              null (Bench / Available)
                            </span>
                          ) : (
                            <span className="rounded-full bg-blue-50 px-2.5 py-0.5 font-semibold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                              {emp.currentTeamPosition || emp.teamStatus}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 font-mono text-gray-700 dark:text-gray-300">
                          {emp.taskStats
                            ? `${emp.taskStats.completed} / ${emp.taskStats.onIt} / ${emp.taskStats.scheduled}`
                            : "0 / 0 / 0"}
                        </td>
                        <td className="px-4 py-3">
                          {emp.resumeFileName ? (
                            <a
                              href={`/api/employees/${emp.id}/resume`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 font-semibold text-blue-600 hover:underline"
                            >
                              <FileText size={13} />
                              {emp.resumeFileName}
                              <ExternalLink size={11} />
                            </a>
                          ) : (
                            <span className="text-gray-400">Not uploaded</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            {user && canProposeSalaryIncrement(user, emp) && (
                              <button
                                onClick={() => {
                                  const curr = Number((emp.salary || "0").replace(/[^0-9]/g, "")) || 0;
                                  setIncTarget(emp);
                                  setIncForm({
                                    proposedSalaryNum: curr ? String(Math.round(curr * 1.15)) : "",
                                    effectiveDate: "2026-06-01",
                                    reason: "",
                                  });
                                }}
                                className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 px-2.5 py-1 font-semibold text-emerald-700 hover:bg-emerald-50 dark:border-emerald-900/40 dark:text-emerald-400"
                              >
                                <IndianRupee size={12} /> Increment
                              </button>
                            )}
                            <Link
                              href={`/chat?roomType=DM&peerId=${emp.id}`}
                              className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1 font-semibold text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200"
                            >
                              <MessageSquare size={12} /> DM
                            </Link>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {leaves.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-gray-200 bg-white p-12 text-center text-sm text-gray-400 dark:border-gray-800 dark:bg-gray-900">
                  No leave or WFH requests logged yet.
                </div>
              ) : (
                leaves.map((lv) => {
                  const canReview =
                    user &&
                    lv.status === "PENDING" &&
                    canApproveLeaveRequest(user, lv.departmentCode, lv.userId);
                  return (
                    <div
                      key={lv.id}
                      className="flex flex-col justify-between gap-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900 md:flex-row md:items-center"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded bg-gray-100 px-2 py-0.5 text-[10px] font-bold text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                            {lv.leaveType} · {lv.days}d
                          </span>
                          <span className="rounded bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                            {lv.departmentCode}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                              lv.status === "APPROVED"
                                ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400"
                                : lv.status === "PENDING"
                                  ? "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400"
                                  : "bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-400"
                            }`}
                          >
                            {lv.status}
                          </span>
                        </div>
                        <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                          {lv.employeeName || lv.userId}{" "}
                          <span className="text-xs font-normal text-gray-500">
                            ({lv.startDate} to {lv.endDate})
                          </span>
                        </h3>
                        <p className="text-xs text-gray-500">{lv.reason}</p>
                        {lv.reviewedByName && (
                          <p className="text-[11px] text-gray-400">
                            Reviewed by {lv.reviewedByName}
                            {lv.reviewNotes ? ` — ${lv.reviewNotes}` : ""}
                          </p>
                        )}
                      </div>

                      {canReview && (
                        <div className="flex shrink-0 items-center gap-2">
                          <button
                            onClick={() => handleReviewLeave(lv.id, "APPROVE")}
                            className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                          >
                            <Check size={13} /> Approve
                          </button>
                          <button
                            onClick={() => handleReviewLeave(lv.id, "REJECT")}
                            className="inline-flex items-center gap-1 rounded-xl border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 dark:border-red-900/40"
                          >
                            <X size={13} /> Reject
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}
        </main>

        {/* Apply Leave / WFH Modal */}
        {leaveModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
            <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-gray-800 dark:bg-gray-950">
              <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4 dark:border-gray-800">
                <h2 className="text-sm font-bold text-gray-900 dark:text-white">
                  Apply Leave / WFH Request
                </h2>
                <button onClick={() => setLeaveModalOpen(false)} className="text-gray-400">
                  <X size={16} />
                </button>
              </div>
              <form onSubmit={handleApplyLeave} className="space-y-3 px-6 py-5">
                <div className="grid grid-cols-2 gap-3">
                  <select
                    value={leaveForm.leaveType}
                    onChange={(e) =>
                      setLeaveForm({ ...leaveForm, leaveType: e.target.value as LeaveType })
                    }
                    className="rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                  >
                    <option value="ANNUAL">Annual Leave</option>
                    <option value="SICK">Sick Leave</option>
                    <option value="CASUAL">Casual Leave</option>
                    <option value="PARENTAL">Parental Leave</option>
                    <option value="WFH">Work From Home</option>
                  </select>
                  <input
                    type="number"
                    min="1"
                    placeholder="Days *"
                    value={leaveForm.days}
                    onChange={(e) => setLeaveForm({ ...leaveForm, days: e.target.value })}
                    className="rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-gray-500">
                      Start Date *
                    </label>
                    <input
                      type="date"
                      value={leaveForm.startDate}
                      onChange={(e) => setLeaveForm({ ...leaveForm, startDate: e.target.value })}
                      className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                      required
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-gray-500">
                      End Date *
                    </label>
                    <input
                      type="date"
                      value={leaveForm.endDate}
                      onChange={(e) => setLeaveForm({ ...leaveForm, endDate: e.target.value })}
                      className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                      required
                    />
                  </div>
                </div>
                <textarea
                  rows={3}
                  placeholder="Reason / handover coverage notes *"
                  value={leaveForm.reason}
                  onChange={(e) => setLeaveForm({ ...leaveForm, reason: e.target.value })}
                  className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                  required
                />
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setLeaveModalOpen(false)}
                    className="rounded-xl px-4 py-2 text-sm text-gray-500 hover:bg-gray-100"
                  >
                    Cancel
                  </button>
                  <button className="rounded-xl bg-gray-900 px-5 py-2 text-sm font-bold text-white dark:bg-white dark:text-gray-900">
                    Submit Leave Request
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Submit Staffing Request Modal */}
        {reqModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
            <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-gray-800 dark:bg-gray-950">
              <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4 dark:border-gray-800">
                <h2 className="text-sm font-bold text-gray-900 dark:text-white">
                  Request Employee from HR
                </h2>
                <button
                  onClick={() => setReqModalOpen(false)}
                  className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-900"
                >
                  <X size={16} />
                </button>
              </div>

              <form onSubmit={handleSubmitRequest} className="space-y-3 px-6 py-5">
                <div className="grid grid-cols-2 gap-2">
                  {(["NEW_HIRE", "TRANSFER"] as const).map((t) => (
                    <button
                      type="button"
                      key={t}
                      onClick={() => setReqForm({ ...reqForm, type: t })}
                      className={`rounded-xl py-2 text-xs font-bold ${
                        reqForm.type === t
                          ? "bg-gray-900 text-white dark:bg-white dark:text-gray-900"
                          : "border border-gray-200 text-gray-600 dark:border-gray-800 dark:text-gray-300"
                      }`}
                    >
                      {t === "NEW_HIRE" ? "New Hiring" : "From Another Team"}
                    </button>
                  ))}
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-gray-500">
                    Target Project
                  </label>
                  <select
                    value={reqForm.targetProjectId}
                    onChange={(e) => setReqForm({ ...reqForm, targetProjectId: e.target.value })}
                    className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                    required
                  >
                    <option value="">Select project...</option>
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title} ({p.departmentCode})
                      </option>
                    ))}
                  </select>
                </div>

                {reqForm.type === "TRANSFER" && (
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-gray-500">
                      Employee from Another Team
                    </label>
                    <select
                      value={reqForm.targetUserId}
                      onChange={(e) => setReqForm({ ...reqForm, targetUserId: e.target.value })}
                      className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                      required
                    >
                      <option value="">Select employee...</option>
                      {employees
                        .filter((e) => e.currentProjectId !== reqForm.targetProjectId)
                        .map((e) => (
                          <option key={e.id} value={e.id}>
                            {e.name} ({e.departmentCode} ·{" "}
                            {e.teamStatus ? `On ${e.currentTeamPosition || "team"}` : "Bench"})
                          </option>
                        ))}
                    </select>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <input
                    placeholder="Position (e.g. Backend Dev)"
                    value={reqForm.requestedPosition}
                    onChange={(e) =>
                      setReqForm({ ...reqForm, requestedPosition: e.target.value })
                    }
                    className="rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                    required
                  />
                  <select
                    value={reqForm.requestedRole}
                    onChange={(e) =>
                      setReqForm({ ...reqForm, requestedRole: e.target.value as SystemRole })
                    }
                    className="rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                  >
                    {ALL_ROLES.filter((r) => !["ADMIN", "CEO", "CXO"].includes(r)).map((r) => (
                      <option key={r} value={r}>
                        {ROLE_META[r].label}
                      </option>
                    ))}
                  </select>
                </div>

                <input
                  placeholder="Required Skills (e.g. TypeScript, Oracle DB)"
                  value={reqForm.skills}
                  onChange={(e) => setReqForm({ ...reqForm, skills: e.target.value })}
                  className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                />

                <textarea
                  rows={2}
                  placeholder="Notes for HR..."
                  value={reqForm.notes}
                  onChange={(e) => setReqForm({ ...reqForm, notes: e.target.value })}
                  className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                />

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setReqModalOpen(false)}
                    className="rounded-xl px-4 py-2 text-sm text-gray-500 hover:bg-gray-100"
                  >
                    Cancel
                  </button>
                  <button className="rounded-xl bg-gray-900 px-5 py-2 text-sm font-bold text-white dark:bg-white dark:text-gray-900">
                    Submit to HR
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Hire / Fulfill Modal (HR) */}
        {directHireOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
            <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-gray-800 dark:bg-gray-950">
              <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4 dark:border-gray-800">
                <h2 className="text-sm font-bold text-gray-900 dark:text-white">
                  {hireTargetReq
                    ? `Fulfill Hire: ${hireTargetReq.requestedPosition}`
                    : "Hire New Employee (HR Onboarding)"}
                </h2>
                <button
                  onClick={() => setDirectHireOpen(false)}
                  className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-900"
                >
                  <X size={16} />
                </button>
              </div>
              <form onSubmit={handleFulfillNewHire} className="space-y-3 px-6 py-5">
                <div className="grid grid-cols-2 gap-3">
                  <input
                    placeholder="EMP-041"
                    value={hireForm.employeeId}
                    onChange={(e) =>
                      setHireForm({ ...hireForm, employeeId: e.target.value.toUpperCase() })
                    }
                    className="rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                    required
                  />
                  <input
                    placeholder="Full Name"
                    value={hireForm.name}
                    onChange={(e) => setHireForm({ ...hireForm, name: e.target.value })}
                    className="rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                    required
                  />
                </div>
                <input
                  type="email"
                  placeholder="firstname@kernl.it"
                  value={hireForm.email}
                  onChange={(e) => setHireForm({ ...hireForm, email: e.target.value })}
                  className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                  required
                />
                <div className="grid grid-cols-2 gap-3">
                  <select
                    value={hireForm.departmentCode}
                    onChange={(e) => setHireForm({ ...hireForm, departmentCode: e.target.value })}
                    className="rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                  >
                    <option value="IT">IT</option>
                    <option value="HR">HR</option>
                    <option value="LAW">LAW</option>
                    <option value="FINANCE">FINANCE</option>
                    <option value="ADMIN">ADMIN</option>
                  </select>
                  <select
                    value={hireForm.systemRole}
                    onChange={(e) =>
                      setHireForm({ ...hireForm, systemRole: e.target.value as SystemRole })
                    }
                    className="rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                  >
                    {ALL_ROLES.filter((r) => !["ADMIN", "CEO", "CXO"].includes(r)).map((r) => (
                      <option key={r} value={r}>
                        {ROLE_META[r].label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    placeholder="Position"
                    value={hireForm.position}
                    onChange={(e) => setHireForm({ ...hireForm, position: e.target.value })}
                    className="rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                    required
                  />
                  <input
                    placeholder="Salary (e.g. ₹14,00,000)"
                    value={hireForm.salary}
                    onChange={(e) => setHireForm({ ...hireForm, salary: e.target.value })}
                    className="rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                  />
                </div>
                <input
                  type="password"
                  placeholder="Initial password (min 8 chars, or blank for /register)"
                  value={hireForm.password}
                  onChange={(e) => setHireForm({ ...hireForm, password: e.target.value })}
                  className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                />
                {hireTargetReq && (
                  <label className="flex items-center gap-2 text-xs text-gray-600 dark:text-gray-300">
                    <input
                      type="checkbox"
                      checked={hireForm.assignImmediately}
                      onChange={(e) =>
                        setHireForm({ ...hireForm, assignImmediately: e.target.checked })
                      }
                    />
                    <span>Assign immediately to {hireTargetReq.targetProjectTitle}</span>
                  </label>
                )}
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setDirectHireOpen(false)}
                    className="rounded-xl px-4 py-2 text-sm text-gray-500 hover:bg-gray-100"
                  >
                    Cancel
                  </button>
                  <button className="rounded-xl bg-gray-900 px-5 py-2 text-sm font-bold text-white dark:bg-white dark:text-gray-900">
                    Complete Hire
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Propose Salary Increment Modal (HR / CXO -> Finance) */}
        {incTarget && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
            <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-gray-800 dark:bg-gray-950">
              <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4 dark:border-gray-800">
                <div>
                  <h2 className="text-sm font-bold text-gray-900 dark:text-white">
                    Propose Salary Increment to Finance
                  </h2>
                  <p className="text-xs text-gray-400">
                    {incTarget.name} ({incTarget.employeeId}) · Current: {incTarget.salary || "N/A"}
                  </p>
                </div>
                <button
                  onClick={() => setIncTarget(null)}
                  className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-900"
                >
                  <X size={16} />
                </button>
              </div>
              <form onSubmit={handleProposeIncrement} className="space-y-3 px-6 py-5">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-gray-500">
                    Proposed Annual CTC (INR numeric) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={incForm.proposedSalaryNum}
                    onChange={(e) =>
                      setIncForm({ ...incForm, proposedSalaryNum: e.target.value })
                    }
                    className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                    required
                  />
                  <p className="mt-1 text-[10px] text-gray-400">
                    Hikes ≤ 20% can be approved by Finance Manager+; &gt; 20% require Finance Director, CFO, CEO, or Admin.
                  </p>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-gray-500">
                    Effective Date *
                  </label>
                  <input
                    type="date"
                    value={incForm.effectiveDate}
                    onChange={(e) => setIncForm({ ...incForm, effectiveDate: e.target.value })}
                    className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                    required
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-gray-500">
                    Appraisal / Justification *
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Performance review summary and rationale..."
                    value={incForm.reason}
                    onChange={(e) => setIncForm({ ...incForm, reason: e.target.value })}
                    className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                    required
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setIncTarget(null)}
                    className="rounded-xl px-4 py-2 text-sm text-gray-500 hover:bg-gray-100"
                  >
                    Cancel
                  </button>
                  <button className="rounded-xl bg-gray-900 px-5 py-2 text-sm font-bold text-white dark:bg-white dark:text-gray-900">
                    Send to Finance
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </ProtectedRoute>
  );
}
