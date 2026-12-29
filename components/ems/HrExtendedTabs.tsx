"use client";

import { useCallback, useEffect, useState } from "react";
import type {
  AppraisalRecord,
  AttendanceRecord,
  CandidateRecord,
  GrievanceRecord,
  JobOpeningRecord,
} from "@/lib/org-types";
import toast from "react-hot-toast";

export default function HrExtendedTabs({
  canManageHr,
}: {
  canManageHr: boolean;
}) {
  const [jobs, setJobs] = useState<JobOpeningRecord[]>([]);
  const [candidates, setCandidates] = useState<CandidateRecord[]>([]);
  const [appraisals, setAppraisals] = useState<AppraisalRecord[]>([]);
  const [grievances, setGrievances] = useState<GrievanceRecord[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const [jobForm, setJobForm] = useState({
    title: "",
    departmentCode: "IT",
    openings: "1",
    location: "BLR-HQ",
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/ems/hr-extended");
      if (res.ok) {
        const d = await res.json();
        setJobs(d.jobs ?? []);
        setCandidates(d.candidates ?? []);
        setAppraisals(d.appraisals ?? []);
        setGrievances(d.grievances ?? []);
        setAttendance(d.attendance ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const createJob = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/ems/hr-extended", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "CREATE_JOB",
        ...jobForm,
        openings: Number(jobForm.openings) || 1,
      }),
    });
    const out = await res.json();
    if (!res.ok) return toast.error(out.error || out.message || "Failed");
    toast.success(`Opened requisition ${out.reqCode}`);
    setJobForm({ title: "", departmentCode: "IT", openings: "1", location: "BLR-HQ" });
    await loadData();
  };

  const advanceCandidate = async (id: string, stage: CandidateRecord["stage"]) => {
    const res = await fetch("/api/ems/hr-extended", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "UPDATE_CANDIDATE_STAGE", id, stage }),
    });
    if (res.ok) {
      toast.success(`Candidate moved to ${stage}`);
      await loadData();
    }
  };

  const resolveGrievance = async (id: string) => {
    const res = await fetch("/api/ems/hr-extended", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "RESOLVE_GRIEVANCE",
        id,
        status: "RESOLVED",
        resolutionNotes: "Resolved via HR People Ops desk.",
      }),
    });
    if (res.ok) {
      toast.success("Grievance marked resolved");
      await loadData();
    }
  };

  if (loading) {
    return <div className="h-40 animate-pulse rounded-xl bg-gray-200 dark:bg-gray-900" />;
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* ATS Jobs & Candidates */}
      <div className="rounded-xl border border-gray-200 bg-white p-5 lg:col-span-7 dark:border-gray-800 dark:bg-gray-900">
        <h3 className="mb-3 text-sm font-bold text-gray-900 dark:text-white">
          ATS Job Requisitions & Candidates
        </h3>
        {canManageHr && (
          <form onSubmit={createJob} className="mb-4 grid grid-cols-3 gap-2 text-xs">
            <input
              required
              placeholder="Role Title (e.g. DevOps Lead)"
              value={jobForm.title}
              onChange={(e) => setJobForm({ ...jobForm, title: e.target.value })}
              className="col-span-2 rounded-lg border border-gray-200 px-3 py-2 dark:border-gray-700 dark:bg-gray-950"
            />
            <button type="submit" className="rounded-lg bg-gray-900 px-3 py-2 font-semibold text-white dark:bg-white dark:text-gray-900">
              Open Job
            </button>
          </form>
        )}
        <div className="space-y-2.5 text-xs">
          {jobs.map((j) => (
            <div key={j.id} className="flex items-center justify-between rounded-lg border border-gray-200 p-3 dark:border-gray-800">
              <div>
                <p className="font-bold text-gray-900 dark:text-white">{j.reqCode} · {j.title}</p>
                <p className="text-gray-500">{j.departmentCode} · {j.location} · {j.openings} open</p>
              </div>
              <span className="rounded bg-indigo-50 px-2 py-0.5 font-semibold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                {j.status}
              </span>
            </div>
          ))}
        </div>

        {candidates.length > 0 && (
          <div className="mt-5">
            <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-gray-400">
              Active Candidates ({candidates.length})
            </h4>
            <div className="space-y-2 text-xs">
              {candidates.map((c) => (
                <div key={c.id} className="flex items-center justify-between rounded-lg border border-gray-200 p-3 dark:border-gray-800">
                  <div>
                    <p className="font-bold text-gray-900 dark:text-white">{c.name}</p>
                    <p className="text-gray-500">{c.notes}</p>
                  </div>
                  {canManageHr ? (
                    <select
                      value={c.stage}
                      onChange={(e) => advanceCandidate(c.id, e.target.value as CandidateRecord["stage"])}
                      className="rounded border border-gray-200 px-2 py-1 text-xs dark:border-gray-700 dark:bg-gray-950"
                    >
                      {["APPLIED", "SCREENING", "TECHNICAL", "FINAL_HR", "OFFERED", "HIRED", "REJECTED"].map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  ) : (
                    <span className="font-semibold">{c.stage}</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Appraisals, Grievances & Attendance */}
      <div className="space-y-6 lg:col-span-5">
        <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
          <h3 className="mb-3 text-sm font-bold text-gray-900 dark:text-white">
            Employee Grievances ({grievances.length})
          </h3>
          <div className="space-y-2 text-xs">
            {grievances.map((g) => (
              <div key={g.id} className="rounded-lg border border-gray-200 p-3 dark:border-gray-800">
                <div className="flex items-center justify-between font-bold text-gray-900 dark:text-white">
                  <span>{g.ticketNumber} · {g.subject}</span>
                  <span className="text-amber-600">{g.status}</span>
                </div>
                <p className="mt-1 text-gray-500">{g.description}</p>
                {canManageHr && g.status !== "RESOLVED" && (
                  <button
                    onClick={() => resolveGrievance(g.id)}
                    className="mt-2 rounded bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white"
                  >
                    Mark Resolved
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
          <h3 className="mb-2 text-sm font-bold text-gray-900 dark:text-white">
            Appraisals & Attendance Snapshot
          </h3>
          <p className="text-xs text-gray-500">
            {appraisals.length} submitted appraisals · {attendance.length} attendance logs captured.
          </p>
          <div className="mt-3 space-y-2 text-xs">
            {appraisals.slice(0, 3).map((a) => (
              <div key={a.id} className="rounded border border-gray-200 p-2.5 dark:border-gray-800">
                <p className="font-semibold text-gray-900 dark:text-white">{a.cycle} · Rating {a.rating}/5 (+{a.recommendedHikePct}%)</p>
                <p className="text-gray-500">{a.summary}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
