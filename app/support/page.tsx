"use client";

import { useCallback, useEffect, useState } from "react";
import EmsPortalFrame from "@/components/ems/EmsPortalFrame";
import type { SupportTicketRecord } from "@/lib/org-types";
import toast from "react-hot-toast";

export default function SupportPage() {
  const [tickets, setTickets] = useState<SupportTicketRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/ems/support");
      if (res.status === 403) {
        setForbidden(true);
        return;
      }
      if (res.ok) {
        const d = await res.json();
        setTickets(d.tickets ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const updateTicket = async (id: string, status: SupportTicketRecord["status"]) => {
    const res = await fetch("/api/ems/support", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "UPDATE_TICKET", id, status }),
    });
    const out = await res.json();
    if (!res.ok) return toast.error(out.error || "Forbidden");
    toast.success(`Ticket updated to ${status}`);
    await loadData();
  };

  return (
    <EmsPortalFrame
      title="Customer Support & SLA Desk"
      subtitle="B2B Enterprise & B2C customer tickets, SLA breach tracking, escalations, and CSAT scores."
      loading={loading}
      forbidden={forbidden}
    >
      <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
        <div className="space-y-3">
          {tickets.map((t) => (
            <div key={t.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-gray-200 p-4 text-xs dark:border-gray-800">
              <div>
                <p className="font-bold text-gray-900 dark:text-white">
                  {t.ticketNumber} · {t.customerName} ({t.customerTier})
                </p>
                <p className="mt-1 text-gray-600 dark:text-gray-300">{t.subject}</p>
                <p className="mt-1 text-gray-400">Priority: {t.priority} · SLA Breached: {t.slaBreached ? "YES" : "No"}</p>
              </div>
              <select
                value={t.status}
                onChange={(e) => updateTicket(t.id, e.target.value as SupportTicketRecord["status"])}
                className="rounded border border-gray-200 px-2.5 py-1.5 text-xs font-semibold dark:border-gray-700 dark:bg-gray-950"
              >
                {["OPEN", "IN_PROGRESS", "ESCALATED", "RESOLVED", "CLOSED"].map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
            </div>
          ))}
        </div>
      </div>
    </EmsPortalFrame>
  );
}
