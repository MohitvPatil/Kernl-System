"use client";

import { useCallback, useEffect, useState } from "react";
import EmsPortalFrame from "@/components/ems/EmsPortalFrame";
import type { ClientRecord, LeadRecord, ProposalRecord } from "@/lib/org-types";
import toast from "react-hot-toast";

export default function SalesPage() {
  const [clients, setClients] = useState<ClientRecord[]>([]);
  const [leads, setLeads] = useState<LeadRecord[]>([]);
  const [proposals, setProposals] = useState<ProposalRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);

  const [leadForm, setLeadForm] = useState({ companyName: "", contactName: "", estimatedValueInr: "2500000", notes: "" });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/ems/sales");
      if (res.status === 403) {
        setForbidden(true);
        return;
      }
      if (res.ok) {
        const d = await res.json();
        setClients(d.clients ?? []);
        setLeads(d.leads ?? []);
        setProposals(d.proposals ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const addLead = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/ems/sales", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "CREATE_LEAD",
        ...leadForm,
        estimatedValueInr: Number(leadForm.estimatedValueInr) || 0,
      }),
    });
    const out = await res.json();
    if (!res.ok) return toast.error(out.error || "Failed");
    toast.success("Lead added to pipeline");
    setLeadForm({ companyName: "", contactName: "", estimatedValueInr: "2500000", notes: "" });
    await loadData();
  };

  const advanceLead = async (id: string, stage: LeadRecord["stage"]) => {
    const res = await fetch("/api/ems/sales", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "UPDATE_LEAD_STAGE", id, stage }),
    });
    if (res.ok) {
      toast.success(`Lead moved to ${stage}`);
      await loadData();
    }
  };

  return (
    <EmsPortalFrame
      title="Sales & Marketing CRM"
      subtitle="Enterprise accounts, qualified lead pipeline, proposals, and B2B revenue forecasts."
      loading={loading}
      forbidden={forbidden}
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-gray-200 bg-white p-5 lg:col-span-7 dark:border-gray-800 dark:bg-gray-900">
          <h2 className="mb-3 text-sm font-bold text-gray-900 dark:text-white">Active Sales Pipeline</h2>
          <div className="space-y-3">
            {leads.map((l) => (
              <div key={l.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-gray-200 p-3.5 text-xs dark:border-gray-800">
                <div>
                  <p className="font-bold text-gray-900 dark:text-white">{l.companyName} · ₹{l.estimatedValueInr.toLocaleString("en-IN")}</p>
                  <p className="text-gray-500">{l.contactName} ({l.source}) — {l.notes}</p>
                </div>
                <select
                  value={l.stage}
                  onChange={(e) => advanceLead(l.id, e.target.value as LeadRecord["stage"])}
                  className="rounded border border-gray-200 px-2 py-1 text-xs font-semibold dark:border-gray-700 dark:bg-gray-950"
                >
                  {["NEW", "QUALIFIED", "PROPOSAL", "NEGOTIATION", "CLOSED_WON", "CLOSED_LOST"].map((st) => (
                    <option key={st} value={st}>{st}</option>
                  ))}
                </select>
              </div>
            ))}
          </div>

          <h2 className="mt-6 mb-3 text-sm font-bold text-gray-900 dark:text-white">Proposals</h2>
          <div className="space-y-2">
            {proposals.map((p) => (
              <div key={p.id} className="flex items-center justify-between rounded-lg border border-gray-200 p-3 text-xs dark:border-gray-800">
                <span><strong>{p.proposalNumber}</strong> · {p.clientName} — {p.title}</span>
                <span className="font-bold text-indigo-600">₹{p.amountInr.toLocaleString("en-IN")} ({p.status})</span>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-6 lg:col-span-5">
          <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
            <h2 className="mb-3 text-sm font-bold text-gray-900 dark:text-white">Capture New Lead</h2>
            <form onSubmit={addLead} className="space-y-2.5 text-xs">
              <input required placeholder="Company Name" value={leadForm.companyName} onChange={(e) => setLeadForm({ ...leadForm, companyName: e.target.value })} className="w-full rounded-lg border border-gray-200 px-3 py-2 dark:border-gray-700 dark:bg-gray-950" />
              <input required placeholder="Contact Person" value={leadForm.contactName} onChange={(e) => setLeadForm({ ...leadForm, contactName: e.target.value })} className="w-full rounded-lg border border-gray-200 px-3 py-2 dark:border-gray-700 dark:bg-gray-950" />
              <input type="number" placeholder="Est. Value (INR)" value={leadForm.estimatedValueInr} onChange={(e) => setLeadForm({ ...leadForm, estimatedValueInr: e.target.value })} className="w-full rounded-lg border border-gray-200 px-3 py-2 dark:border-gray-700 dark:bg-gray-950" />
              <input placeholder="Deal notes" value={leadForm.notes} onChange={(e) => setLeadForm({ ...leadForm, notes: e.target.value })} className="w-full rounded-lg border border-gray-200 px-3 py-2 dark:border-gray-700 dark:bg-gray-950" />
              <button type="submit" className="w-full rounded-lg bg-gray-900 py-2 font-semibold text-white dark:bg-white dark:text-gray-900">Add Lead</button>
            </form>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
            <h2 className="mb-3 text-sm font-bold text-gray-900 dark:text-white">Enterprise Clients</h2>
            <div className="space-y-2">
              {clients.map((c) => (
                <div key={c.id} className="rounded-lg border border-gray-200 p-3 text-xs dark:border-gray-800">
                  <p className="font-bold text-gray-900 dark:text-white">{c.name}</p>
                  <p className="text-gray-500">{c.industry} · ARR ₹{c.annualValueInr.toLocaleString("en-IN")}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </EmsPortalFrame>
  );
}
