"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import Navbar from "@/components/ui/Navbar";
import toast from "react-hot-toast";
import {
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Clock,
  CreditCard,
  FileText,
  LogIn,
  LogOut,
  MessageSquareWarning,
  Plane,
  UserCircle2,
} from "lucide-react";
import type {
  AttendanceRecord,
  GrievanceRecord,
  HolidayRecord,
  PolicyRecord,
  TravelRequestRecord,
} from "@/lib/org-types";

interface PortalPayload {
  profile: {
    id: string;
    employeeId: string;
    name: string;
    email: string;
    departmentCode: string;
    position: string;
    systemRole: string;
    joinedDate: string;
    availability: string;
    teamStatus: string | null;
    currentTeamPosition: string | null;
    salary: string;
    reportsTo: { name: string; email: string; position: string } | null;
  };
  attendance: AttendanceRecord[];
  holidays: HolidayRecord[];
  policies: PolicyRecord[];
  grievances: GrievanceRecord[];
  travels: TravelRequestRecord[];
  payslips: Array<{
    runId: string;
    month: string;
    status: string;
    annualSalaryNum: number;
    monthlyGross: number;
    estimatedTaxTds: number;
    netPayable: number;
  }>;
}

export default function EmployeePortalPage() {
  const [data, setData] = useState<PortalPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"attendance" | "payslips" | "holidays" | "policies" | "requests">(
    "attendance"
  );

  const [grvForm, setGrvForm] = useState({ subject: "", description: "", category: "WORKPLACE" });
  const [trvForm, setTrvForm] = useState({
    destination: "",
    purpose: "",
    startDate: "2027-01-12",
    endDate: "2027-01-14",
    estimatedCostInr: "18000",
  });

  const loadPortal = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/portal");
      if (res.ok) setData(await res.json());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPortal();
  }, [loadPortal]);

  const todayStr = new Date().toISOString().slice(0, 10);
  const todayAttendance = data?.attendance.find((a) => a.date === todayStr);

  const handleClockAction = async (action: "CHECK_IN" | "CHECK_OUT", status: "PRESENT" | "WFH" = "PRESENT") => {
    const res = await fetch("/api/portal", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(action === "CHECK_IN" ? { action, status } : { action }),
    });
    const out = await res.json();
    if (!res.ok) {
      toast.error(out.error || "Attendance update failed");
      return;
    }
    toast.success(action === "CHECK_IN" ? "Checked in successfully" : "Checked out successfully");
    await loadPortal();
  };

  const submitGrievance = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/portal", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "SUBMIT_GRIEVANCE", ...grvForm }),
    });
    const out = await res.json();
    if (!res.ok) return toast.error(out.error || "Failed to submit");
    toast.success(`Submitted grievance ${out.ticketNumber}`);
    setGrvForm({ subject: "", description: "", category: "WORKPLACE" });
    await loadPortal();
  };

  const submitTravel = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/portal", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "SUBMIT_TRAVEL",
        ...trvForm,
        estimatedCostInr: Number(trvForm.estimatedCostInr) || 0,
      }),
    });
    const out = await res.json();
    if (!res.ok) return toast.error(out.error || "Failed to submit travel");
    toast.success("Travel request submitted");
    setTrvForm({ destination: "", purpose: "", startDate: "2027-01-12", endDate: "2027-01-14", estimatedCostInr: "18000" });
    await loadPortal();
  };

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
        <Navbar />
        <main className="mx-auto max-w-7xl px-4 py-8 md:px-8">
          <div className="mb-6 flex flex-col justify-between gap-4 border-b border-gray-200 pb-5 sm:flex-row sm:items-center dark:border-gray-800">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                Central Employee Self-Service Portal
              </h1>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Personal employment profile, daily attendance, salary slips, holidays, policies, travel, and grievances.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link href="/hr" className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-700 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-200">
                Request Leave
              </Link>
              <Link href="/approvals" className="rounded-lg bg-gray-900 px-3.5 py-2 text-xs font-semibold text-white dark:bg-white dark:text-gray-900">
                Expense & Workflow Approvals
              </Link>
            </div>
          </div>

          {loading || !data ? (
            <div className="h-64 animate-pulse rounded-xl bg-gray-200 dark:bg-gray-900" />
          ) : (
            <div className="space-y-6">
              {/* Personal Profile + Attendance Clock Widget */}
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                <div className="rounded-xl border border-gray-200 bg-white p-5 lg:col-span-7 dark:border-gray-800 dark:bg-gray-900">
                  <div className="flex items-start gap-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
                      <UserCircle2 size={26} />
                    </div>
                    <div className="flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                          {data.profile.name}
                        </h2>
                        <span className="rounded bg-gray-100 px-2 py-0.5 font-mono text-xs font-bold text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                          {data.profile.employeeId}
                        </span>
                      </div>
                      <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
                        {data.profile.position} · {data.profile.departmentCode} ({data.profile.systemRole})
                      </p>
                      <div className="mt-3 grid grid-cols-1 gap-2 text-xs text-gray-600 sm:grid-cols-2 dark:text-gray-300">
                        <span>Email: <strong>{data.profile.email}</strong></span>
                        <span>Joined: <strong>{data.profile.joinedDate}</strong></span>
                        <span>Team Status: <strong>{data.profile.teamStatus ?? "Bench (null)"}</strong></span>
                        <span>
                          Reporting Manager:{" "}
                          <strong>{data.profile.reportsTo ? `${data.profile.reportsTo.name} (${data.profile.reportsTo.position})` : "Executive Apex"}</strong>
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-gray-200 bg-white p-5 lg:col-span-5 dark:border-gray-800 dark:bg-gray-900">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-gray-400">
                      Attendance ({todayStr})
                    </span>
                    <Clock size={16} className="text-indigo-500" />
                  </div>
                  {todayAttendance ? (
                    <div className="mt-3 space-y-3">
                      <div className="flex items-center gap-2 text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                        <CheckCircle2 size={16} />
                        {todayAttendance.status} · In at {todayAttendance.checkInTime}
                        {todayAttendance.checkOutTime && ` · Out at ${todayAttendance.checkOutTime}`}
                      </div>
                      {!todayAttendance.checkOutTime && (
                        <button
                          onClick={() => handleClockAction("CHECK_OUT")}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 px-3.5 py-2 text-xs font-semibold text-gray-800 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200"
                        >
                          <LogOut size={13} /> Clock Out Now
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="mt-3 space-y-3">
                      <p className="text-xs text-gray-500">You have not clocked in today.</p>
                      <div className="flex flex-wrap gap-2">
                        <button
                          onClick={() => handleClockAction("CHECK_IN", "PRESENT")}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                        >
                          <LogIn size={13} /> Clock In (Office)
                        </button>
                        <button
                          onClick={() => handleClockAction("CHECK_IN", "WFH")}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-900 dark:bg-indigo-950/60 dark:text-indigo-300"
                        >
                          <LogIn size={13} /> Clock In (WFH)
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Navigation Tabs */}
              <div className="flex flex-wrap gap-2 border-b border-gray-200 pb-3 dark:border-gray-800">
                {[
                  { id: "attendance", label: "Attendance Log", icon: Clock },
                  { id: "payslips", label: "Salary Slips", icon: CreditCard },
                  { id: "holidays", label: "Holiday Calendar", icon: CalendarDays },
                  { id: "policies", label: "Company Handbook", icon: BookOpen },
                  { id: "requests", label: "Travel & Grievances", icon: FileText },
                ].map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    onClick={() => setTab(id as typeof tab)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                      tab === id
                        ? "bg-gray-900 text-white dark:bg-white dark:text-gray-900"
                        : "border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-300"
                    }`}
                  >
                    <Icon size={14} /> {label}
                  </button>
                ))}
              </div>

              {tab === "attendance" && (
                <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
                  <h3 className="mb-3 text-sm font-bold text-gray-900 dark:text-white">
                    My Attendance History
                  </h3>
                  <div className="space-y-2">
                    {data.attendance.map((a) => (
                      <div key={a.id} className="flex items-center justify-between rounded-lg border border-gray-200 px-3.5 py-2.5 text-xs dark:border-gray-800">
                        <span><strong>{a.date}</strong> · {a.status}</span>
                        <span className="text-gray-500">In: {a.checkInTime ?? "-"} · Out: {a.checkOutTime ?? "Active"}</span>
                      </div>
                    ))}
                    {data.attendance.length === 0 && (
                      <p className="text-xs text-gray-500">No attendance punches recorded yet.</p>
                    )}
                  </div>
                </div>
              )}

              {tab === "payslips" && (
                <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
                  <h3 className="mb-3 text-sm font-bold text-gray-900 dark:text-white">
                    Personal Salary Slips (CTC: {data.profile.salary})
                  </h3>
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    {data.payslips.map((slip) => (
                      <div key={slip.runId} className="rounded-lg border border-gray-200 p-4 text-xs dark:border-gray-800">
                        <div className="flex items-center justify-between font-bold text-gray-900 dark:text-white">
                          <span>Pay Period: {slip.month}</span>
                          <span className="text-emerald-600">{slip.status}</span>
                        </div>
                        <div className="mt-2 space-y-1 text-gray-600 dark:text-gray-300">
                          <p>Monthly Gross: <strong>₹{slip.monthlyGross.toLocaleString("en-IN")}</strong></p>
                          <p>Estimated TDS (10%): <strong>₹{slip.estimatedTaxTds.toLocaleString("en-IN")}</strong></p>
                          <p className="text-sm font-bold text-indigo-600 dark:text-indigo-400">
                            Net Credited: ₹{slip.netPayable.toLocaleString("en-IN")}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {tab === "holidays" && (
                <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
                  <h3 className="mb-3 text-sm font-bold text-gray-900 dark:text-white">
                    2026 Corporate Holiday Calendar
                  </h3>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                    {data.holidays.map((h) => (
                      <div key={h.id} className="rounded-lg border border-gray-200 p-3 text-xs dark:border-gray-800">
                        <p className="font-bold text-gray-900 dark:text-white">{h.name}</p>
                        <p className="mt-1 text-gray-500">{h.date} · {h.branchCode} ({h.category})</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {tab === "policies" && (
                <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
                  <h3 className="mb-3 text-sm font-bold text-gray-900 dark:text-white">
                    Company Policies & Employee Handbook
                  </h3>
                  <div className="space-y-3">
                    {data.policies.map((p) => (
                      <div key={p.id} className="rounded-lg border border-gray-200 p-4 dark:border-gray-800">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-indigo-600">{p.code} · {p.category} ({p.version})</span>
                          <span className="text-gray-400">Effective {p.effectiveDate}</span>
                        </div>
                        <p className="mt-1 text-sm font-bold text-gray-900 dark:text-white">{p.title}</p>
                        <p className="mt-1 text-xs text-gray-600 dark:text-gray-300">{p.summary}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {tab === "requests" && (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                  <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
                    <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-gray-900 dark:text-white">
                      <Plane size={15} className="text-sky-600" /> Request Business Travel
                    </h3>
                    <form onSubmit={submitTravel} className="space-y-3">
                      <input
                        required
                        value={trvForm.destination}
                        onChange={(e) => setTrvForm({ ...trvForm, destination: e.target.value })}
                        placeholder="Destination (e.g. Mumbai BKC)"
                        className="w-full rounded-lg border border-gray-200 px-3 py-2 text-xs dark:border-gray-700 dark:bg-gray-950"
                      />
                      <input
                        required
                        value={trvForm.purpose}
                        onChange={(e) => setTrvForm({ ...trvForm, purpose: e.target.value })}
                        placeholder="Business purpose"
                        className="w-full rounded-lg border border-gray-200 px-3 py-2 text-xs dark:border-gray-700 dark:bg-gray-950"
                      />
                      <div className="grid grid-cols-3 gap-2">
                        <input
                          type="date"
                          value={trvForm.startDate}
                          onChange={(e) => setTrvForm({ ...trvForm, startDate: e.target.value })}
                          className="rounded-lg border border-gray-200 px-2 py-1.5 text-xs dark:border-gray-700 dark:bg-gray-950"
                        />
                        <input
                          type="date"
                          value={trvForm.endDate}
                          onChange={(e) => setTrvForm({ ...trvForm, endDate: e.target.value })}
                          className="rounded-lg border border-gray-200 px-2 py-1.5 text-xs dark:border-gray-700 dark:bg-gray-950"
                        />
                        <input
                          type="number"
                          value={trvForm.estimatedCostInr}
                          onChange={(e) => setTrvForm({ ...trvForm, estimatedCostInr: e.target.value })}
                          placeholder="₹ Est."
                          className="rounded-lg border border-gray-200 px-2 py-1.5 text-xs dark:border-gray-700 dark:bg-gray-950"
                        />
                      </div>
                      <button type="submit" className="rounded-lg bg-gray-900 px-4 py-2 text-xs font-semibold text-white dark:bg-white dark:text-gray-900">
                        Submit Travel Request
                      </button>
                    </form>
                    <div className="mt-4 space-y-2">
                      {data.travels.map((t) => (
                        <div key={t.id} className="flex items-center justify-between rounded border border-gray-200 px-3 py-2 text-xs dark:border-gray-800">
                          <span>{t.destination} ({t.startDate})</span>
                          <span className="font-bold text-amber-600">{t.status}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
                    <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-gray-900 dark:text-white">
                      <MessageSquareWarning size={15} className="text-rose-600" /> Confidential HR Grievance
                    </h3>
                    <form onSubmit={submitGrievance} className="space-y-3">
                      <select
                        value={grvForm.category}
                        onChange={(e) => setGrvForm({ ...grvForm, category: e.target.value })}
                        className="w-full rounded-lg border border-gray-200 px-3 py-2 text-xs dark:border-gray-700 dark:bg-gray-950"
                      >
                        <option value="WORKPLACE">WORKPLACE</option>
                        <option value="PAYROLL">PAYROLL</option>
                        <option value="POLICY">POLICY</option>
                        <option value="HARASSMENT">HARASSMENT</option>
                        <option value="OTHER">OTHER</option>
                      </select>
                      <input
                        required
                        value={grvForm.subject}
                        onChange={(e) => setGrvForm({ ...grvForm, subject: e.target.value })}
                        placeholder="Subject"
                        className="w-full rounded-lg border border-gray-200 px-3 py-2 text-xs dark:border-gray-700 dark:bg-gray-950"
                      />
                      <textarea
                        required
                        rows={3}
                        value={grvForm.description}
                        onChange={(e) => setGrvForm({ ...grvForm, description: e.target.value })}
                        placeholder="Confidential details for HR..."
                        className="w-full rounded-lg border border-gray-200 px-3 py-2 text-xs dark:border-gray-700 dark:bg-gray-950"
                      />
                      <button type="submit" className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700">
                        Submit Confidential Grievance
                      </button>
                    </form>
                    <div className="mt-4 space-y-2">
                      {data.grievances.map((g) => (
                        <div key={g.id} className="flex items-center justify-between rounded border border-gray-200 px-3 py-2 text-xs dark:border-gray-800">
                          <span>{g.ticketNumber} · {g.subject}</span>
                          <span className="font-bold text-indigo-600">{g.status}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </main>
      </div>
    </ProtectedRoute>
  );
}
