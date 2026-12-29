"use client";

import { useCallback, useEffect, useState } from "react";
import type { EmployeeView, LoginHistoryRecord, RoleEntityRecord } from "@/lib/org-types";
import toast from "react-hot-toast";
import { ArrowRightLeft, Building, GitBranch, KeyRound, Plus, Shield, UserCheck } from "lucide-react";

interface OrgTreePayload {
  company: string;
  branches: Array<{ id: string; code: string; name: string; city: string }>;
  departments: Array<{
    code: string;
    name: string;
    employeeCount: number;
    divisions: Array<{ id: string; code: string; name: string }>;
    teams: Array<{ id: string; code: string; name: string }>;
  }>;
  totalPositions: number;
}

interface RoleCatalogPayload {
  roles: Array<RoleEntityRecord & { permissionIds: string[] }>;
  permissions: Array<{ id: string; key: string; module: string; resource: string; action: string; description: string }>;
}

export default function DynamicHierarchyAndRolesPanel() {
  const [tree, setTree] = useState<OrgTreePayload | null>(null);
  const [catalog, setCatalog] = useState<RoleCatalogPayload | null>(null);
  const [employees, setEmployees] = useState<EmployeeView[]>([]);
  const [loginHistory, setLoginHistory] = useState<LoginHistoryRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const [divForm, setDivForm] = useState({ code: "", name: "", departmentCode: "IT", description: "" });
  const [roleForm, setRoleForm] = useState({
    code: "",
    name: "",
    rank: "45",
    scope: "DEPARTMENT" as "GLOBAL" | "DEPARTMENT" | "DIVISION" | "TEAM" | "INDIVIDUAL",
    permissionKeys: "finance:expense_claims:view,approvals:requests:approve",
  });

  const [assignRoleForm, setAssignRoleForm] = useState({
    userId: "",
    roleId: "",
    expiresAt: "",
    notes: "Granted via Governance Console",
  });

  const [transferForm, setTransferForm] = useState({
    userId: "",
    targetDepartmentCode: "IT",
    targetPositionTitle: "",
    reason: "Organizational Realignment",
  });

  const [managerForm, setManagerForm] = useState({
    employeeId: "",
    managerId: "",
  });

  const [overrideForm, setOverrideForm] = useState({
    permissionKey: "finance:expense_claims:view",
    effect: "ALLOW" as "ALLOW" | "DENY",
    reason: "Temporary project requirement",
  });

  const [userAccess, setUserAccess] = useState<{
    userRoles: Array<{ id: string; active: boolean; isTemporary: boolean; expiresAt: string | null; role: { code: string; name: string } | null }>;
    userPermissions: Array<{ id: string; effect: "ALLOW" | "DENY"; reason: string; permission: { key: string } | null }>;
  } | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [tRes, rRes, eRes, lRes] = await Promise.all([
        fetch("/api/v1/org/tree"),
        fetch("/api/v1/roles"),
        fetch("/api/employees"),
        fetch("/api/v1/auth/login-history"),
      ]);
      if (tRes.ok) setTree(await tRes.json());
      if (rRes.ok) {
        const cat: RoleCatalogPayload = await rRes.json();
        setCatalog(cat);
        if (!assignRoleForm.roleId && cat.roles[0]?.id) {
          setAssignRoleForm((f) => ({ ...f, roleId: cat.roles[0].id }));
        }
      }
      if (eRes.ok) {
        const emps: EmployeeView[] = await eRes.json();
        setEmployees(emps);
        if (emps[0]?.id) {
          setAssignRoleForm((f) => ({ ...f, userId: f.userId || emps[0].id }));
          setTransferForm((f) => ({ ...f, userId: f.userId || emps[0].id }));
          setManagerForm((f) => ({ ...f, employeeId: f.employeeId || emps[1]?.id || emps[0].id, managerId: f.managerId || emps[0].id }));
        }
      }
      if (lRes.ok) setLoginHistory(await lRes.json());
    } finally {
      setLoading(false);
    }
  }, [assignRoleForm.roleId]);

  const loadUserAccess = useCallback(async (userId: string) => {
    if (!userId) return;
    const res = await fetch(`/api/v1/roles?userId=${encodeURIComponent(userId)}`);
    if (res.ok) setUserAccess(await res.json());
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (assignRoleForm.userId) {
      void loadUserAccess(assignRoleForm.userId);
    }
  }, [assignRoleForm.userId, loadUserAccess]);

  const createDivision = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/v1/org/tree", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "CREATE_DIVISION", ...divForm }),
    });
    const out = await res.json();
    if (!res.ok) return toast.error(out.error || "Failed to create division");
    toast.success(`Division ${out.code} created`);
    setDivForm({ code: "", name: "", departmentCode: "IT", description: "" });
    await loadAll();
  };

  const createRole = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/v1/roles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "CREATE_ROLE",
        code: roleForm.code,
        name: roleForm.name,
        rank: Number(roleForm.rank),
        scope: roleForm.scope,
        permissionKeys: roleForm.permissionKeys.split(",").map((s) => s.trim()).filter(Boolean),
      }),
    });
    const out = await res.json();
    if (!res.ok) return toast.error(out.error || "Failed to create role");
    toast.success(`Custom role ${out.code} created`);
    setRoleForm({ ...roleForm, code: "", name: "" });
    await loadAll();
  };

  const assignUserRole = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/v1/roles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "ASSIGN_ROLE",
        userId: assignRoleForm.userId,
        roleId: assignRoleForm.roleId,
        isTemporary: Boolean(assignRoleForm.expiresAt),
        expiresAt: assignRoleForm.expiresAt ? new Date(assignRoleForm.expiresAt).toISOString() : null,
        notes: assignRoleForm.notes,
      }),
    });
    const out = await res.json();
    if (!res.ok) return toast.error(out.error || "Failed to assign role");
    toast.success("Role assigned cleanly");
    await Promise.all([loadAll(), loadUserAccess(assignRoleForm.userId)]);
  };

  const revokeUserRole = async (assignmentId: string) => {
    const res = await fetch("/api/v1/roles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "REVOKE_ROLE", assignmentId, reason: "Revoked via Governance Console" }),
    });
    const out = await res.json();
    if (!res.ok) return toast.error(out.error || "Failed to revoke role");
    toast.success("Role grant revoked");
    await Promise.all([loadAll(), loadUserAccess(assignRoleForm.userId)]);
  };

  const applyPermissionOverride = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignRoleForm.userId) return;
    const res = await fetch("/api/v1/roles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "OVERRIDE_PERMISSION",
        userId: assignRoleForm.userId,
        permissionKey: overrideForm.permissionKey,
        effect: overrideForm.effect,
        reason: overrideForm.reason,
      }),
    });
    const out = await res.json();
    if (!res.ok) return toast.error(out.error || "Override failed");
    toast.success(`Permission override (${overrideForm.effect}) saved`);
    await loadUserAccess(assignRoleForm.userId);
  };

  const transferEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/v1/org/tree", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "TRANSFER_EMPLOYEE",
        ...transferForm,
      }),
    });
    const out = await res.json();
    if (!res.ok) return toast.error(out.error || "Transfer failed");
    toast.success("Employee transferred & position history recorded");
    await loadAll();
  };

  const updateReportingManager = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/v1/positions/assign", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "SET_MANAGER",
        ...managerForm,
      }),
    });
    const out = await res.json();
    if (!res.ok) return toast.error(out.error || "Cycle check blocked reporting update");
    toast.success("Reporting manager updated");
    await loadAll();
  };

  if (loading) {
    return <div className="h-48 animate-pulse rounded-2xl bg-gray-200 dark:bg-gray-900" />;
  }

  return (
    <div className="space-y-6">
      {/* Row 1: Multi-Role Grant, Transfer, and Cycle-Checked Manager Assignment */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
          <h3 className="mb-3 flex items-center gap-1.5 text-sm font-bold text-gray-900 dark:text-white">
            <UserCheck size={15} className="text-indigo-600" /> Assign Multi / Temporary Role
          </h3>
          <form onSubmit={assignUserRole} className="space-y-2 text-xs">
            <select value={assignRoleForm.userId} onChange={(e) => setAssignRoleForm({ ...assignRoleForm, userId: e.target.value })} className="w-full rounded-lg border border-gray-200 px-2.5 py-2 dark:border-gray-700 dark:bg-gray-950">
              {employees.map((emp) => <option key={emp.id} value={emp.id}>{emp.name} ({emp.departmentCode})</option>)}
            </select>
            <select value={assignRoleForm.roleId} onChange={(e) => setAssignRoleForm({ ...assignRoleForm, roleId: e.target.value })} className="w-full rounded-lg border border-gray-200 px-2.5 py-2 dark:border-gray-700 dark:bg-gray-950">
              {catalog?.roles.map((r) => <option key={r.id} value={r.id}>{r.name} ({r.code})</option>)}
            </select>
            <input type="date" value={assignRoleForm.expiresAt} onChange={(e) => setAssignRoleForm({ ...assignRoleForm, expiresAt: e.target.value })} className="w-full rounded-lg border border-gray-200 px-2.5 py-2 dark:border-gray-700 dark:bg-gray-950" title="Optional expiration date for temporary roles" />
            <button type="submit" className="w-full rounded-lg bg-indigo-600 py-2 font-semibold text-white">Grant Role</button>
          </form>

          {userAccess && (
            <div className="mt-3 space-y-2 border-t border-gray-100 pt-3 text-[11px] dark:border-gray-800">
              <p className="font-bold text-gray-700 dark:text-gray-300">Active Role Grants (Revoke)</p>
              <div className="max-h-24 space-y-1 overflow-y-auto">
                {userAccess.userRoles.filter((ur) => ur.active).map((ur) => (
                  <div key={ur.id} className="flex items-center justify-between rounded bg-gray-50 px-2 py-1 dark:bg-gray-950">
                    <span className="truncate font-semibold text-gray-800 dark:text-gray-200">
                      {ur.role?.name || ur.role?.code} {ur.isTemporary ? "(Temp)" : ""}
                    </span>
                    <button
                      type="button"
                      onClick={() => revokeUserRole(ur.id)}
                      className="text-[10px] font-bold text-rose-600 hover:underline"
                    >
                      Revoke
                    </button>
                  </div>
                ))}
              </div>

              <form onSubmit={applyPermissionOverride} className="space-y-1.5 border-t border-gray-100 pt-2 dark:border-gray-800">
                <p className="font-bold text-gray-700 dark:text-gray-300">Direct Permission Override</p>
                <div className="flex gap-1.5">
                  <select
                    value={overrideForm.permissionKey}
                    onChange={(e) => setOverrideForm({ ...overrideForm, permissionKey: e.target.value })}
                    className="min-w-0 flex-1 rounded border border-gray-200 px-2 py-1 font-mono text-[10px] dark:border-gray-700 dark:bg-gray-950"
                  >
                    {catalog?.permissions.map((p) => (
                      <option key={p.id} value={p.key}>{p.key}</option>
                    ))}
                  </select>
                  <select
                    value={overrideForm.effect}
                    onChange={(e) => setOverrideForm({ ...overrideForm, effect: e.target.value as "ALLOW" | "DENY" })}
                    className="rounded border border-gray-200 px-2 py-1 font-bold dark:border-gray-700 dark:bg-gray-950"
                  >
                    <option value="ALLOW">ALLOW</option>
                    <option value="DENY">DENY</option>
                  </select>
                </div>
                <button type="submit" className="w-full rounded bg-gray-900 py-1 font-semibold text-white dark:bg-white dark:text-gray-900">
                  Apply Override ({userAccess.userPermissions.length} existing)
                </button>
              </form>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
          <h3 className="mb-3 flex items-center gap-1.5 text-sm font-bold text-gray-900 dark:text-white">
            <ArrowRightLeft size={15} className="text-emerald-600" /> Transfer Department &amp; Position
          </h3>
          <form onSubmit={transferEmployee} className="space-y-2 text-xs">
            <select value={transferForm.userId} onChange={(e) => setTransferForm({ ...transferForm, userId: e.target.value })} className="w-full rounded-lg border border-gray-200 px-2.5 py-2 dark:border-gray-700 dark:bg-gray-950">
              {employees.map((emp) => <option key={emp.id} value={emp.id}>{emp.name} ({emp.departmentCode})</option>)}
            </select>
            <select value={transferForm.targetDepartmentCode} onChange={(e) => setTransferForm({ ...transferForm, targetDepartmentCode: e.target.value })} className="w-full rounded-lg border border-gray-200 px-2.5 py-2 dark:border-gray-700 dark:bg-gray-950">
              {tree?.departments.map((d) => <option key={d.code} value={d.code}>{d.code} — {d.name}</option>)}
            </select>
            <input placeholder="New Position Title (optional)" value={transferForm.targetPositionTitle} onChange={(e) => setTransferForm({ ...transferForm, targetPositionTitle: e.target.value })} className="w-full rounded-lg border border-gray-200 px-2.5 py-2 dark:border-gray-700 dark:bg-gray-950" />
            <button type="submit" className="w-full rounded-lg bg-emerald-600 py-2 font-semibold text-white">Execute Transfer</button>
          </form>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
          <h3 className="mb-3 flex items-center gap-1.5 text-sm font-bold text-gray-900 dark:text-white">
            <GitBranch size={15} className="text-sky-600" /> Reporting Manager (Cycle-Safe)
          </h3>
          <form onSubmit={updateReportingManager} className="space-y-2 text-xs">
            <select value={managerForm.employeeId} onChange={(e) => setManagerForm({ ...managerForm, employeeId: e.target.value })} className="w-full rounded-lg border border-gray-200 px-2.5 py-2 dark:border-gray-700 dark:bg-gray-950">
              {employees.map((emp) => <option key={emp.id} value={emp.id}>Emp: {emp.name}</option>)}
            </select>
            <select value={managerForm.managerId} onChange={(e) => setManagerForm({ ...managerForm, managerId: e.target.value })} className="w-full rounded-lg border border-gray-200 px-2.5 py-2 dark:border-gray-700 dark:bg-gray-950">
              {employees.map((emp) => <option key={emp.id} value={emp.id}>Mgr: {emp.name}</option>)}
            </select>
            <p className="text-[11px] text-gray-400">Circular hierarchies are automatically blocked (400).</p>
            <button type="submit" className="w-full rounded-lg bg-gray-900 py-2 font-semibold text-white dark:bg-white dark:text-gray-900">Save Manager</button>
          </form>
        </div>
      </div>

      {/* Row 2: Org Tree + Create Division/Custom Role */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-gray-200 bg-white p-5 lg:col-span-7 dark:border-gray-800 dark:bg-gray-900">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-gray-900 dark:text-white">
            <GitBranch size={16} className="text-indigo-600" />
            Organizational Hierarchy Tree ({tree?.company})
          </h2>
          <div className="space-y-3">
            {tree?.departments.map((dept) => (
              <div key={dept.code} className="rounded-xl border border-gray-200 p-3.5 text-xs dark:border-gray-800">
                <div className="flex items-center justify-between font-bold text-gray-900 dark:text-white">
                  <span>{dept.code} — {dept.name}</span>
                  <span className="text-indigo-600">{dept.employeeCount} staff</span>
                </div>
                {dept.divisions.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {dept.divisions.map((div) => (
                      <span key={div.id} className="rounded bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                        Div: {div.name} ({div.code})
                      </span>
                    ))}
                  </div>
                )}
                {dept.teams.length > 0 && (
                  <p className="mt-1.5 text-[11px] text-gray-500">
                    Teams: {dept.teams.map((t) => t.name).join(" · ")}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-6 lg:col-span-5">
          <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
            <h3 className="mb-3 flex items-center gap-1.5 text-sm font-bold text-gray-900 dark:text-white">
              <Building size={15} /> Create Division
            </h3>
            <form onSubmit={createDivision} className="space-y-2.5 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <input required placeholder="DIV-IT-AI" value={divForm.code} onChange={(e) => setDivForm({ ...divForm, code: e.target.value })} className="rounded-lg border border-gray-200 px-3 py-2 dark:border-gray-700 dark:bg-gray-950" />
                <input required placeholder="Dept (IT, HR...)" value={divForm.departmentCode} onChange={(e) => setDivForm({ ...divForm, departmentCode: e.target.value })} className="rounded-lg border border-gray-200 px-3 py-2 dark:border-gray-700 dark:bg-gray-950" />
              </div>
              <input required placeholder="Division Name" value={divForm.name} onChange={(e) => setDivForm({ ...divForm, name: e.target.value })} className="w-full rounded-lg border border-gray-200 px-3 py-2 dark:border-gray-700 dark:bg-gray-950" />
              <button type="submit" className="w-full rounded-lg bg-gray-900 py-2 font-semibold text-white dark:bg-white dark:text-gray-900">
                Add Division
              </button>
            </form>
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
            <h3 className="mb-3 flex items-center gap-1.5 text-sm font-bold text-gray-900 dark:text-white">
              <Plus size={15} /> Create Custom Role &amp; Permissions
            </h3>
            <form onSubmit={createRole} className="space-y-2.5 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <input required placeholder="PAYROLL_AUDITOR" value={roleForm.code} onChange={(e) => setRoleForm({ ...roleForm, code: e.target.value })} className="rounded-lg border border-gray-200 px-3 py-2 dark:border-gray-700 dark:bg-gray-950" />
                <input required type="number" min={1} max={99} placeholder="Rank (1-99)" value={roleForm.rank} onChange={(e) => setRoleForm({ ...roleForm, rank: e.target.value })} className="rounded-lg border border-gray-200 px-3 py-2 dark:border-gray-700 dark:bg-gray-950" />
              </div>
              <input required placeholder="Role Display Name" value={roleForm.name} onChange={(e) => setRoleForm({ ...roleForm, name: e.target.value })} className="w-full rounded-lg border border-gray-200 px-3 py-2 dark:border-gray-700 dark:bg-gray-950" />
              <select value={roleForm.scope} onChange={(e) => setRoleForm({ ...roleForm, scope: e.target.value as typeof roleForm.scope })} className="w-full rounded-lg border border-gray-200 px-3 py-2 dark:border-gray-700 dark:bg-gray-950">
                {["GLOBAL", "DEPARTMENT", "DIVISION", "TEAM", "INDIVIDUAL"].map((sc) => <option key={sc} value={sc}>{sc}</option>)}
              </select>
              <textarea rows={2} placeholder="Comma-separated permission keys (module:resource:action)" value={roleForm.permissionKeys} onChange={(e) => setRoleForm({ ...roleForm, permissionKeys: e.target.value })} className="w-full rounded-lg border border-gray-200 px-3 py-2 font-mono text-[11px] dark:border-gray-700 dark:bg-gray-950" />
              <button type="submit" className="w-full rounded-lg bg-indigo-600 py-2 font-semibold text-white hover:bg-indigo-700">
                Create Custom Role
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Row 3: Roles, Permissions & Login History */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-gray-900 dark:text-white">
            <Shield size={15} className="text-indigo-600" /> Roles ({catalog?.roles.length ?? 0})
          </h3>
          <div className="max-h-72 space-y-2 overflow-y-auto text-xs">
            {catalog?.roles.map((r) => (
              <div key={r.id} className="flex items-center justify-between rounded-lg border border-gray-200 px-3 py-2 dark:border-gray-800">
                <div>
                  <p className="font-bold text-gray-900 dark:text-white">{r.name}</p>
                  <p className="text-gray-500">{r.code} · {r.scope} · R{r.rank}</p>
                </div>
                <span className="rounded bg-gray-100 px-2 py-0.5 font-mono text-[11px] dark:bg-gray-800">
                  {r.permissionIds.length}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-gray-900 dark:text-white">
            <KeyRound size={15} className="text-emerald-600" /> Permissions ({catalog?.permissions.length ?? 0})
          </h3>
          <div className="max-h-72 space-y-1.5 overflow-y-auto text-xs">
            {catalog?.permissions.map((p) => (
              <div key={p.id} className="flex items-center justify-between rounded-lg border border-gray-200 px-3 py-1.5 dark:border-gray-800">
                <span className="font-mono font-semibold text-indigo-600 dark:text-indigo-400">{p.key}</span>
                <span className="text-gray-500">{p.action}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
          <h3 className="mb-3 text-sm font-bold text-gray-900 dark:text-white">
            Login History ({loginHistory.length})
          </h3>
          <div className="max-h-72 space-y-1.5 overflow-y-auto text-xs">
            {loginHistory.slice(0, 15).map((lh) => (
              <div key={lh.id} className="flex items-center justify-between rounded-lg border border-gray-200 px-3 py-2 dark:border-gray-800">
                <span className="truncate font-semibold text-gray-900 dark:text-white">{lh.email}</span>
                <span className={`font-bold ${lh.success ? "text-emerald-600" : "text-rose-600"}`}>
                  {lh.success ? (lh.mfaVerified ? "MFA OK" : "OK") : "FAIL"}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
