"use client";

import { useCallback, useEffect, useState } from "react";
import EmsPortalFrame from "@/components/ems/EmsPortalFrame";
import type { SoftwareLicenseRecord, SprintRecord, TimesheetRecord } from "@/lib/org-types";
import toast from "react-hot-toast";

export default function OperationsPage() {
  const [sprints, setSprints] = useState<SprintRecord[]>([]);
  const [timesheets, setTimesheets] = useState<TimesheetRecord[]>([]);
  const [licenses, setLicenses] = useState<SoftwareLicenseRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const [tsForm, setTsForm] = useState({
    projectId: "project-1",
    weekStart: "2026-12-29",
    hoursLogged: "40",
    billableHours: "35",
    summary: "",
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/ems/operations");
      if (res.ok) {
        const d = await res.json();
        setSprints(d.sprints ?? []);
        setTimesheets(d.timesheets ?? []);
        setLicenses(d.licenses ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const submitTimesheet = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/ems/operations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "LOG_TIMESHEET",
        ...tsForm,
        hoursLogged: Number(tsForm.hoursLogged),
        billableHours: Number(tsForm.billableHours),
      }),
    });
    const out = await res.json();
    if (!res.ok) return toast.error(out.error || "Failed to log timesheet");
    toast.success("Timesheet submitted");
    setTsForm({ ...tsForm, summary: "" });
    await loadData();
  };

  const approveTimesheet = async (id: string) => {
    const res = await fetch("/api/ems/operations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "APPROVE_TIMESHEET", id }),
    });
    const out = await res.json();
    if (!res.ok) return toast.error(out.error || "Forbidden");
    toast.success("Timesheet approved");
    await loadData();
  };

  return (
    <EmsPortalFrame
      title="Operations & Project Management (PMO)"
      subtitle="Sprint velocity, weekly engineering timesheets, resource allocation, and IT software license tracking."
      loading={loading}
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-gray-200 bg-white p-5 lg:col-span-6 dark:border-gray-800 dark:bg-gray-900">
          <h2 className="mb-3 text-sm font-bold text-gray-900 dark:text-white">Active Sprints</h2>
          <div className="space-y-3">
            {sprints.map((s) => (
              <div key={s.id} className="rounded-lg border border-gray-200 p-3.5 text-xs dark:border-gray-800">
                <div className="flex items-center justify-between font-bold text-gray-900 dark:text-white">
                  <span>{s.name}</span>
                  <span className="text-indigo-600">{s.completedPoints}/{s.plannedPoints} pts</span>
                </div>
                <p className="mt-1 text-gray-500">{s.goal}</p>
              </div>
            ))}
          </div>

          {licenses.length > 0 && (
            <div className="mt-6">
              <h2 className="mb-3 text-sm font-bold text-gray-900 dark:text-white">Enterprise Software Licenses</h2>
              <div className="space-y-2">
                {licenses.map((l) => (
                  <div key={l.id} className="flex items-center justify-between rounded-lg border border-gray-200 p-3 text-xs dark:border-gray-800">
                    <div>
                      <p className="font-bold text-gray-900 dark:text-white">{l.name}</p>
                      <p className="text-gray-500">{l.vendor} · Renews {l.renewalDate}</p>
                    </div>
                    <span className="font-semibold text-indigo-600">{l.usedSeats}/{l.totalSeats} seats</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 lg:col-span-6 dark:border-gray-800 dark:bg-gray-900">
          <h2 className="mb-3 text-sm font-bold text-gray-900 dark:text-white">Timesheets</h2>
          <form onSubmit={submitTimesheet} className="mb-4 grid grid-cols-2 gap-2 text-xs">
            <input
              required
              placeholder="Project ID (e.g. project-1)"
              value={tsForm.projectId}
              onChange={(e) => setTsForm({ ...tsForm, projectId: e.target.value })}
              className="rounded-lg border border-gray-200 px-3 py-2 dark:border-gray-700 dark:bg-gray-950"
            />
            <input
              type="date"
              value={tsForm.weekStart}
              onChange={(e) => setTsForm({ ...tsForm, weekStart: e.target.value })}
              className="rounded-lg border border-gray-200 px-3 py-2 dark:border-gray-700 dark:bg-gray-950"
            />
            <input
              type="number"
              value={tsForm.hoursLogged}
              onChange={(e) => setTsForm({ ...tsForm, hoursLogged: e.target.value })}
              placeholder="Hours"
              className="rounded-lg border border-gray-200 px-3 py-2 dark:border-gray-700 dark:bg-gray-950"
            />
            <input
              type="number"
              value={tsForm.billableHours}
              onChange={(e) => setTsForm({ ...tsForm, billableHours: e.target.value })}
              placeholder="Billable"
              className="rounded-lg border border-gray-200 px-3 py-2 dark:border-gray-700 dark:bg-gray-950"
            />
            <input
              required
              placeholder="Work summary"
              value={tsForm.summary}
              onChange={(e) => setTsForm({ ...tsForm, summary: e.target.value })}
              className="col-span-2 rounded-lg border border-gray-200 px-3 py-2 dark:border-gray-700 dark:bg-gray-950"
            />
            <button type="submit" className="col-span-2 rounded-lg bg-gray-900 py-2 font-semibold text-white dark:bg-white dark:text-gray-900">
              Submit Weekly Timesheet
            </button>
          </form>

          <div className="space-y-2">
            {timesheets.map((t) => (
              <div key={t.id} className="flex items-center justify-between rounded-lg border border-gray-200 p-3 text-xs dark:border-gray-800">
                <div>
                  <p className="font-bold text-gray-900 dark:text-white">{t.weekStart} · {t.hoursLogged}h ({t.billableHours}h billable)</p>
                  <p className="text-gray-500">{t.summary}</p>
                </div>
                {t.status === "SUBMITTED" ? (
                  <button
                    onClick={() => approveTimesheet(t.id)}
                    className="rounded bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700"
                  >
                    Approve
                  </button>
                ) : (
                  <span className="font-bold text-emerald-600">{t.status}</span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </EmsPortalFrame>
  );
}
