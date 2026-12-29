"use client";

import { useCallback, useEffect, useState } from "react";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import Navbar from "@/components/ui/Navbar";
import useAuth from "@/hooks/useAuth";
import type {
  AdminAssetRecord,
  AdminTicketRecord,
  AssetCategory,
  EmployeeView,
  Priority,
  ServiceTicketCategory,
  ServiceTicketStatus,
} from "@/lib/org-types";
import { canManageAdminOps } from "@/lib/rbac";
import AdminExtendedTabs from "@/components/ems/AdminExtendedTabs";
import toast from "react-hot-toast";
import {
  Building,
  CheckCircle2,
  KeyRound,
  Laptop,
  Plus,
  Ticket,
  X,
} from "lucide-react";

interface AssetItem extends AdminAssetRecord {
  assignedTo: {
    id: string;
    employeeId: string;
    name: string;
    departmentCode: string;
  } | null;
}

interface TicketItem extends AdminTicketRecord {
  requester: { id: string; name: string; departmentCode: string } | null;
  assignedTo: string | null;
}

export default function AdminOpsPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState<"tickets" | "assets" | "facilities">("tickets");
  const [tickets, setTickets] = useState<TicketItem[]>([]);
  const [assets, setAssets] = useState<AssetItem[]>([]);
  const [employees, setEmployees] = useState<EmployeeView[]>([]);
  const [loading, setLoading] = useState(true);

  const [ticketModal, setTicketModal] = useState(false);
  const [tForm, setTForm] = useState({
    title: "",
    category: "IT_ACCESS" as ServiceTicketCategory,
    priority: "MEDIUM" as Priority,
    description: "",
  });

  const [assetModal, setAssetModal] = useState(false);
  const [aForm, setAForm] = useState({
    assetTag: "",
    name: "",
    category: "LAPTOP" as AssetCategory,
    serialNumber: "",
    purchaseCost: "",
    notes: "",
  });

  const [assignAsset, setAssignAsset] = useState<AssetItem | null>(null);
  const [assignUserId, setAssignUserId] = useState("");
  const [pwResetTarget, setPwResetTarget] = useState<{
    userId: string;
    name: string;
    ticketId: string;
  } | null>(null);
  const [pwResetValue, setPwResetValue] = useState("");

  const isAdminOps = user ? canManageAdminOps(user) : false;

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [tRes, aRes, eRes] = await Promise.all([
        fetch("/api/admin-ops/tickets"),
        fetch("/api/admin-ops/assets"),
        fetch("/api/employees"),
      ]);
      if (tRes.ok) setTickets(await tRes.json());
      if (aRes.ok) setAssets(await aRes.json());
      if (eRes.ok) setEmployees(await eRes.json());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin-ops/tickets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(tForm),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.message || "Failed to create ticket");
      return;
    }
    toast.success(`Ticket ${data.ticketNumber} submitted to Admin Ops`);
    setTicketModal(false);
    setTForm({ title: "", category: "IT_ACCESS", priority: "MEDIUM", description: "" });
    await loadAll();
  };

  const handleTicketStatus = async (id: string, status: ServiceTicketStatus) => {
    const res = await fetch("/api/admin-ops/tickets", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.message || "Failed to update ticket");
      return;
    }
    toast.success(`Ticket marked ${status}`);
    await loadAll();
  };

  const handleCreateAsset = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin-ops/assets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...aForm,
        purchaseCost: Number(aForm.purchaseCost) || 0,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.message || "Failed to register asset");
      return;
    }
    toast.success(`Registered ${data.assetTag}`);
    setAssetModal(false);
    setAForm({ assetTag: "", name: "", category: "LAPTOP", serialNumber: "", purchaseCost: "", notes: "" });
    await loadAll();
  };

  const handleAssignAsset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignAsset) return;
    const res = await fetch("/api/admin-ops/assets", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: assignAsset.id,
        assignedToId: assignUserId || null,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.message || "Failed to update asset");
      return;
    }
    toast.success(assignUserId ? "Asset assigned" : "Asset reclaimed into stock");
    setAssignAsset(null);
    setAssignUserId("");
    await loadAll();
  };

  const handleReclaimAsset = async (assetId: string) => {
    const res = await fetch("/api/admin-ops/assets", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: assetId, assignedToId: null }),
    });
    if (!res.ok) {
      toast.error("Failed to reclaim asset");
      return;
    }
    toast.success("Asset reclaimed into stock");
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
                <Building size={24} />
                Corporate Admin &amp; IT Operations
              </h1>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Internal helpdesk tickets, workplace/travel requests, and laptop/security key MDM inventory.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setTicketModal(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gray-900 px-4 py-2 text-xs font-bold text-white hover:bg-gray-800 dark:bg-white dark:text-gray-900"
              >
                <Ticket size={14} /> New Service Ticket
              </button>
              {isAdminOps && (
                <button
                  onClick={() => setAssetModal(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-4 py-2 text-xs font-bold text-gray-800 dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                >
                  <Plus size={14} /> Register Asset
                </button>
              )}
            </div>
          </div>

          <div className="mb-6 flex gap-2 border-b border-gray-200 pb-3 dark:border-gray-800">
            <button
              onClick={() => setTab("tickets")}
              className={`rounded-lg px-4 py-2 text-xs font-bold ${
                tab === "tickets"
                  ? "bg-gray-900 text-white dark:bg-white dark:text-gray-900"
                  : "text-gray-500 hover:bg-gray-100 dark:text-gray-400"
              }`}
            >
              Service Helpdesk Tickets ({tickets.length})
            </button>
            <button
              onClick={() => setTab("assets")}
              className={`rounded-lg px-4 py-2 text-xs font-bold ${
                tab === "assets"
                  ? "bg-gray-900 text-white dark:bg-white dark:text-gray-900"
                  : "text-gray-500 hover:bg-gray-100 dark:text-gray-400"
              }`}
            >
              Devices &amp; MDM Assets ({assets.length})
            </button>
            <button
              onClick={() => setTab("facilities")}
              className={`rounded-lg px-4 py-2 text-xs font-bold ${
                tab === "facilities"
                  ? "bg-gray-900 text-white dark:bg-white dark:text-gray-900"
                  : "text-gray-500 hover:bg-gray-100 dark:text-gray-400"
              }`}
            >
              Rooms, Visitors &amp; Travel
            </button>
          </div>

          {loading ? (
            <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center text-sm text-gray-400 dark:border-gray-800 dark:bg-gray-900">
              Loading Admin Ops data...
            </div>
          ) : tab === "tickets" ? (
            <div className="space-y-4">
              {tickets.map((t) => (
                <div
                  key={t.id}
                  className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900"
                >
                  <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-gray-700 dark:text-gray-300">
                          {t.ticketNumber}
                        </span>
                        <span className="rounded bg-gray-100 px-2 py-0.5 text-[10px] font-bold text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                          {t.category}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            t.status === "RESOLVED" || t.status === "CLOSED"
                              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400"
                              : t.status === "IN_PROGRESS"
                                ? "bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-400"
                                : "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400"
                          }`}
                        >
                          {t.status}
                        </span>
                      </div>
                      <h3 className="text-base font-bold text-gray-900 dark:text-white">
                        {t.title}
                      </h3>
                      <p className="text-xs text-gray-500">
                        Requested by {t.requester?.name || "Employee"} ({t.departmentCode}) ·
                        Priority: {t.priority}
                      </p>
                      {t.description && <p className="text-xs text-gray-400">{t.description}</p>}
                    </div>

                    {isAdminOps && t.status !== "RESOLVED" && t.status !== "CLOSED" && (
                      <div className="flex flex-wrap gap-2">
                        {t.category === "IT_ACCESS" &&
                          t.requester &&
                          (user?.systemRole === "ADMIN" || user?.systemRole === "CEO") && (
                            <button
                              onClick={() => {
                                setPwResetTarget({
                                  userId: t.requester!.id,
                                  name: t.requester!.name,
                                  ticketId: t.id,
                                });
                                setPwResetValue("");
                              }}
                              className="inline-flex items-center gap-1 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-900 dark:bg-indigo-950/50 dark:text-indigo-300"
                            >
                              <KeyRound size={12} /> Reset Password
                            </button>
                          )}
                        {t.status === "OPEN" && (
                          <button
                            onClick={() => handleTicketStatus(t.id, "IN_PROGRESS")}
                            className="rounded-xl border border-blue-200 px-3 py-1.5 text-xs font-bold text-blue-600"
                          >
                            Start Work
                          </button>
                        )}
                        <button
                          onClick={() => handleTicketStatus(t.id, "RESOLVED")}
                          className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white"
                        >
                          <CheckCircle2 size={13} /> Resolve
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : tab === "facilities" ? (
            <AdminExtendedTabs canManageAdmin={isAdminOps} />
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-gray-100 bg-gray-50 uppercase text-gray-500 dark:border-gray-800 dark:bg-gray-950">
                  <tr>
                    <th className="px-4 py-3">Asset Tag</th>
                    <th className="px-4 py-3">Hardware / Item</th>
                    <th className="px-4 py-3">Serial</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Assigned Employee</th>
                    {isAdminOps && <th className="px-4 py-3 text-right">Action</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                  {assets.map((a) => (
                    <tr key={a.id}>
                      <td className="px-4 py-3 font-mono font-bold text-gray-900 dark:text-white">
                        {a.assetTag}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-white">
                          <Laptop size={14} className="text-gray-400" />
                          {a.name}
                        </div>
                        <div className="text-[11px] text-gray-400">
                          {a.category} · ₹{a.purchaseCost.toLocaleString("en-IN")}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-gray-500">{a.serialNumber}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            a.status === "IN_STOCK"
                              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400"
                              : "bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-400"
                          }`}
                        >
                          {a.status}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {a.assignedTo ? (
                          <span className="font-semibold text-gray-800 dark:text-gray-200">
                            {a.assignedTo.name} ({a.assignedTo.employeeId})
                          </span>
                        ) : (
                          <span className="text-gray-400">null (In Stock)</span>
                        )}
                      </td>
                      {isAdminOps && (
                        <td className="px-4 py-3 text-right">
                          {a.assignedToId ? (
                            <button
                              onClick={() => handleReclaimAsset(a.id)}
                              className="rounded-lg border border-red-200 px-2.5 py-1 text-[11px] font-semibold text-red-600"
                            >
                              Reclaim
                            </button>
                          ) : (
                            <button
                              onClick={() => {
                                setAssignAsset(a);
                                setAssignUserId(employees[0]?.id || "");
                              }}
                              className="rounded-lg bg-gray-900 px-2.5 py-1 text-[11px] font-bold text-white dark:bg-white dark:text-gray-900"
                            >
                              Assign
                            </button>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </main>

        {/* New Service Ticket Modal */}
        {ticketModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
            <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-gray-800 dark:bg-gray-950">
              <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4 dark:border-gray-800">
                <h2 className="text-sm font-bold text-gray-900 dark:text-white">
                  Submit Admin / IT Support Ticket
                </h2>
                <button onClick={() => setTicketModal(false)} className="text-gray-400">
                  <X size={16} />
                </button>
              </div>
              <form onSubmit={handleCreateTicket} className="space-y-3 px-6 py-5">
                <input
                  placeholder="Request Title"
                  value={tForm.title}
                  onChange={(e) => setTForm({ ...tForm, title: e.target.value })}
                  className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                  required
                />
                <div className="grid grid-cols-2 gap-3">
                  <select
                    value={tForm.category}
                    onChange={(e) =>
                      setTForm({ ...tForm, category: e.target.value as ServiceTicketCategory })
                    }
                    className="rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                  >
                    <option value="IT_ACCESS">IT Access / VPN</option>
                    <option value="HARDWARE">Laptop / Hardware</option>
                    <option value="FACILITIES">Facilities / Badge</option>
                    <option value="TRAVEL_PROCUREMENT">Travel / Procurement</option>
                    <option value="OFFBOARDING">Offboarding</option>
                  </select>
                  <select
                    value={tForm.priority}
                    onChange={(e) => setTForm({ ...tForm, priority: e.target.value as Priority })}
                    className="rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                  >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                    <option value="URGENT">Urgent</option>
                  </select>
                </div>
                <textarea
                  rows={3}
                  placeholder="Details..."
                  value={tForm.description}
                  onChange={(e) => setTForm({ ...tForm, description: e.target.value })}
                  className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                />
                <button className="w-full rounded-xl bg-gray-900 py-2.5 text-sm font-bold text-white dark:bg-white dark:text-gray-900">
                  Submit Ticket
                </button>
              </form>
            </div>
          </div>
        )}

        {/* Register Asset Modal */}
        {assetModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
            <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-gray-800 dark:bg-gray-950">
              <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4 dark:border-gray-800">
                <h2 className="text-sm font-bold text-gray-900 dark:text-white">
                  Register Corporate Asset
                </h2>
                <button onClick={() => setAssetModal(false)} className="text-gray-400">
                  <X size={16} />
                </button>
              </div>
              <form onSubmit={handleCreateAsset} className="space-y-3 px-6 py-5">
                <div className="grid grid-cols-2 gap-3">
                  <input
                    placeholder="KERNL-LAP-003"
                    value={aForm.assetTag}
                    onChange={(e) => setAForm({ ...aForm, assetTag: e.target.value })}
                    className="rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                    required
                  />
                  <select
                    value={aForm.category}
                    onChange={(e) => setAForm({ ...aForm, category: e.target.value as AssetCategory })}
                    className="rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                  >
                    <option value="LAPTOP">Laptop</option>
                    <option value="MOBILE">Mobile</option>
                    <option value="SERVER">Server</option>
                    <option value="BADGE">Security Badge / Key</option>
                    <option value="SOFTWARE_SEAT">Software Seat</option>
                  </select>
                </div>
                <input
                  placeholder="Asset Name (e.g. ThinkPad X1 Carbon)"
                  value={aForm.name}
                  onChange={(e) => setAForm({ ...aForm, name: e.target.value })}
                  className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                  required
                />
                <div className="grid grid-cols-2 gap-3">
                  <input
                    placeholder="Serial Number"
                    value={aForm.serialNumber}
                    onChange={(e) => setAForm({ ...aForm, serialNumber: e.target.value })}
                    className="rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                    required
                  />
                  <input
                    type="number"
                    placeholder="Cost (INR)"
                    value={aForm.purchaseCost}
                    onChange={(e) => setAForm({ ...aForm, purchaseCost: e.target.value })}
                    className="rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                  />
                </div>
                <button className="w-full rounded-xl bg-gray-900 py-2.5 text-sm font-bold text-white dark:bg-white dark:text-gray-900">
                  Add to Inventory
                </button>
              </form>
            </div>
          </div>
        )}

        {/* Admin Password Reset Modal */}
        {pwResetTarget && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
            <div className="w-full max-w-sm rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-gray-800 dark:bg-gray-950">
              <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4 dark:border-gray-800">
                <h2 className="flex items-center gap-2 text-sm font-bold text-gray-900 dark:text-white">
                  <KeyRound size={15} className="text-indigo-600" />
                  Reset Password — {pwResetTarget.name}
                </h2>
                <button onClick={() => setPwResetTarget(null)} className="text-gray-400">
                  <X size={16} />
                </button>
              </div>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  try {
                    const res = await fetch("/api/v1/auth/password-reset", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        targetUserId: pwResetTarget.userId,
                        newPassword: pwResetValue,
                      }),
                    });
                    const out = await res.json();
                    if (!res.ok) throw new Error(out.error || out.message || "Reset failed");
                    await handleTicketStatus(pwResetTarget.ticketId, "RESOLVED");
                    toast.success(`Password reset & ticket resolved for ${pwResetTarget.name}`);
                    setPwResetTarget(null);
                    setPwResetValue("");
                  } catch (err: unknown) {
                    toast.error(err instanceof Error ? err.message : "Reset failed");
                  }
                }}
                className="space-y-3 px-6 py-5"
              >
                <p className="text-xs text-gray-500">
                  Issue a temporary password (min 8 chars). All active sessions will be revoked and the ticket marked RESOLVED.
                </p>
                <input
                  type="text"
                  required
                  minLength={8}
                  placeholder="Temporary password..."
                  value={pwResetValue}
                  onChange={(e) => setPwResetValue(e.target.value)}
                  className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                />
                <button
                  type="submit"
                  className="w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-bold text-white hover:bg-indigo-700"
                >
                  Reset Password &amp; Resolve Ticket
                </button>
              </form>
            </div>
          </div>
        )}

        {/* Assign Asset Modal */}
        {assignAsset && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
            <div className="w-full max-w-sm rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-gray-800 dark:bg-gray-950">
              <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4 dark:border-gray-800">
                <h2 className="text-sm font-bold text-gray-900 dark:text-white">
                  Assign {assignAsset.assetTag}
                </h2>
                <button onClick={() => setAssignAsset(null)} className="text-gray-400">
                  <X size={16} />
                </button>
              </div>
              <form onSubmit={handleAssignAsset} className="space-y-4 px-6 py-5">
                <select
                  value={assignUserId}
                  onChange={(e) => setAssignUserId(e.target.value)}
                  className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                  required
                >
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.name} ({emp.employeeId} · {emp.departmentCode})
                    </option>
                  ))}
                </select>
                <button className="w-full rounded-xl bg-gray-900 py-2.5 text-sm font-bold text-white dark:bg-white dark:text-gray-900">
                  Assign Asset
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    </ProtectedRoute>
  );
}
