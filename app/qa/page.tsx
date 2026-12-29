"use client";

import { useCallback, useEffect, useState } from "react";
import EmsPortalFrame from "@/components/ems/EmsPortalFrame";
import type { DefectRecord, TestCaseRecord } from "@/lib/org-types";
import toast from "react-hot-toast";

export default function QaPage() {
  const [cases, setCases] = useState<TestCaseRecord[]>([]);
  const [defects, setDefects] = useState<DefectRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/ems/qa");
      if (res.status === 403) {
        setForbidden(true);
        return;
      }
      if (res.ok) {
        const d = await res.json();
        setCases(d.testCases ?? []);
        setDefects(d.defects ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const runTest = async (id: string, lastResult: "PASSED" | "FAILED" | "BLOCKED") => {
    const res = await fetch("/api/ems/qa", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "RUN_TEST_CASE", id, lastResult }),
    });
    const out = await res.json();
    if (!res.ok) return toast.error(out.error || "Forbidden");
    toast.success(`Test marked ${lastResult}`);
    await loadData();
  };

  const updateDefect = async (id: string, status: DefectRecord["status"]) => {
    const res = await fetch("/api/ems/qa", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "UPDATE_DEFECT", id, status }),
    });
    const out = await res.json();
    if (!res.ok) return toast.error(out.error || "Forbidden");
    toast.success(`Defect ${status}`);
    await loadData();
  };

  return (
    <EmsPortalFrame
      title="Quality Assurance & Release Gate"
      subtitle="Test cases, regression execution results, defect tracking, and QA release verification."
      loading={loading}
      forbidden={forbidden}
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
          <h2 className="mb-3 text-sm font-bold text-gray-900 dark:text-white">Test Suites ({cases.length})</h2>
          <div className="space-y-2.5">
            {cases.map((tc) => (
              <div key={tc.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-gray-200 p-3 text-xs dark:border-gray-800">
                <div>
                  <p className="font-bold text-gray-900 dark:text-white">{tc.caseCode} · {tc.title}</p>
                  <p className="text-gray-500">{tc.suite} · Automated: {tc.automated ? "Yes" : "Manual"}</p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button onClick={() => runTest(tc.id, "PASSED")} className="rounded bg-emerald-600 px-2 py-1 text-[11px] font-semibold text-white">Pass</button>
                  <button onClick={() => runTest(tc.id, "FAILED")} className="rounded bg-rose-600 px-2 py-1 text-[11px] font-semibold text-white">Fail</button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
          <h2 className="mb-3 text-sm font-bold text-gray-900 dark:text-white">Tracked Defects ({defects.length})</h2>
          <div className="space-y-2.5">
            {defects.map((bug) => (
              <div key={bug.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-gray-200 p-3 text-xs dark:border-gray-800">
                <div>
                  <p className="font-bold text-gray-900 dark:text-white">{bug.bugKey} ({bug.severity}) · {bug.title}</p>
                  <p className="text-gray-500">Status: {bug.status}</p>
                </div>
                <select
                  value={bug.status}
                  onChange={(e) => updateDefect(bug.id, e.target.value as DefectRecord["status"])}
                  className="rounded border border-gray-200 px-2 py-1 text-xs dark:border-gray-700 dark:bg-gray-950"
                >
                  {["OPEN", "IN_PROGRESS", "FIXED", "VERIFIED", "CLOSED"].map((st) => (
                    <option key={st} value={st}>{st}</option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        </div>
      </div>
    </EmsPortalFrame>
  );
}
