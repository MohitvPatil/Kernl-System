"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import Navbar from "@/components/ui/Navbar";
import useAuth from "@/hooks/useAuth";
import type { AuditLogRecord, EmployeeView, SystemRole } from "@/lib/org-types";
import PositionsAndBranchesPanel from "@/components/governance/PositionsAndBranchesPanel";
import DynamicHierarchyAndRolesPanel from "@/components/governance/DynamicHierarchyAndRolesPanel";
import {
  ALL_ROLES,
  ROLE_META,
  ROLE_PERMISSIONS,
  canAccessControlConsole,
  canManageEmployee,
  controlsDepartment,
  getAssignableRoles,
  getControlledDepartments,
  isGlobalController,
} from "@/lib/rbac";
import toast from "react-hot-toast";
import {
  Ban,
  Building2,
  Check,
  CheckCircle2,
  KeyRound,
  Lock,
  Pencil,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";

interface DepartmentSummary {
  code: string;
  name: string;
  description: string;
  cxoTitle: string;
  headUserId: string | null;
  costCenter: string;
  active?: boolean;
  employeeCount: number;
  projectCount: number;
  canManage: boolean;
  cxoControllers: Array<{ id: string; name: string; position: string; email: string }>;
}

const KEY_CAPABILITIES = [
  { key: "org:manage_all", label: "Global Org & CEO/Admin Control" },
  { key: "org:manage_departments", label: "Create / Edit Departments" },
  { key: "org:manage_roles", label: "Assign Roles & Seniority" },
  { key: "employees:view_sensitive", label: "View Salary & Personal PII" },
  { key: "employees:create", label: "Provision / Onboard Staff" },
  { key: "projects:create", label: "Create Projects" },
  { key: "tasks:assign", label: "Assign Tasks to Others" },
  { key: "tasks:delete", label: "Delete Tasks" },
  { key: "audit:view", label: "View Security Audit Logs" },
] as const;

export default function AccessControlPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState<
    "pyramid" | "roles" | "departments" | "positions" | "architecture" | "matrix" | "audit"
  >("pyramid");
  const [employees, setEmployees] = useState<EmployeeView[]>([]);
  const [departments, setDepartments] = useState<DepartmentSummary[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("ALL");
  const [roleFilter, setRoleFilter] = useState("ALL");

  // Edit Access Modal State
  const [editTarget, setEditTarget] = useState<EmployeeView | null>(null);
  const [editForm, setEditForm] = useState<{
    systemRole: SystemRole;
    departmentCode: string;
    managedDepartments: string[];
    position: string;
    salary: string;
    status: "ACTIVE" | "INVITED" | "SUSPENDED";
  } | null>(null);

  // Provision Employee Modal State
  const [provisionOpen, setProvisionOpen] = useState(false);
  const [provisionForm, setProvisionForm] = useState({
    employeeId: "",
    name: "",
    email: "",
    password: "",
    systemRole: "JUNIOR" as SystemRole,
    departmentCode: "IT",
    managedDepartments: [] as string[],
    position: "",
    salary: "₹8,00,000",
  });

  // Add Department Modal State
  const [deptModalOpen, setDeptModalOpen] = useState(false);
  const [deptForm, setDeptForm] = useState({
    code: "",
    name: "",
    description: "",
    cxoTitle: "",
    costCenter: "",
  });

  // Password Reset Modal State
  const [resetTarget, setResetTarget] = useState<EmployeeView | null>(null);
  const [resetPasswordInput, setResetPasswordInput] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [empRes, deptRes, auditRes] = await Promise.all([
        fetch("/api/employees"),
        fetch("/api/departments"),
        fetch("/api/audit"),
      ]);
      if (empRes.ok) setEmployees(await empRes.json());
      if (deptRes.ok) setDepartments(await deptRes.json());
      if (auditRes.ok) setAuditLogs(await auditRes.json());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user && canAccessControlConsole(user)) {
      loadData();
    } else if (user) {
      setLoading(false);
    }
  }, [user, loadData]);

  const assignableRoles = useMemo(() => (user ? getAssignableRoles(user) : []), [user]);
  const controlledDepts = useMemo(() => (user ? getControlledDepartments(user) : []), [user]);

  const filteredEmployees = useMemo(() => {
    return employees.filter((e) => {
      if (deptFilter !== "ALL" && e.departmentCode !== deptFilter) return false;
      if (roleFilter !== "ALL" && e.systemRole !== roleFilter) return false;
      if (
        search &&
        !`${e.name} ${e.email} ${e.employeeId} ${e.position}`
          .toLowerCase()
          .includes(search.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [employees, deptFilter, roleFilter, search]);

  const openEditModal = (emp: EmployeeView) => {
    setEditTarget(emp);
    setEditForm({
      systemRole: emp.systemRole,
      departmentCode: emp.departmentCode,
      managedDepartments: emp.managedDepartments ?? [],
      position: emp.position,
      salary: emp.salary ?? "",
      status: (emp.status === "OFFBOARDED" ? "SUSPENDED" : emp.status) as
        | "ACTIVE"
        | "INVITED"
        | "SUSPENDED",
    });
  };

  const handleSaveEmployeeAccess = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget || !editForm) return;

    try {
      const payload: Record<string, unknown> = {
        systemRole: editForm.systemRole,
        departmentCode: editForm.departmentCode,
        position: editForm.position,
        status: editForm.status,
      };
      if (user && isGlobalController(user)) {
        payload.managedDepartments =
          editForm.systemRole === "CXO"
            ? editForm.managedDepartments
            : editForm.systemRole === "ADMIN" || editForm.systemRole === "CEO"
              ? ["*"]
              : [];
      }
      if (!editTarget.sensitiveRestricted && editForm.salary) {
        payload.salary = editForm.salary;
      }

      const res = await fetch(`/api/employees/${editTarget.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Update failed");

      toast.success(`Updated access for ${editTarget.name}`);
      setEditTarget(null);
      setEditForm(null);
      await loadData();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to update employee");
    }
  };

  const handleProvisionEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/employees", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...provisionForm,
          password: provisionForm.password.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to provision employee");

      toast.success(`Provisioned ${data.name} (${data.employeeId})`);
      setProvisionOpen(false);
      setProvisionForm({
        employeeId: "",
        name: "",
        email: "",
        password: "",
        systemRole: "JUNIOR",
        departmentCode: user?.departmentCode || "ENG",
        managedDepartments: [],
        position: "",
        salary: "₹8,00,000",
      });
      await loadData();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to provision employee");
    }
  };

  const handleOffboard = async (emp: EmployeeView) => {
    if (!window.confirm(`Offboard ${emp.name} (${emp.employeeId})?`)) return;
    try {
      const res = await fetch(`/api/employees/${emp.id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to offboard employee");
      toast.success(`${emp.name} offboarded`);
      await loadData();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to offboard");
    }
  };

  const handleToggleSuspend = async (emp: EmployeeView) => {
    const nextStatus = emp.status === "SUSPENDED" ? "ACTIVE" : "SUSPENDED";
    const actionLabel = nextStatus === "SUSPENDED" ? "Suspend" : "Reactivate";
    if (!window.confirm(`${actionLabel} web portal access for ${emp.name} (${emp.employeeId})?`)) {
      return;
    }
    try {
      const res = await fetch(`/api/employees/${emp.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || `Failed to ${actionLabel.toLowerCase()} employee`);
      toast.success(
        nextStatus === "SUSPENDED"
          ? `${emp.name} suspended — active sessions revoked`
          : `${emp.name} reactivated`
      );
      await loadData();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Status update failed");
    }
  };

  const handleAdminResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;
    try {
      const res = await fetch("/api/v1/auth/password-reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetUserId: resetTarget.id,
          newPassword: resetPasswordInput,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || data.message || "Failed to reset password");
      toast.success(`Password updated & sessions revoked for ${resetTarget.name}`);
      setResetTarget(null);
      setResetPasswordInput("");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Password reset failed");
    }
  };

  const handleCreateDepartment = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/departments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(deptForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to create department");
      toast.success(`Department ${data.name} created`);
      setDeptModalOpen(false);
      setDeptForm({ code: "", name: "", description: "", cxoTitle: "", costCenter: "" });
      await loadData();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to create department");
    }
  };

  const toggleManagedDept = (code: string) => {
    if (!editForm) return;
    const exists = editForm.managedDepartments.includes(code);
    setEditForm({
      ...editForm,
      managedDepartments: exists
        ? editForm.managedDepartments.filter((c) => c !== code)
        : [...editForm.managedDepartments, code],
    });
  };

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-gray-50 transition-colors dark:bg-gray-950">
        <Navbar />

        {user && !canAccessControlConsole(user) ? (
          <main className="mx-auto max-w-3xl px-4 py-16 text-center">
            <div className="rounded-2xl border border-red-200 bg-white p-10 shadow-sm dark:border-red-900/40 dark:bg-gray-900">
              <ShieldAlert size={40} className="mx-auto mb-4 text-red-500" />
              <h1 className="text-xl font-bold text-gray-900 dark:text-white">
                Access Control Console Restricted
              </h1>
              <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                Your current role ({ROLE_META[user.systemRole]?.label} · {user.departmentCode}) does
                not have governance permissions. Contact your Department CXO, Senior HR, CEO, or
                System Admin.
              </p>
            </div>
          </main>
        ) : (
          <main className="mx-auto max-w-7xl px-4 py-8 md:px-8">
            {/* Header + Authority Banner */}
            <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
                  Access Control & Org Governance
                </h1>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  Corporate IT role hierarchy, CXO department ownership, and `/data` persistence
                  (Oracle Free Tier ready).
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {user && ["ADMIN", "CEO", "CXO"].includes(user.systemRole) && (
                  <button
                    onClick={async () => {
                      const res = await fetch("/api/v1/jobs/run", { method: "POST" });
                      const out = await res.json();
                      if (!res.ok) return toast.error(out.error || "Sweep failed");
                      toast.success(
                        `Sweep done: ${out.approvalRemindersSent} reminders, ${out.approvalsEscalated} escalated, ${out.contractsFlaggedExpiring} contracts, ${out.temporaryRolesExpired} expired roles`
                      );
                      await loadData();
                    }}
                    className="flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50/50 px-3.5 py-2.5 text-sm font-semibold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-900/50 dark:bg-indigo-950/40 dark:text-indigo-300"
                  >
                    Run Automation Sweep
                  </button>
                )}
                {user && (user.systemRole === "ADMIN" || user.systemRole === "CEO") && (
                  <button
                    onClick={() => setDeptModalOpen(true)}
                    className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-800 hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-900 dark:text-white dark:hover:bg-gray-800"
                  >
                    <Building2 size={15} />
                    New Department
                  </button>
                )}
                {user && assignableRoles.length > 0 && (
                  <button
                    onClick={() => {
                      setProvisionForm((prev) => ({
                        ...prev,
                        departmentCode: isGlobalController(user) ? "IT" : user.departmentCode,
                      }));
                      setProvisionOpen(true);
                    }}
                    className="flex items-center gap-2 rounded-xl bg-gray-900 px-4 py-2.5 text-sm font-bold text-white hover:bg-gray-800 dark:bg-white dark:text-gray-900 dark:hover:bg-gray-200"
                  >
                    <UserPlus size={15} />
                    Provision Employee
                  </button>
                )}
              </div>
            </div>

            {user && (
              <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gray-200 bg-white px-5 py-4 dark:border-gray-800 dark:bg-gray-900">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gray-900 text-white dark:bg-white dark:text-gray-900">
                    <ShieldCheck size={18} />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-gray-900 dark:text-white">
                      Active Authority: {ROLE_META[user.systemRole]?.label} ({user.name})
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {isGlobalController(user)
                        ? "Full enterprise control across all departments, CXOs, salaries, and system settings."
                        : user.systemRole === "CXO"
                          ? `Department Executive control over: ${controlledDepts.join(", ")}`
                          : user.departmentCode === "HR"
                            ? "HR Senior governance: employee onboarding & sensitive HR directory access."
                            : `Department scope: ${user.departmentCode} (${user.position})`}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400">
                    Storage: /data/*.json (Oracle Ready)
                  </span>
                </div>
              </div>
            )}

            {/* Tabs */}
            <div className="mb-6 flex flex-wrap gap-2 border-b border-gray-200 pb-3 dark:border-gray-800">
              {[
                { id: "pyramid", label: "Role Pyramid (B2B & B2C)" },
                { id: "roles", label: "Employees & Role Control" },
                { id: "departments", label: "Departments & CXO Scope" },
                { id: "positions", label: "Positions & Branches" },
                { id: "architecture", label: "Org Tree, Roles & Permissions" },
                { id: "matrix", label: "Role Permissions Matrix" },
                { id: "audit", label: "Security Audit Log" },
              ].map((t) => (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id as typeof tab)}
                  className={`rounded-lg px-4 py-2 text-xs font-bold transition-colors ${
                    tab === t.id
                      ? "bg-gray-900 text-white dark:bg-white dark:text-gray-900"
                      : "text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-900"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {loading ? (
              <div className="rounded-2xl border border-gray-200 bg-white p-12 text-center text-sm text-gray-500 dark:border-gray-800 dark:bg-gray-900">
                Loading governance records from /data...
              </div>
            ) : tab === "pyramid" ? (
              <div className="space-y-6">
                {/* Apex Layer */}
                <div className="mx-auto max-w-2xl rounded-2xl border-2 border-amber-300 bg-gradient-to-br from-amber-50 to-white p-5 text-center shadow-sm dark:border-amber-700/60 dark:from-amber-950/30 dark:to-gray-900">
                  <span className="rounded-full bg-amber-600 px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                    Tier 1 · Apex (Rank 100 · Full Org Access)
                  </span>
                  <h2 className="mt-2 text-lg font-bold text-gray-900 dark:text-white">
                    CEO & System Administrator
                  </h2>
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    Unrestricted authority across IT, HR, Law, Finance, and Admin departments (B2B & B2C).
                  </p>
                  <div className="mt-3 flex flex-wrap justify-center gap-2">
                    {employees
                      .filter((e) => e.systemRole === "CEO" || e.systemRole === "ADMIN")
                      .map((e) => (
                        <span
                          key={e.id}
                          className="rounded-xl border border-amber-200 bg-white px-3 py-1.5 text-xs font-semibold text-gray-900 shadow-sm dark:border-amber-800 dark:bg-gray-950 dark:text-white"
                        >
                          {e.name} · <span className="text-amber-600">{e.systemRole}</span>
                        </span>
                      ))}
                  </div>
                </div>

                {/* CXO Layer across 5 Departments */}
                <div className="mx-auto max-w-5xl rounded-2xl border border-indigo-200 bg-white p-5 shadow-sm dark:border-indigo-900/60 dark:bg-gray-900">
                  <div className="mb-4 text-center">
                    <span className="rounded-full bg-indigo-600 px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                      Tier 2 · CXO Layer (Rank 80 · Department Control)
                    </span>
                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                      One CXO per department with full control over their department&apos;s staff, projects, and PII.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
                    {departments.map((dept) => {
                      const cxo = dept.cxoControllers[0];
                      return (
                        <div
                          key={dept.code}
                          className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-3 text-center dark:border-indigo-900/40 dark:bg-indigo-950/20"
                        >
                          <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                            {dept.code}
                          </p>
                          <p className="mt-1 text-xs font-bold text-gray-900 dark:text-white">
                            {cxo ? cxo.name : "Unassigned"}
                          </p>
                          <p className="mt-0.5 line-clamp-2 text-[10px] text-gray-500 dark:text-gray-400">
                            {cxo ? cxo.position : dept.cxoTitle}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Department Hierarchy Pyramid Tiers */}
                <div className="space-y-3">
                  {(["DIRECTOR", "AUDITOR", "SENIOR_MANAGER", "MANAGER", "TEAM_LEAD", "SENIOR", "MID", "JUNIOR", "INTERN"] as SystemRole[]).map(
                    (tier, idx) => {
                      const tierEmployees = employees.filter((e) => e.systemRole === tier);
                      const widthClass = [
                        "max-w-5xl",
                        "max-w-5xl",
                        "max-w-6xl",
                        "max-w-6xl",
                        "max-w-6xl",
                        "max-w-7xl",
                        "max-w-7xl",
                        "max-w-7xl",
                        "max-w-7xl",
                      ][idx];
                      return (
                        <div
                          key={tier}
                          className={`mx-auto ${widthClass} rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900`}
                        >
                          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                                  ROLE_META[tier].badgeClass
                                }`}
                              >
                                Tier {idx + 3} · {ROLE_META[tier].label}
                              </span>
                              <span className="text-xs text-gray-500 dark:text-gray-400">
                                {ROLE_META[tier].description}
                              </span>
                            </div>
                            <span className="text-xs font-bold text-gray-600 dark:text-gray-300">
                              {tierEmployees.length} staff
                            </span>
                          </div>
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
                            {departments.map((dept) => {
                              const deptTierEmps = tierEmployees.filter(
                                (e) => e.departmentCode === dept.code
                              );
                              return (
                                <div
                                  key={dept.code}
                                  className="rounded-xl border border-gray-100 bg-gray-50/70 p-2.5 dark:border-gray-800 dark:bg-gray-950/60"
                                >
                                  <p className="text-[10px] font-bold text-gray-400">
                                    {dept.code} ({deptTierEmps.length})
                                  </p>
                                  <div className="mt-1 space-y-1">
                                    {deptTierEmps.length === 0 ? (
                                      <p className="text-[11px] italic text-gray-400">—</p>
                                    ) : (
                                      deptTierEmps.map((emp) => (
                                        <p
                                          key={emp.id}
                                          className="truncate text-xs font-medium text-gray-800 dark:text-gray-200"
                                          title={`${emp.name} — ${emp.position}`}
                                        >
                                          {emp.name}
                                        </p>
                                      ))
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    }
                  )}
                </div>
              </div>
            ) : tab === "roles" ? (
              <div className="space-y-4">
                {/* Filters */}
                <div className="flex flex-col gap-3 sm:flex-row">
                  <div className="relative flex-1">
                    <Search
                      size={15}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                    />
                    <input
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search by name, EMP ID, email, or title..."
                      className="w-full rounded-xl border border-gray-200 bg-white py-2.5 pl-9 pr-4 text-sm outline-none focus:border-gray-900 dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                    />
                  </div>
                  <select
                    value={deptFilter}
                    onChange={(e) => setDeptFilter(e.target.value)}
                    className="rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                  >
                    <option value="ALL">All Departments</option>
                    {departments.map((d) => (
                      <option key={d.code} value={d.code}>
                        {d.name} ({d.code})
                      </option>
                    ))}
                  </select>
                  <select
                    value={roleFilter}
                    onChange={(e) => setRoleFilter(e.target.value)}
                    className="rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                  >
                    <option value="ALL">All Roles</option>
                    {ALL_ROLES.map((r) => (
                      <option key={r} value={r}>
                        {ROLE_META[r].label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Table */}
                <div className="overflow-x-auto rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-gray-100 bg-gray-50/70 text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:border-gray-800 dark:bg-gray-950/60 dark:text-gray-400">
                      <tr>
                        <th className="px-4 py-3">Employee</th>
                        <th className="px-4 py-3">Department</th>
                        <th className="px-4 py-3">Role Level</th>
                        <th className="px-4 py-3">Controlled Depts</th>
                        <th className="px-4 py-3">Compensation</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                      {filteredEmployees.map((emp) => {
                        const canEditThis = user && canManageEmployee(user, emp);

                        return (
                          <tr
                            key={emp.id}
                            className="hover:bg-gray-50/60 dark:hover:bg-gray-800/30"
                          >
                            <td className="px-4 py-3">
                              <div className="font-semibold text-gray-900 dark:text-white">
                                {emp.name}{" "}
                                <span className="ml-1 text-xs font-bold text-blue-600 dark:text-blue-400">
                                  {emp.employeeId}
                                </span>
                              </div>
                              <div className="text-xs text-gray-500">
                                {emp.position} · {emp.email}
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <span className="rounded-md bg-gray-100 px-2 py-1 text-xs font-semibold text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                                {emp.departmentCode}
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              <span
                                className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-bold ${
                                  ROLE_META[emp.systemRole]?.badgeClass ?? ""
                                }`}
                              >
                                {ROLE_META[emp.systemRole]?.label ?? emp.systemRole}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-xs text-gray-600 dark:text-gray-300">
                              {emp.managedDepartments?.length ? (
                                emp.managedDepartments.includes("*") ? (
                                  <span className="font-semibold text-amber-600 dark:text-amber-400">
                                    ALL (*)
                                  </span>
                                ) : (
                                  emp.managedDepartments.join(", ")
                                )
                              ) : (
                                "—"
                              )}
                            </td>
                            <td className="px-4 py-3 text-xs">
                              {emp.sensitiveRestricted ? (
                                <span className="inline-flex items-center gap-1 text-gray-400">
                                  <Lock size={12} /> Restricted
                                </span>
                              ) : (
                                <span className="font-medium text-gray-800 dark:text-gray-200">
                                  {emp.salary}
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3">
                              <span
                                className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                                  emp.status === "ACTIVE"
                                    ? "bg-green-50 text-green-700 dark:bg-green-950/50 dark:text-green-400"
                                    : emp.status === "INVITED"
                                      ? "bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-400"
                                      : "bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-400"
                                }`}
                              >
                                {emp.status}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right">
                              {canEditThis ? (
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    onClick={() => openEditModal(emp)}
                                    className="rounded-lg border border-gray-200 p-1.5 text-gray-600 hover:bg-gray-100 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                                    title="Edit Access & Role"
                                  >
                                    <Pencil size={13} />
                                  </button>
                                  {user && canManageEmployee(user, emp) && (
                                    <>
                                      {isGlobalController(user) && (
                                        <button
                                          onClick={() => {
                                            setResetTarget(emp);
                                            setResetPasswordInput("");
                                          }}
                                          className="rounded-lg border border-indigo-100 p-1.5 text-indigo-600 hover:bg-indigo-50 dark:border-indigo-900/40 dark:text-indigo-400 dark:hover:bg-indigo-950/40"
                                          title="Reset Password"
                                        >
                                          <KeyRound size={13} />
                                        </button>
                                      )}
                                      <button
                                        onClick={() => handleToggleSuspend(emp)}
                                        className={`rounded-lg border p-1.5 ${
                                          emp.status === "SUSPENDED"
                                            ? "border-emerald-200 text-emerald-600 hover:bg-emerald-50 dark:border-emerald-900/40 dark:text-emerald-400"
                                            : "border-amber-200 text-amber-600 hover:bg-amber-50 dark:border-amber-900/40 dark:text-amber-400"
                                        }`}
                                        title={emp.status === "SUSPENDED" ? "Reactivate Employee" : "Suspend Employee"}
                                      >
                                        {emp.status === "SUSPENDED" ? (
                                          <CheckCircle2 size={13} />
                                        ) : (
                                          <Ban size={13} />
                                        )}
                                      </button>
                                      <button
                                        onClick={() => handleOffboard(emp)}
                                        className="rounded-lg border border-red-100 p-1.5 text-red-500 hover:bg-red-50 dark:border-red-900/40 dark:hover:bg-red-950/40"
                                        title="Offboard Employee"
                                      >
                                        <Trash2 size={13} />
                                      </button>
                                    </>
                                  )}
                                </div>
                              ) : (
                                <span className="text-xs text-gray-400">Read-only</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : tab === "departments" ? (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {departments.map((dept) => {
                  const youControl = user && controlsDepartment(user, dept.code);
                  return (
                    <div
                      key={dept.code}
                      className={`rounded-2xl border p-5 transition-colors ${
                        youControl
                          ? "border-indigo-200 bg-white dark:border-indigo-900/60 dark:bg-gray-900"
                          : "border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="rounded-md bg-gray-100 px-2 py-0.5 text-[10px] font-bold text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                            {dept.code} · {dept.costCenter}
                          </span>
                          {dept.active === false && (
                            <span className="ml-1.5 rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
                              INACTIVE
                            </span>
                          )}
                          <h3 className="mt-2 text-base font-bold text-gray-900 dark:text-white">
                            {dept.name}
                          </h3>
                        </div>
                        {youControl && (
                          <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[10px] font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                            In Your Scope
                          </span>
                        )}
                      </div>
                      <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                        {dept.description}
                      </p>

                      <div className="mt-4 space-y-2 border-t border-gray-100 pt-3 text-xs dark:border-gray-800">
                        <div className="flex justify-between">
                          <span className="text-gray-400">CXO Authority</span>
                          <span className="font-semibold text-gray-800 dark:text-gray-200">
                            {dept.cxoControllers.length > 0
                              ? dept.cxoControllers.map((c) => c.name).join(", ")
                              : dept.cxoTitle}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-400">Active Staff</span>
                          <span className="font-semibold text-gray-800 dark:text-gray-200">
                            <Users size={12} className="mr-1 inline" />
                            {dept.employeeCount}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-400">Projects</span>
                          <span className="font-semibold text-gray-800 dark:text-gray-200">
                            {dept.projectCount}
                          </span>
                        </div>
                        {user && user.systemRole === "ADMIN" && (
                          <div className="pt-2 text-right">
                            <button
                              type="button"
                              onClick={async () => {
                                const nextActive = dept.active === false;
                                const res = await fetch(`/api/departments/${dept.code}`, {
                                  method: "PATCH",
                                  headers: { "Content-Type": "application/json" },
                                  body: JSON.stringify({ active: nextActive }),
                                });
                                const out = await res.json();
                                if (!res.ok) return toast.error(out.message || "Update failed");
                                toast.success(
                                  nextActive
                                    ? `${dept.code} reactivated`
                                    : `${dept.code} deactivated`
                                );
                                await loadData();
                              }}
                              className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold ${
                                dept.active === false
                                  ? "border-emerald-200 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-900 dark:text-emerald-300"
                                  : "border-rose-200 text-rose-600 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-400"
                              }`}
                            >
                              {dept.active === false ? "Reactivate Department" : "Deactivate Department"}
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : tab === "matrix" ? (
              <div className="overflow-x-auto rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-gray-100 bg-gray-50 dark:border-gray-800 dark:bg-gray-950">
                    <tr>
                      <th className="px-4 py-3 font-bold text-gray-600 dark:text-gray-300">
                        Capability
                      </th>
                      {ALL_ROLES.map((r) => (
                        <th
                          key={r}
                          className="px-3 py-3 text-center font-bold text-gray-600 dark:text-gray-300"
                        >
                          {r}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {KEY_CAPABILITIES.map((cap) => (
                      <tr key={cap.key}>
                        <td className="px-4 py-3 font-medium text-gray-800 dark:text-gray-200">
                          {cap.label}
                        </td>
                        {ALL_ROLES.map((role) => {
                          const has = ROLE_PERMISSIONS[role].includes(cap.key);
                          return (
                            <td key={role} className="px-3 py-3 text-center">
                              {has ? (
                                <Check size={15} className="mx-auto text-emerald-600" />
                              ) : (
                                <span className="text-gray-300 dark:text-gray-700">—</span>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div className="border-t border-gray-100 px-4 py-3 text-xs text-gray-500 dark:border-gray-800 dark:text-gray-400">
                  Department overrides: Senior+ HR members receive `employees:view_sensitive`,
                  `employees:create`, and `hr:manage`. Senior+ Finance members receive `finance:view`
                  and compensation visibility. Senior+ Law (`LAW`) members receive `audit:view`.
                </div>
              </div>
            ) : tab === "positions" ? (
              <PositionsAndBranchesPanel />
            ) : tab === "architecture" ? (
              <DynamicHierarchyAndRolesPanel />
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-gray-100 bg-gray-50 uppercase tracking-wider text-gray-500 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-400">
                    <tr>
                      <th className="px-4 py-3">Time</th>
                      <th className="px-4 py-3">Actor</th>
                      <th className="px-4 py-3">Action</th>
                      <th className="px-4 py-3">Dept</th>
                      <th className="px-4 py-3">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {auditLogs.map((log) => (
                      <tr key={log.id}>
                        <td className="whitespace-nowrap px-4 py-3 text-gray-500">
                          {new Date(log.createdAt).toLocaleString()}
                        </td>
                        <td className="px-4 py-3 font-semibold text-gray-900 dark:text-white">
                          {log.actorName || "System"}{" "}
                          <span className="text-gray-400">({log.actorRole || "SYS"})</span>
                        </td>
                        <td className="px-4 py-3">
                          <span className="rounded bg-gray-100 px-2 py-0.5 font-mono text-[11px] text-gray-800 dark:bg-gray-800 dark:text-gray-200">
                            {log.action}
                          </span>
                        </td>
                        <td className="px-4 py-3">{log.departmentCode || "—"}</td>
                        <td className="px-4 py-3 font-mono text-[11px] text-gray-500">
                          {log.metadata ? JSON.stringify(log.metadata) : log.entityId}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </main>
        )}

        {/* Admin Password Reset Modal */}
        {resetTarget && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
            <div className="w-full max-w-sm rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-gray-800 dark:bg-gray-950">
              <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4 dark:border-gray-800">
                <h2 className="flex items-center gap-2 text-sm font-bold text-gray-900 dark:text-white">
                  <KeyRound size={15} className="text-indigo-600" />
                  Reset Password — {resetTarget.name}
                </h2>
                <button
                  onClick={() => setResetTarget(null)}
                  className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-900"
                >
                  <X size={16} />
                </button>
              </div>
              <form onSubmit={handleAdminResetPassword} className="space-y-3 px-6 py-5">
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Sets a new password for <span className="font-semibold">{resetTarget.email}</span> and revokes active sessions.
                </p>
                <input
                  type="text"
                  required
                  minLength={8}
                  placeholder="Minimum 8 characters..."
                  value={resetPasswordInput}
                  onChange={(e) => setResetPasswordInput(e.target.value)}
                  className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                />
                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setResetTarget(null)}
                    className="rounded-xl px-4 py-2 text-xs text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-900"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700"
                  >
                    Confirm Reset
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Edit Employee Access Modal */}
        {editTarget && editForm && user && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
            <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-gray-800 dark:bg-gray-950">
              <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4 dark:border-gray-800">
                <div>
                  <h2 className="text-sm font-bold text-gray-900 dark:text-white">
                    Edit Access: {editTarget.name}
                  </h2>
                  <p className="text-xs text-gray-400">{editTarget.employeeId}</p>
                </div>
                <button
                  onClick={() => setEditTarget(null)}
                  className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-900"
                >
                  <X size={16} />
                </button>
              </div>

              <form onSubmit={handleSaveEmployeeAccess} className="space-y-4 px-6 py-5">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-gray-600 dark:text-gray-400">
                    System Role / Tier
                  </label>
                  <select
                    value={editForm.systemRole}
                    onChange={(e) =>
                      setEditForm({ ...editForm, systemRole: e.target.value as SystemRole })
                    }
                    className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                  >
                    {assignableRoles.map((r) => (
                      <option key={r} value={r}>
                        {ROLE_META[r].label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-gray-600 dark:text-gray-400">
                    Primary Department
                  </label>
                  <select
                    value={editForm.departmentCode}
                    onChange={(e) =>
                      setEditForm({ ...editForm, departmentCode: e.target.value })
                    }
                    className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                  >
                    {departments
                      .filter(
                        (d) =>
                          isGlobalController(user) ||
                          controlsDepartment(user, d.code) ||
                          user.departmentCode === "HR"
                      )
                      .map((d) => (
                        <option key={d.code} value={d.code}>
                          {d.name} ({d.code})
                        </option>
                      ))}
                  </select>
                </div>

                {isGlobalController(user) && editForm.systemRole === "CXO" && (
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-gray-600 dark:text-gray-400">
                      CXO Controlled Departments
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {departments.map((d) => {
                        const active = editForm.managedDepartments.includes(d.code);
                        return (
                          <button
                            type="button"
                            key={d.code}
                            onClick={() => toggleManagedDept(d.code)}
                            className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                              active
                                ? "bg-indigo-600 text-white"
                                : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300"
                            }`}
                          >
                            {d.code}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div>
                  <label className="mb-1 block text-xs font-semibold text-gray-600 dark:text-gray-400">
                    Position Title
                  </label>
                  <input
                    value={editForm.position}
                    onChange={(e) => setEditForm({ ...editForm, position: e.target.value })}
                    className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-gray-600 dark:text-gray-400">
                      Account Status
                    </label>
                    <select
                      value={editForm.status}
                      onChange={(e) =>
                        setEditForm({
                          ...editForm,
                          status: e.target.value as "ACTIVE" | "INVITED" | "SUSPENDED",
                        })
                      }
                      className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                    >
                      <option value="ACTIVE">ACTIVE</option>
                      <option value="INVITED">INVITED</option>
                      <option value="SUSPENDED">SUSPENDED</option>
                    </select>
                  </div>
                  {!editTarget.sensitiveRestricted && (
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-gray-600 dark:text-gray-400">
                        Annual CTC
                      </label>
                      <input
                        value={editForm.salary}
                        onChange={(e) => setEditForm({ ...editForm, salary: e.target.value })}
                        className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                      />
                    </div>
                  )}
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setEditTarget(null)}
                    className="rounded-xl px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-900"
                  >
                    Cancel
                  </button>
                  <button className="rounded-xl bg-gray-900 px-5 py-2 text-sm font-bold text-white hover:bg-gray-800 dark:bg-white dark:text-gray-900">
                    Save Access
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Provision Employee Modal */}
        {provisionOpen && user && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
            <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-gray-800 dark:bg-gray-950">
              <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4 dark:border-gray-800">
                <h2 className="text-sm font-bold text-gray-900 dark:text-white">
                  Provision New Corporate Employee
                </h2>
                <button
                  onClick={() => setProvisionOpen(false)}
                  className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-900"
                >
                  <X size={16} />
                </button>
              </div>
              <form onSubmit={handleProvisionEmployee} className="space-y-3 px-6 py-5">
                <div className="grid grid-cols-2 gap-3">
                  <input
                    placeholder="EMP-025"
                    value={provisionForm.employeeId}
                    onChange={(e) =>
                      setProvisionForm({
                        ...provisionForm,
                        employeeId: e.target.value.toUpperCase(),
                      })
                    }
                    className="rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                    required
                  />
                  <input
                    placeholder="Full Name"
                    value={provisionForm.name}
                    onChange={(e) => setProvisionForm({ ...provisionForm, name: e.target.value })}
                    className="rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                    required
                  />
                </div>
                <input
                  type="email"
                  placeholder="firstname@kernl.it"
                  value={provisionForm.email}
                  onChange={(e) => setProvisionForm({ ...provisionForm, email: e.target.value })}
                  className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                  required
                />
                <div className="grid grid-cols-2 gap-3">
                  <select
                    value={provisionForm.departmentCode}
                    onChange={(e) =>
                      setProvisionForm({ ...provisionForm, departmentCode: e.target.value })
                    }
                    className="rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                  >
                    {departments
                      .filter(
                        (d) =>
                          isGlobalController(user) ||
                          controlsDepartment(user, d.code) ||
                          user.departmentCode === "HR"
                      )
                      .map((d) => (
                        <option key={d.code} value={d.code}>
                          {d.code} — {d.name}
                        </option>
                      ))}
                  </select>
                  <select
                    value={provisionForm.systemRole}
                    onChange={(e) =>
                      setProvisionForm({
                        ...provisionForm,
                        systemRole: e.target.value as SystemRole,
                      })
                    }
                    className="rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                  >
                    {assignableRoles.map((r) => (
                      <option key={r} value={r}>
                        {ROLE_META[r].label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    placeholder="Position (e.g. Junior HR)"
                    value={provisionForm.position}
                    onChange={(e) =>
                      setProvisionForm({ ...provisionForm, position: e.target.value })
                    }
                    className="rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                    required
                  />
                  <input
                    placeholder="Annual CTC (e.g. ₹8,00,000)"
                    value={provisionForm.salary}
                    onChange={(e) => setProvisionForm({ ...provisionForm, salary: e.target.value })}
                    className="rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                  />
                </div>
                <input
                  type="password"
                  placeholder="Initial password (min 8 chars, or leave blank for /register activation)"
                  value={provisionForm.password}
                  onChange={(e) => setProvisionForm({ ...provisionForm, password: e.target.value })}
                  className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                />
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setProvisionOpen(false)}
                    className="rounded-xl px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 dark:text-gray-400"
                  >
                    Cancel
                  </button>
                  <button className="rounded-xl bg-gray-900 px-5 py-2 text-sm font-bold text-white hover:bg-gray-800 dark:bg-white dark:text-gray-900">
                    Provision
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Create Department Modal */}
        {deptModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
            <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-gray-800 dark:bg-gray-950">
              <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4 dark:border-gray-800">
                <h2 className="text-sm font-bold text-gray-900 dark:text-white">
                  Create Corporate Department
                </h2>
                <button
                  onClick={() => setDeptModalOpen(false)}
                  className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-900"
                >
                  <X size={16} />
                </button>
              </div>
              <form onSubmit={handleCreateDepartment} className="space-y-3 px-6 py-5">
                <div className="grid grid-cols-2 gap-3">
                  <input
                    placeholder="Code (e.g. DATA_AI)"
                    value={deptForm.code}
                    onChange={(e) =>
                      setDeptForm({ ...deptForm, code: e.target.value.toUpperCase() })
                    }
                    className="rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                    required
                  />
                  <input
                    placeholder="Cost Center (CC-800)"
                    value={deptForm.costCenter}
                    onChange={(e) =>
                      setDeptForm({ ...deptForm, costCenter: e.target.value.toUpperCase() })
                    }
                    className="rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                    required
                  />
                </div>
                <input
                  placeholder="Department Name (e.g. Data & AI Engineering)"
                  value={deptForm.name}
                  onChange={(e) => setDeptForm({ ...deptForm, name: e.target.value })}
                  className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                  required
                />
                <input
                  placeholder="CXO Title (e.g. Chief AI Officer)"
                  value={deptForm.cxoTitle}
                  onChange={(e) => setDeptForm({ ...deptForm, cxoTitle: e.target.value })}
                  className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                />
                <textarea
                  rows={2}
                  placeholder="Department responsibilities..."
                  value={deptForm.description}
                  onChange={(e) => setDeptForm({ ...deptForm, description: e.target.value })}
                  className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                />
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setDeptModalOpen(false)}
                    className="rounded-xl px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 dark:text-gray-400"
                  >
                    Cancel
                  </button>
                  <button className="rounded-xl bg-gray-900 px-5 py-2 text-sm font-bold text-white hover:bg-gray-800 dark:bg-white dark:text-gray-900">
                    <Plus size={14} className="mr-1 inline" />
                    Create
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </ProtectedRoute>
  );
}
