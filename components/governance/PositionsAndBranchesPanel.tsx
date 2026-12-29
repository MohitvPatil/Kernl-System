"use client";

import { useCallback, useEffect, useState } from "react";
import type { BranchRecord, PositionRecord, SystemRole } from "@/lib/org-types";
import { ALL_ROLES, hasPermission, isGlobalController } from "@/lib/rbac";
import useAuth from "@/hooks/useAuth";
import toast from "react-hot-toast";
import { Building2, MapPin, Plus, ToggleLeft, ToggleRight } from "lucide-react";

export default function PositionsAndBranchesPanel() {
  const { user } = useAuth();
  const [positions, setPositions] = useState<PositionRecord[]>([]);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const [posForm, setPosForm] = useState({
    code: "",
    title: "",
    departmentCode: user?.departmentCode || "IT",
    level: "5",
    defaultSystemRole: "SENIOR" as SystemRole,
    description: "",
  });

  const [branchForm, setBranchForm] = useState({
    code: "",
    name: "",
    city: "",
    address: "",
    isHeadquarters: false,
  });

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [pRes, bRes] = await Promise.all([fetch("/api/positions"), fetch("/api/branches")]);
      if (pRes.ok) setPositions(await pRes.json());
      if (bRes.ok) {
        const bJson = await bRes.json();
        setBranches(bJson.branches ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const canManagePos = user ? hasPermission(user, "positions:manage") : false;
  const canAddBranch = user ? isGlobalController(user) : false;

  const createPosition = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/positions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...posForm,
        level: Number(posForm.level) as 1 | 2 | 3 | 4 | 5 | 6,
      }),
    });
    const out = await res.json();
    if (!res.ok) return toast.error(out.error || "Failed to create position");
    toast.success(`Position ${out.code} created`);
    setPosForm({ ...posForm, code: "", title: "", description: "" });
    await loadAll();
  };

  const togglePosition = async (pos: PositionRecord) => {
    const res = await fetch(`/api/positions/${pos.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active: !pos.active }),
    });
    const out = await res.json();
    if (!res.ok) return toast.error(out.error || "Failed to update position");
    toast.success(`${out.title} ${out.active ? "activated" : "deactivated"}`);
    await loadAll();
  };

  const createBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/branches", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(branchForm),
    });
    const out = await res.json();
    if (!res.ok) return toast.error(out.error || "Failed to add branch");
    toast.success(`Branch ${out.code} added`);
    setBranchForm({ code: "", name: "", city: "", address: "", isHeadquarters: false });
    await loadAll();
  };

  if (loading) {
    return <div className="h-40 animate-pulse rounded-2xl bg-gray-200 dark:bg-gray-900" />;
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-gray-200 bg-white p-5 lg:col-span-8 dark:border-gray-800 dark:bg-gray-900">
          <h2 className="mb-3 text-sm font-bold text-gray-900 dark:text-white">
            Configurable Organizational Positions ({positions.length})
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-gray-100 text-[11px] uppercase text-gray-400 dark:border-gray-800">
                <tr>
                  <th className="py-2 pr-3">Code</th>
                  <th className="py-2 pr-3">Title</th>
                  <th className="py-2 pr-3">Dept</th>
                  <th className="py-2 pr-3">Level</th>
                  <th className="py-2 pr-3">Default Role</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {positions.map((pos) => (
                  <tr key={pos.id}>
                    <td className="py-2 pr-3 font-mono font-semibold text-indigo-600">{pos.code}</td>
                    <td className="py-2 pr-3 font-semibold text-gray-900 dark:text-white">{pos.title}</td>
                    <td className="py-2 pr-3">{pos.departmentCode}</td>
                    <td className="py-2 pr-3">L{pos.level}</td>
                    <td className="py-2 pr-3">{pos.defaultSystemRole}</td>
                    <td className="py-2">
                      {canManagePos ? (
                        <button
                          onClick={() => togglePosition(pos)}
                          className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-semibold ${
                            pos.active
                              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                              : "bg-gray-100 text-gray-500 dark:bg-gray-800"
                          }`}
                        >
                          {pos.active ? <ToggleRight size={13} /> : <ToggleLeft size={13} />}
                          {pos.active ? "Active" : "Inactive"}
                        </button>
                      ) : (
                        <span>{pos.active ? "Active" : "Inactive"}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="space-y-6 lg:col-span-4">
          {canManagePos && (
            <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
              <h3 className="mb-3 flex items-center gap-1.5 text-sm font-bold text-gray-900 dark:text-white">
                <Plus size={15} /> Create Position
              </h3>
              <form onSubmit={createPosition} className="space-y-2.5 text-xs">
                <input
                  required
                  placeholder="Code (e.g. POS-DEVOPS)"
                  value={posForm.code}
                  onChange={(e) => setPosForm({ ...posForm, code: e.target.value })}
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 dark:border-gray-700 dark:bg-gray-950"
                />
                <input
                  required
                  placeholder="Position Title"
                  value={posForm.title}
                  onChange={(e) => setPosForm({ ...posForm, title: e.target.value })}
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 dark:border-gray-700 dark:bg-gray-950"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    required
                    placeholder="Dept (IT, HR...)"
                    value={posForm.departmentCode}
                    onChange={(e) => setPosForm({ ...posForm, departmentCode: e.target.value })}
                    className="rounded-lg border border-gray-200 px-3 py-2 dark:border-gray-700 dark:bg-gray-950"
                  />
                  <select
                    value={posForm.level}
                    onChange={(e) => setPosForm({ ...posForm, level: e.target.value })}
                    className="rounded-lg border border-gray-200 px-2 py-2 dark:border-gray-700 dark:bg-gray-950"
                  >
                    {[1, 2, 3, 4, 5, 6].map((lvl) => (
                      <option key={lvl} value={String(lvl)}>
                        Level {lvl}
                      </option>
                    ))}
                  </select>
                </div>
                <select
                  value={posForm.defaultSystemRole}
                  onChange={(e) =>
                    setPosForm({ ...posForm, defaultSystemRole: e.target.value as SystemRole })
                  }
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 dark:border-gray-700 dark:bg-gray-950"
                >
                  {ALL_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  className="w-full rounded-lg bg-gray-900 py-2 font-semibold text-white dark:bg-white dark:text-gray-900"
                >
                  Add Configurable Position
                </button>
              </form>
            </div>
          )}

          <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
            <h3 className="mb-3 flex items-center gap-1.5 text-sm font-bold text-gray-900 dark:text-white">
              <Building2 size={15} /> Office Branches ({branches.length})
            </h3>
            <div className="space-y-2">
              {branches.map((b) => (
                <div key={b.id} className="rounded-lg border border-gray-200 p-3 text-xs dark:border-gray-800">
                  <div className="flex items-center justify-between font-bold text-gray-900 dark:text-white">
                    <span>{b.name}</span>
                    <span className="text-indigo-600">{b.code}</span>
                  </div>
                  <p className="mt-1 flex items-center gap-1 text-gray-500">
                    <MapPin size={11} /> {b.address}
                  </p>
                </div>
              ))}
            </div>

            {canAddBranch && (
              <form onSubmit={createBranch} className="mt-4 space-y-2 border-t border-gray-100 pt-3 text-xs dark:border-gray-800">
                <p className="font-semibold text-gray-700 dark:text-gray-300">Add Branch</p>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    required
                    placeholder="DEL-NCR"
                    value={branchForm.code}
                    onChange={(e) => setBranchForm({ ...branchForm, code: e.target.value })}
                    className="rounded-lg border border-gray-200 px-2.5 py-1.5 dark:border-gray-700 dark:bg-gray-950"
                  />
                  <input
                    required
                    placeholder="City"
                    value={branchForm.city}
                    onChange={(e) => setBranchForm({ ...branchForm, city: e.target.value })}
                    className="rounded-lg border border-gray-200 px-2.5 py-1.5 dark:border-gray-700 dark:bg-gray-950"
                  />
                </div>
                <input
                  required
                  placeholder="Branch Name"
                  value={branchForm.name}
                  onChange={(e) => setBranchForm({ ...branchForm, name: e.target.value })}
                  className="w-full rounded-lg border border-gray-200 px-2.5 py-1.5 dark:border-gray-700 dark:bg-gray-950"
                />
                <input
                  required
                  placeholder="Office Address"
                  value={branchForm.address}
                  onChange={(e) => setBranchForm({ ...branchForm, address: e.target.value })}
                  className="w-full rounded-lg border border-gray-200 px-2.5 py-1.5 dark:border-gray-700 dark:bg-gray-950"
                />
                <button
                  type="submit"
                  className="w-full rounded-lg border border-gray-300 py-1.5 font-semibold text-gray-800 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200"
                >
                  Save Branch
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
