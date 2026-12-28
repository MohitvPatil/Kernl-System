"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import Navbar from "@/components/ui/Navbar";
import useAuth from "@/hooks/useAuth";
import type {
  ComplianceFramework,
  ComplianceItemRecord,
  ComplianceStatus,
  ContractStatus,
  ContractType,
  LegalContractRecord,
} from "@/lib/org-types";
import { canManageLegalAndCompliance, getRoleRank } from "@/lib/rbac";
import toast from "react-hot-toast";
import {
  CheckCircle2,
  FileSignature,
  Plus,
  Scale,
  ShieldCheck,
  X,
} from "lucide-react";

interface ContractItem extends LegalContractRecord {
  projectTitle: string | null;
  submittedBy: string;
  assignedCounsel: string | null;
  signedBy: string | null;
}

interface ComplianceItem extends ComplianceItemRecord {
  ownerName: string;
}

export default function LawPortalPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState<"contracts" | "compliance">("contracts");
  const [contracts, setContracts] = useState<ContractItem[]>([]);
  const [compliance, setCompliance] = useState<ComplianceItem[]>([]);
  const [projects, setProjects] = useState<Array<{ id: string; title: string }>>([]);
  const [loading, setLoading] = useState(true);

  const [contractModal, setContractModal] = useState(false);
  const [cForm, setCForm] = useState({
    contractNumber: "",
    title: "",
    contractType: "B2B_MSA" as ContractType,
    counterparty: "",
    projectId: "",
    departmentCode: "IT",
    contractValue: "",
    effectiveDate: "2026-05-15",
    expiryDate: "2027-05-15",
    notes: "",
  });

  const [compModal, setCompModal] = useState(false);
  const [cmForm, setCmForm] = useState({
    framework: "DPDP" as ComplianceFramework,
    title: "",
    departmentCode: "IT",
    dueDate: "2026-07-01",
    notes: "",
  });

  const isLawReviewer = user ? canManageLegalAndCompliance(user) : false;
  const canSubmitContract = user
    ? isLawReviewer ||
      getRoleRank(user.systemRole) >= getRoleRank("MANAGER") ||
      (user.departmentCode === "HR" && getRoleRank(user.systemRole) >= getRoleRank("SENIOR"))
    : false;

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [cRes, cmRes, pRes] = await Promise.all([
        fetch("/api/law/contracts"),
        fetch("/api/law/compliance"),
        fetch("/api/projects"),
      ]);
      if (cRes.ok) setContracts(await cRes.json());
      if (cmRes.ok) setCompliance(await cmRes.json());
      if (pRes.ok) setProjects(await pRes.json());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleCreateContract = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/law/contracts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...cForm,
        projectId: cForm.projectId || null,
        contractValue: Number(cForm.contractValue) || 0,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.message || "Failed to submit contract");
      return;
    }
    toast.success(`Submitted ${data.contractNumber} to Law`);
    setContractModal(false);
    await loadAll();
  };

  const handleContractStatus = async (id: string, status: ContractStatus) => {
    const res = await fetch("/api/law/contracts", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.message || "Update failed");
      return;
    }
    toast.success(`Contract updated to ${status}`);
    await loadAll();
  };

  const handleCreateCompliance = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/law/compliance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(cmForm),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.message || "Failed to add compliance control");
      return;
    }
    toast.success("Compliance control added");
    setCompModal(false);
    await loadAll();
  };

  const handleComplianceStatus = async (id: string, status: ComplianceStatus) => {
    const res = await fetch("/api/law/compliance", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.message || "Failed to update compliance");
      return;
    }
    toast.success(`Control marked ${status}`);
    await loadAll();
  };

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-gray-50 transition-colors dark:bg-gray-950">
        <Navbar />

        <main className="mx-auto max-w-7xl px-4 py-8 md:px-8">
          <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
                <Scale size={24} />
                Law &amp; Compliance Portal
              </h1>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                B2B enterprise MSAs/DPAs, NDAs, vendor contracts, and B2C DPDP/GDPR/SOC2 compliance.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {canSubmitContract && (
                <button
                  onClick={() => setContractModal(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gray-900 px-4 py-2 text-xs font-bold text-white hover:bg-gray-800 dark:bg-white dark:text-gray-900"
                >
                  <FileSignature size={14} /> Submit Contract / NDA
                </button>
              )}
              {isLawReviewer && (
                <button
                  onClick={() => setCompModal(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-4 py-2 text-xs font-bold text-gray-800 dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                >
                  <Plus size={14} /> New Compliance Control
                </button>
              )}
            </div>
          </div>

          <div className="mb-6 flex gap-2 border-b border-gray-200 pb-3 dark:border-gray-800">
            <button
              onClick={() => setTab("contracts")}
              className={`rounded-lg px-4 py-2 text-xs font-bold ${
                tab === "contracts"
                  ? "bg-gray-900 text-white dark:bg-white dark:text-gray-900"
                  : "text-gray-500 hover:bg-gray-100 dark:text-gray-400"
              }`}
            >
              Contracts &amp; MSAs ({contracts.length})
            </button>
            <button
              onClick={() => setTab("compliance")}
              className={`rounded-lg px-4 py-2 text-xs font-bold ${
                tab === "compliance"
                  ? "bg-gray-900 text-white dark:bg-white dark:text-gray-900"
                  : "text-gray-500 hover:bg-gray-100 dark:text-gray-400"
              }`}
            >
              Privacy &amp; Regulatory Compliance ({compliance.length})
            </button>
          </div>

          {loading ? (
            <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center text-sm text-gray-400 dark:border-gray-800 dark:bg-gray-900">
              Loading legal records from /data...
            </div>
          ) : tab === "contracts" ? (
            contracts.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-gray-200 bg-white p-10 text-center text-sm text-gray-400 dark:border-gray-800 dark:bg-gray-900">
                No contracts visible for your access scope.
              </div>
            ) : (
              <div className="space-y-4">
                {contracts.map((c) => (
                  <div
                    key={c.id}
                    className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900"
                  >
                    <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-bold text-gray-700 dark:text-gray-300">
                            {c.contractNumber}
                          </span>
                          <span className="rounded bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                            {c.contractType}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                              c.status === "SIGNED"
                                ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400"
                                : c.status === "EXPIRING_SOON" || c.status === "EXPIRED"
                                  ? "bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-400"
                                  : "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400"
                            }`}
                          >
                            {c.status}
                          </span>
                        </div>
                        <h3 className="text-base font-bold text-gray-900 dark:text-white">
                          {c.title}
                        </h3>
                        <p className="text-xs text-gray-500">
                          Counterparty: <span className="font-semibold">{c.counterparty}</span> ·
                          Value: ₹{c.contractValue.toLocaleString("en-IN")} · Term: {c.effectiveDate} →{" "}
                          {c.expiryDate}
                          {c.projectId && (
                            <>
                              {" "}
                              · Project:{" "}
                              <Link
                                href={`/projects/${c.projectId}`}
                                className="font-semibold text-blue-600 hover:underline"
                              >
                                {c.projectTitle || c.projectId}
                              </Link>
                            </>
                          )}
                        </p>
                        {c.notes && <p className="text-xs text-gray-400">{c.notes}</p>}
                      </div>

                      {isLawReviewer && (
                        <div className="flex flex-wrap gap-2">
                          {c.status !== "SIGNED" && (
                            <button
                              onClick={() => handleContractStatus(c.id, "SIGNED")}
                              className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                            >
                              <CheckCircle2 size={13} /> Approve &amp; Sign
                            </button>
                          )}
                          {c.status === "SIGNED" && (
                            <button
                              onClick={() => handleContractStatus(c.id, "EXPIRING_SOON")}
                              className="rounded-xl border border-amber-200 px-3 py-2 text-xs font-semibold text-amber-700"
                            >
                              Flag Renewal
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {compliance.map((cm) => (
                <div
                  key={cm.id}
                  className="flex flex-col justify-between rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1 rounded-md bg-gray-100 px-2 py-0.5 text-[10px] font-bold text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                        <ShieldCheck size={12} /> {cm.framework}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          cm.status === "COMPLIANT"
                            ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400"
                            : cm.status === "AT_RISK" || cm.status === "NON_COMPLIANT"
                              ? "bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-400"
                              : "bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-400"
                        }`}
                      >
                        {cm.status}
                      </span>
                    </div>
                    <h3 className="mt-3 text-sm font-bold text-gray-900 dark:text-white">
                      {cm.title}
                    </h3>
                    <p className="mt-1 text-xs text-gray-500">
                      Owner: {cm.ownerName} · Due {cm.dueDate}
                    </p>
                    <p className="mt-2 text-xs text-gray-400">{cm.notes}</p>
                  </div>

                  {isLawReviewer && (
                    <div className="mt-4 flex gap-2 border-t border-gray-100 pt-3 dark:border-gray-800">
                      {(["COMPLIANT", "IN_PROGRESS", "AT_RISK"] as ComplianceStatus[]).map((st) => (
                        <button
                          key={st}
                          onClick={() => handleComplianceStatus(cm.id, st)}
                          className={`rounded-lg px-2 py-1 text-[10px] font-bold ${
                            cm.status === st
                              ? "bg-gray-900 text-white dark:bg-white dark:text-gray-900"
                              : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300"
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </main>

        {/* Submit Contract Modal */}
        {contractModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
            <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-gray-800 dark:bg-gray-950">
              <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4 dark:border-gray-800">
                <h2 className="text-sm font-bold text-gray-900 dark:text-white">
                  Submit Contract / NDA for Legal Review
                </h2>
                <button onClick={() => setContractModal(false)} className="text-gray-400">
                  <X size={16} />
                </button>
              </div>
              <form onSubmit={handleCreateContract} className="space-y-3 px-6 py-5">
                <div className="grid grid-cols-2 gap-3">
                  <input
                    placeholder="MSA-B2B-2026-030"
                    value={cForm.contractNumber}
                    onChange={(e) => setCForm({ ...cForm, contractNumber: e.target.value })}
                    className="rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                    required
                  />
                  <select
                    value={cForm.contractType}
                    onChange={(e) =>
                      setCForm({ ...cForm, contractType: e.target.value as ContractType })
                    }
                    className="rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                  >
                    <option value="B2B_MSA">B2B MSA</option>
                    <option value="DPA">DPA</option>
                    <option value="NDA">NDA</option>
                    <option value="VENDOR_AGREEMENT">Vendor Agreement</option>
                    <option value="PARTNERSHIP">Partnership</option>
                  </select>
                </div>
                <input
                  placeholder="Contract Title"
                  value={cForm.title}
                  onChange={(e) => setCForm({ ...cForm, title: e.target.value })}
                  className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                  required
                />
                <input
                  placeholder="Counterparty / Client Name"
                  value={cForm.counterparty}
                  onChange={(e) => setCForm({ ...cForm, counterparty: e.target.value })}
                  className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                  required
                />
                <div className="grid grid-cols-2 gap-3">
                  <select
                    value={cForm.projectId}
                    onChange={(e) => setCForm({ ...cForm, projectId: e.target.value })}
                    className="rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                  >
                    <option value="">-- Optional Project --</option>
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    placeholder="Value (INR)"
                    value={cForm.contractValue}
                    onChange={(e) => setCForm({ ...cForm, contractValue: e.target.value })}
                    className="rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="date"
                    value={cForm.effectiveDate}
                    onChange={(e) => setCForm({ ...cForm, effectiveDate: e.target.value })}
                    className="rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                    required
                  />
                  <input
                    type="date"
                    value={cForm.expiryDate}
                    onChange={(e) => setCForm({ ...cForm, expiryDate: e.target.value })}
                    className="rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                    required
                  />
                </div>
                <button className="w-full rounded-xl bg-gray-900 py-2.5 text-sm font-bold text-white dark:bg-white dark:text-gray-900">
                  Submit for Legal Review
                </button>
              </form>
            </div>
          </div>
        )}

        {/* New Compliance Control Modal */}
        {compModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
            <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-gray-800 dark:bg-gray-950">
              <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4 dark:border-gray-800">
                <h2 className="text-sm font-bold text-gray-900 dark:text-white">
                  Add Compliance Control
                </h2>
                <button onClick={() => setCompModal(false)} className="text-gray-400">
                  <X size={16} />
                </button>
              </div>
              <form onSubmit={handleCreateCompliance} className="space-y-3 px-6 py-5">
                <select
                  value={cmForm.framework}
                  onChange={(e) =>
                    setCmForm({ ...cmForm, framework: e.target.value as ComplianceFramework })
                  }
                  className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                >
                  <option value="DPDP">DPDP Act</option>
                  <option value="GDPR">GDPR</option>
                  <option value="SOC2">SOC2 Type II</option>
                  <option value="ISO27001">ISO 27001</option>
                  <option value="IP_TRADEMARK">IP &amp; Trademark</option>
                </select>
                <input
                  placeholder="Control Title"
                  value={cmForm.title}
                  onChange={(e) => setCmForm({ ...cmForm, title: e.target.value })}
                  className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                  required
                />
                <input
                  type="date"
                  value={cmForm.dueDate}
                  onChange={(e) => setCmForm({ ...cmForm, dueDate: e.target.value })}
                  className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                  required
                />
                <textarea
                  rows={2}
                  placeholder="Control notes..."
                  value={cmForm.notes}
                  onChange={(e) => setCmForm({ ...cmForm, notes: e.target.value })}
                  className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                />
                <button className="w-full rounded-xl bg-gray-900 py-2.5 text-sm font-bold text-white dark:bg-white dark:text-gray-900">
                  Save Control
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    </ProtectedRoute>
  );
}
