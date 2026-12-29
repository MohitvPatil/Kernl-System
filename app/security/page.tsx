"use client";

import { useCallback, useEffect, useState } from "react";
import EmsPortalFrame from "@/components/ems/EmsPortalFrame";
import type {
  AccessReviewRecord,
  SecurityIncidentRecord,
  VulnerabilityRecord,
} from "@/lib/org-types";
import toast from "react-hot-toast";

export default function SecurityPage() {
  const [incidents, setIncidents] = useState<SecurityIncidentRecord[]>([]);
  const [vulns, setVulns] = useState<VulnerabilityRecord[]>([]);
  const [reviews, setReviews] = useState<AccessReviewRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/ems/security");
      if (res.status === 403) {
        setForbidden(true);
        return;
      }
      if (res.ok) {
        const d = await res.json();
        setIncidents(d.incidents ?? []);
        setVulns(d.vulnerabilities ?? []);
        setReviews(d.accessReviews ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const updateVuln = async (id: string, status: VulnerabilityRecord["status"]) => {
    const res = await fetch("/api/ems/security", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "UPDATE_VULN", id, status }),
    });
    const out = await res.json();
    if (!res.ok) return toast.error(out.error || "Forbidden");
    toast.success(`CVE updated to ${status}`);
    await loadData();
  };

  return (
    <EmsPortalFrame
      title="Information Security & SOC Desk"
      subtitle="Security incidents, CVE vulnerability remediation, and quarterly RBAC access reviews."
      loading={loading}
      forbidden={forbidden}
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
          <h2 className="mb-3 text-sm font-bold text-gray-900 dark:text-white">Security Incidents</h2>
          <div className="space-y-3">
            {incidents.map((inc) => (
              <div key={inc.id} className="rounded-lg border border-gray-200 p-3.5 text-xs dark:border-gray-800">
                <p className="font-bold text-gray-900 dark:text-white">{inc.incidentCode} ({inc.severity}) · {inc.title}</p>
                <p className="mt-1 text-gray-500">{inc.summary}</p>
                <p className="mt-1 font-semibold text-amber-600">{inc.category} · {inc.status}</p>
              </div>
            ))}
          </div>

          <h2 className="mt-6 mb-3 text-sm font-bold text-gray-900 dark:text-white">Quarterly Access Reviews</h2>
          <div className="space-y-2">
            {reviews.map((r) => (
              <div key={r.id} className="flex items-center justify-between rounded-lg border border-gray-200 p-3 text-xs dark:border-gray-800">
                <span><strong>{r.quarter}</strong> · {r.departmentCode} ({r.accountsReviewed} accounts)</span>
                <span className="font-bold text-emerald-600">{r.status}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
          <h2 className="mb-3 text-sm font-bold text-gray-900 dark:text-white">Tracked Vulnerabilities (CVEs)</h2>
          <div className="space-y-3">
            {vulns.map((v) => (
              <div key={v.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-gray-200 p-3.5 text-xs dark:border-gray-800">
                <div>
                  <p className="font-bold text-gray-900 dark:text-white">{v.cveId} (CVSS {v.cvssScore})</p>
                  <p className="text-gray-500">{v.assetName} · {v.severity}</p>
                </div>
                <select
                  value={v.status}
                  onChange={(e) => updateVuln(v.id, e.target.value as VulnerabilityRecord["status"])}
                  className="rounded border border-gray-200 px-2 py-1 text-xs dark:border-gray-700 dark:bg-gray-950"
                >
                  {["OPEN", "PATCHING", "MITIGATED", "ACCEPTED_RISK"].map((st) => (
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
