"use client";

import { useCallback, useEffect, useState } from "react";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import Navbar from "@/components/ui/Navbar";
import useAuth from "@/hooks/useAuth";
import type { EmployeeView, SystemRole } from "@/lib/org-types";
import {
  ROLE_META,
  canManageEmployee,
  getAssignableRoles,
  hasPermission,
} from "@/lib/rbac";
import toast from "react-hot-toast";
import {
  Mail,
  Phone,
  MapPin,
  Calendar,
  IndianRupee,
  ShieldCheck,
  Search,
  User,
  X,
  ChevronRight,
  Pencil,
  Trash2,
  Lock,
  FileText,
  ExternalLink,
} from "lucide-react";

interface DepartmentOption {
  code: string;
  name: string;
}

function EmployeeProfileOverlay({
  employee,
  onClose,
}: {
  employee: EmployeeView;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      <div className="relative w-full max-w-4xl overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-2xl transition-all dark:border-gray-800 dark:bg-gray-950">
        <div className="relative h-28 bg-gray-900 dark:bg-gray-800">
          <button
            onClick={onClose}
            className="absolute right-4 top-4 z-10 rounded-full bg-black/20 p-2 text-white backdrop-blur-md transition-colors hover:bg-black/40"
          >
            <X size={20} />
          </button>
        </div>

        <div className="relative px-8 pb-4">
          <div className="absolute -top-12 left-8">
            <div className="flex h-24 w-24 items-center justify-center rounded-2xl border-4 border-white bg-gray-900 text-3xl font-bold text-white shadow-lg dark:border-gray-950 dark:bg-white dark:text-gray-900">
              {employee.name.charAt(0)}
            </div>
          </div>

          <div className="ml-28 pt-4">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                {employee.name}
              </h2>
              <span className="rounded-full bg-blue-50 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-blue-600 dark:bg-blue-900/30 dark:text-blue-400">
                {employee.department}
              </span>
              <span
                className={`rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wider ${
                  ROLE_META[employee.systemRole]?.badgeClass ?? ""
                }`}
              >
                {ROLE_META[employee.systemRole]?.label ?? employee.systemRole}
              </span>
            </div>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              {employee.position} <span className="mx-2 text-gray-300">•</span>
              <span className="font-bold text-blue-600 dark:text-blue-400">
                {employee.employeeId}
              </span>
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-0 border-t border-gray-100 dark:border-gray-800 md:grid-cols-3">
          <div className="space-y-6 border-r border-gray-100 p-8 dark:border-gray-800">
            <h3 className="text-xs font-bold uppercase tracking-widest text-gray-400">
              Contact Details
            </h3>
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <div className="mt-0.5 rounded-lg bg-gray-100 p-2 dark:bg-gray-800">
                  <Mail size={16} className="text-gray-600 dark:text-gray-400" />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-medium text-gray-400">Email Address</p>
                  <p className="truncate text-sm font-semibold text-gray-900 dark:text-white">
                    {employee.email}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="mt-0.5 rounded-lg bg-gray-100 p-2 dark:bg-gray-800">
                  <Phone size={16} className="text-gray-600 dark:text-gray-400" />
                </div>
                <div>
                  <p className="text-[10px] font-medium text-gray-400">Phone Number</p>
                  {employee.sensitiveRestricted ? (
                    <p className="flex items-center gap-1 text-xs text-gray-400">
                      <Lock size={12} /> Restricted (HR / Dept CXO / Admin)
                    </p>
                  ) : (
                    <p className="text-sm font-semibold text-gray-900 dark:text-white">
                      {employee.phone}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="mt-0.5 rounded-lg bg-gray-100 p-2 dark:bg-gray-800">
                  <MapPin size={16} className="text-gray-600 dark:text-gray-400" />
                </div>
                <div>
                  <p className="text-[10px] font-medium text-gray-400">Location</p>
                  {employee.sensitiveRestricted ? (
                    <p className="flex items-center gap-1 text-xs text-gray-400">
                      <Lock size={12} /> Restricted
                    </p>
                  ) : (
                    <p className="text-sm font-semibold text-gray-900 dark:text-white">
                      {employee.address}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-6 border-r border-gray-100 p-8 dark:border-gray-800">
            <h3 className="text-xs font-bold uppercase tracking-widest text-gray-400">
              Governance & Role
            </h3>
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <div className="mt-0.5 rounded-lg bg-gray-100 p-2 dark:bg-gray-800">
                  <ShieldCheck size={16} className="text-gray-600 dark:text-gray-400" />
                </div>
                <div>
                  <p className="text-[10px] font-medium text-gray-400">Access Level</p>
                  <p className="text-sm font-semibold text-gray-900 dark:text-white">
                    {ROLE_META[employee.systemRole]?.label ?? employee.systemRole}
                  </p>
                  {employee.managedDepartments?.length > 0 && (
                    <p className="text-xs text-indigo-600 dark:text-indigo-400">
                      Controls: {employee.managedDepartments.join(", ")}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="mt-0.5 rounded-lg bg-gray-100 p-2 dark:bg-gray-800">
                  <Calendar size={16} className="text-gray-600 dark:text-gray-400" />
                </div>
                <div>
                  <p className="text-[10px] font-medium text-gray-400">Joined Company</p>
                  <p className="text-sm font-semibold text-gray-900 dark:text-white">
                    {new Date(employee.joinedDate).toLocaleDateString("en-GB", {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    })}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="mt-0.5 rounded-lg bg-gray-100 p-2 dark:bg-gray-800">
                  <IndianRupee size={16} className="text-gray-600 dark:text-gray-400" />
                </div>
                <div>
                  <p className="text-[10px] font-medium text-gray-400">Annual CTC</p>
                  {employee.sensitiveRestricted ? (
                    <p className="flex items-center gap-1 text-xs text-gray-400">
                      <Lock size={12} /> Restricted (HR / Finance / CXO / Admin)
                    </p>
                  ) : (
                    <p className="text-sm font-semibold text-gray-900 dark:text-white">
                      {employee.salary}{" "}
                      <span className="text-[10px] font-normal text-gray-500">gross</span>
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-6 p-8">
            <h3 className="text-xs font-bold uppercase tracking-widest text-gray-400">
              Team Status, Resume & History
            </h3>
            <div className="space-y-3">
              <div className="rounded-xl border border-gray-100 bg-gray-50 p-3 dark:border-gray-800 dark:bg-gray-900/50">
                <p className="text-[10px] font-bold uppercase text-gray-400">Team Assignment</p>
                <p className="mt-1 text-xs font-semibold text-gray-900 dark:text-white">
                  {employee.teamStatus === null
                    ? "null (Bench / Available for PM)"
                    : `${employee.teamStatus} — ${employee.currentTeamPosition || "Member"}`}
                </p>
              </div>

              <div className="rounded-xl border border-gray-100 bg-gray-50 p-3 dark:border-gray-800 dark:bg-gray-900/50">
                <p className="text-[10px] font-bold uppercase text-gray-400">PDF Resume / History</p>
                {employee.resumeFileName ? (
                  <a
                    href={`/api/employees/${employee.id}/resume`}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1 inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 hover:underline"
                  >
                    <FileText size={13} />
                    {employee.resumeFileName}
                    <ExternalLink size={11} />
                  </a>
                ) : (
                  <p className="mt-1 text-xs italic text-gray-400">No PDF resume uploaded</p>
                )}
              </div>

              {employee.taskStats && (
                <div className="rounded-xl border border-gray-100 bg-gray-50 p-3 dark:border-gray-800 dark:bg-gray-900/50">
                  <p className="text-[10px] font-bold uppercase text-gray-400">
                    Tasks (Completed / On It / Scheduled)
                  </p>
                  <p className="mt-1 font-mono text-xs font-bold text-gray-800 dark:text-gray-200">
                    {employee.taskStats.completed} Done · {employee.taskStats.onIt} On It ·{" "}
                    {employee.taskStats.scheduled} Scheduled
                  </p>
                </div>
              )}

              {employee.teamHistory?.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-[10px] font-bold uppercase text-gray-400">Project History</p>
                  {employee.teamHistory.map((h, i) => (
                    <div
                      key={`${h.projectId}-${i}`}
                      className="flex items-center justify-between rounded-lg border border-gray-100 px-3 py-2 text-xs dark:border-gray-800"
                    >
                      <span className="truncate font-medium text-gray-700 dark:text-gray-300">
                        {h.projectTitle} ({h.position})
                      </span>
                      <span className="ml-2 shrink-0 text-[10px] text-gray-400">
                        {h.leftAt ? "Past" : "Active"}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between bg-gray-50 px-8 py-4 dark:bg-gray-900/50">
          <p className="text-xs text-gray-500">Employee ID: {employee.employeeId}</p>
          <button
            onClick={onClose}
            className="rounded-full bg-gray-900 px-6 py-2 text-xs font-bold text-white transition hover:bg-gray-800 dark:bg-white dark:text-gray-900 dark:hover:bg-gray-200"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

function InviteModal({
  departments,
  defaultDept,
  assignableRoles,
  onSend,
  onClose,
}: {
  departments: DepartmentOption[];
  defaultDept: string;
  assignableRoles: SystemRole[];
  onSend: (payload: {
    email: string;
    role: SystemRole;
    departmentCode: string;
    position: string;
  }) => Promise<void>;
  onClose: () => void;
}) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<SystemRole>(assignableRoles.includes("JUNIOR") ? "JUNIOR" : assignableRoles[0] || "MID");
  const [departmentCode, setDepartmentCode] = useState(defaultDept);
  const [position, setPosition] = useState("");
  const [loading, setLoading] = useState(false);

  const handle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setLoading(true);
    try {
      await onSend({
        email: email.trim(),
        role,
        departmentCode,
        position: position.trim() || "Staff",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
      <div className="w-full max-w-sm overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-gray-800 dark:bg-gray-950">
        <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4 dark:border-gray-800">
          <div>
            <h2 className="text-sm font-bold text-gray-900 dark:text-white">Invite Employee</h2>
            <p className="mt-0.5 text-[10px] text-gray-400">
              Recorded in `/data/invites.json` with department & role scope
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-900"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handle} className="space-y-4 px-6 py-5">
          <div>
            <label className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-gray-500">
              Email Address
            </label>
            <input
              type="email"
              placeholder="firstname@kernl.it"
              className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-gray-800 dark:border-gray-800 dark:bg-gray-900 dark:text-white"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoFocus
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-gray-500">
                Department
              </label>
              <select
                value={departmentCode}
                onChange={(e) => setDepartmentCode(e.target.value)}
                className="w-full rounded-xl border border-gray-200 px-3 py-2 text-xs dark:border-gray-800 dark:bg-gray-900 dark:text-white"
              >
                {departments.map((d) => (
                  <option key={d.code} value={d.code}>
                    {d.code}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-gray-500">
                Role Level
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as SystemRole)}
                className="w-full rounded-xl border border-gray-200 px-3 py-2 text-xs dark:border-gray-800 dark:bg-gray-900 dark:text-white"
              >
                {assignableRoles.map((r) => (
                  <option key={r} value={r}>
                    {ROLE_META[r].label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-gray-500">
              Position Title
            </label>
            <input
              type="text"
              placeholder="e.g. Junior Software Engineer"
              className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-gray-800 dark:border-gray-800 dark:bg-gray-900 dark:text-white"
              value={position}
              onChange={(e) => setPosition(e.target.value)}
              required
            />
          </div>

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-xl border border-gray-200 py-2.5 text-sm font-medium text-gray-600 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-400 dark:hover:bg-gray-900"
            >
              Cancel
            </button>
            <button
              disabled={loading || !email.trim()}
              className="flex-1 rounded-xl bg-gray-900 py-2.5 text-sm font-bold text-white hover:bg-gray-800 disabled:opacity-40 dark:bg-white dark:text-gray-900"
            >
              {loading ? "Sending..." : "Send Invite"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function EditRoleModal({
  employee,
  assignableRoles,
  departments,
  onSave,
  onClose,
}: {
  employee: EmployeeView;
  assignableRoles: SystemRole[];
  departments: DepartmentOption[];
  onSave: (
    id: string,
    data: { systemRole: SystemRole; position: string; departmentCode: string }
  ) => Promise<void>;
  onClose: () => void;
}) {
  const [form, setForm] = useState({
    systemRole: employee.systemRole,
    position: employee.position,
    departmentCode: employee.departmentCode,
  });
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSave(employee.id, form);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
      <div className="w-full max-w-sm overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-gray-800 dark:bg-gray-950">
        <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4 dark:border-gray-800">
          <div>
            <h2 className="text-sm font-bold text-gray-900 dark:text-white">
              Edit Role & Department
            </h2>
            <p className="mt-0.5 text-[10px] text-gray-400">{employee.name}</p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-900"
          >
            <X size={16} />
          </button>
        </div>

        <div className="space-y-4 px-6 py-5">
          <div>
            <label className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-gray-500">
              Position Title *
            </label>
            <input
              className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-gray-800 dark:border-gray-800 dark:bg-gray-900 dark:text-white"
              value={form.position}
              onChange={(e) => setForm({ ...form, position: e.target.value })}
            />
          </div>

          <div>
            <label className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-gray-500">
              Department
            </label>
            <select
              className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm outline-none dark:border-gray-800 dark:bg-gray-900 dark:text-white"
              value={form.departmentCode}
              onChange={(e) => setForm({ ...form, departmentCode: e.target.value })}
            >
              {departments.map((d) => (
                <option key={d.code} value={d.code}>
                  {d.name} ({d.code})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-gray-500">
              Corporate Role Level
            </label>
            <select
              className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm outline-none dark:border-gray-800 dark:bg-gray-900 dark:text-white"
              value={form.systemRole}
              onChange={(e) =>
                setForm({ ...form, systemRole: e.target.value as SystemRole })
              }
            >
              {assignableRoles.map((r) => (
                <option key={r} value={r}>
                  {ROLE_META[r].label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t border-gray-100 bg-gray-50/50 px-6 py-4 dark:border-gray-800 dark:bg-gray-900/50">
          <button
            onClick={onClose}
            className="rounded-xl px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saving || !form.position.trim()}
            className="rounded-xl bg-gray-900 px-6 py-2 text-sm font-bold text-white disabled:opacity-40 dark:bg-white dark:text-gray-900"
          >
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </div>
    </div>
  );
}

function EmployeeSkeleton() {
  return (
    <div className="grid grid-cols-12 items-center rounded-2xl border border-gray-100 bg-white p-4 shadow-sm dark:border-gray-900 dark:bg-gray-950">
      <div className="col-span-5 flex items-center gap-4">
        <div className="h-12 w-12 animate-pulse rounded-xl bg-gray-200 dark:bg-gray-800" />
        <div className="space-y-2">
          <div className="h-4 w-32 animate-pulse rounded bg-gray-200 dark:bg-gray-800" />
          <div className="h-3 w-48 animate-pulse rounded bg-gray-100 dark:bg-gray-900" />
        </div>
      </div>
    </div>
  );
}

export default function EmployeesPage() {
  const { user } = useAuth();
  const [employees, setEmployees] = useState<EmployeeView[]>([]);
  const [departments, setDepartments] = useState<DepartmentOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [deptFilter, setDeptFilter] = useState("ALL");
  const [selectedEmployee, setSelectedEmployee] = useState<EmployeeView | null>(null);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [editEmployee, setEditEmployee] = useState<EmployeeView | null>(null);

  const loadDirectory = useCallback(async () => {
    setLoading(true);
    try {
      const [empRes, deptRes] = await Promise.all([
        fetch("/api/employees"),
        fetch("/api/departments"),
      ]);
      if (empRes.ok) setEmployees(await empRes.json());
      if (deptRes.ok) setDepartments(await deptRes.json());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDirectory();
  }, [loadDirectory]);

  const canInvite = user ? hasPermission(user, "employees:invite") : false;
  const assignableRoles = user ? getAssignableRoles(user) : [];

  const handleSaveRole = async (
    id: string,
    data: { systemRole: SystemRole; position: string; departmentCode: string }
  ) => {
    const res = await fetch(`/api/employees/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const body = await res.json();
    if (!res.ok) {
      toast.error(body.message || "Failed to update employee");
      return;
    }
    toast.success("Employee role & department updated");
    setEditEmployee(null);
    await loadDirectory();
  };

  const handleDeleteEmployee = async (emp: EmployeeView) => {
    if (!window.confirm(`Offboard ${emp.name} (${emp.employeeId}) from the organization?`)) return;
    const res = await fetch(`/api/employees/${emp.id}`, { method: "DELETE" });
    const body = await res.json();
    if (!res.ok) {
      toast.error(body.message || "Failed to offboard employee");
      return;
    }
    toast.success(`${emp.name} offboarded`);
    await loadDirectory();
  };

  const handleSendInvite = async (payload: {
    email: string;
    role: SystemRole;
    departmentCode: string;
    position: string;
  }) => {
    const res = await fetch("/api/team/invite", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const body = await res.json();
    if (!res.ok) {
      toast.error(body.message || "Invite failed");
      return;
    }
    toast.success(body.message || `Invite sent to ${payload.email}`);
    setInviteOpen(false);
  };

  const filteredEmployees = employees.filter((e) => {
    if (deptFilter !== "ALL" && e.departmentCode !== deptFilter) return false;
    if (
      searchTerm &&
      !`${e.name} ${e.email} ${e.department} ${e.position} ${e.employeeId} ${e.systemRole}`
        .toLowerCase()
        .includes(searchTerm.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-gray-50 transition-colors dark:bg-gray-950">
        <Navbar />

        {selectedEmployee && (
          <EmployeeProfileOverlay
            employee={selectedEmployee}
            onClose={() => setSelectedEmployee(null)}
          />
        )}
        {editEmployee && assignableRoles.length > 0 && (
          <EditRoleModal
            employee={editEmployee}
            assignableRoles={assignableRoles}
            departments={departments}
            onSave={handleSaveRole}
            onClose={() => setEditEmployee(null)}
          />
        )}
        {inviteOpen && user && (
          <InviteModal
            departments={departments}
            defaultDept={user.departmentCode}
            assignableRoles={assignableRoles}
            onSend={handleSendInvite}
            onClose={() => setInviteOpen(false)}
          />
        )}

        <main className="mx-auto max-w-7xl px-4 py-8 md:px-8">
          <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
                Employee Directory
              </h1>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Corporate IT personnel directory with department & role-based field protection.
              </p>
            </div>

            <div className="flex w-full flex-col gap-3 sm:flex-row md:w-auto">
              <div className="relative flex-1 sm:w-64">
                <Search
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                  size={16}
                />
                <input
                  type="text"
                  placeholder="Search employees..."
                  className="w-full rounded-xl border border-gray-200 bg-white py-2.5 pl-10 pr-4 text-sm shadow-sm outline-none transition-all focus:border-gray-900 dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>

              <select
                value={deptFilter}
                onChange={(e) => setDeptFilter(e.target.value)}
                className="rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm shadow-sm outline-none dark:border-gray-800 dark:bg-gray-900 dark:text-white"
              >
                <option value="ALL">All Departments</option>
                {departments.map((d) => (
                  <option key={d.code} value={d.code}>
                    {d.name}
                  </option>
                ))}
              </select>

              {canInvite && (
                <button
                  onClick={() => setInviteOpen(true)}
                  className="flex items-center justify-center gap-2 rounded-xl bg-gray-900 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-gray-800 dark:bg-white dark:text-gray-900 dark:hover:bg-gray-200"
                >
                  <Mail size={16} />
                  Invite
                </button>
              )}
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 gap-4">
              {[...Array(6)].map((_, i) => (
                <EmployeeSkeleton key={i} />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {filteredEmployees.map((employee) => {
                const canEdit = user && canManageEmployee(user, employee);
                const canRemove = user && canManageEmployee(user, employee);

                return (
                  <div
                    key={employee.id}
                    className="group grid grid-cols-12 items-center rounded-2xl border border-gray-200 bg-white p-4 shadow-sm transition hover:border-gray-300 hover:shadow-md dark:border-gray-800 dark:bg-gray-950 dark:hover:border-gray-700"
                  >
                    <div className="col-span-6 flex min-w-0 items-center gap-4 md:col-span-5">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gray-900 text-sm font-bold text-white dark:bg-white dark:text-gray-900">
                        {employee.name.charAt(0)}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h3 className="truncate font-bold text-gray-900 dark:text-white">
                            {employee.name}
                          </h3>
                          <span className="text-[10px] font-bold text-blue-600 dark:text-blue-400">
                            {employee.employeeId}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                          <span className="font-medium">{employee.position}</span>
                          <span className="h-1 w-1 rounded-full bg-gray-300 dark:bg-gray-600" />
                          <span>{employee.department}</span>
                        </div>
                      </div>
                    </div>

                    <div className="col-span-3 hidden flex-col items-start md:flex">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                        Contact
                      </p>
                      <p className="w-full truncate text-xs font-medium text-gray-600 dark:text-gray-300">
                        {employee.email}
                      </p>
                    </div>

                    <div className="col-span-2 hidden flex-col items-start md:flex">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                        Role Level
                      </p>
                      <span
                        className={`mt-0.5 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          ROLE_META[employee.systemRole]?.badgeClass ?? ""
                        }`}
                      >
                        {ROLE_META[employee.systemRole]?.label ?? employee.systemRole}
                      </span>
                    </div>

                    <div className="col-span-6 flex items-center justify-end gap-2 md:col-span-2">
                      {(canEdit || canRemove) && (
                        <div className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                          {canEdit && (
                            <button
                              onClick={() => setEditEmployee(employee)}
                              title="Edit Role & Department"
                              className="rounded-lg border border-gray-200 bg-white p-2 transition-colors hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:hover:bg-gray-700"
                            >
                              <Pencil size={14} className="dark:text-gray-300" />
                            </button>
                          )}
                          {canRemove && (
                            <button
                              onClick={() => handleDeleteEmployee(employee)}
                              title="Offboard"
                              className="rounded-lg border border-red-100 bg-white p-2 transition-colors hover:bg-red-50 dark:border-red-900/30 dark:bg-red-950/20 dark:hover:bg-red-900/30"
                            >
                              <Trash2 size={14} className="text-red-500 dark:text-red-400" />
                            </button>
                          )}
                        </div>
                      )}
                      <button
                        onClick={() => setSelectedEmployee(employee)}
                        className="flex items-center gap-1 rounded-xl bg-gray-50 px-4 py-2 text-xs font-bold text-gray-900 transition hover:bg-gray-900 hover:text-white dark:bg-gray-900 dark:text-white dark:hover:bg-white dark:hover:text-gray-900"
                      >
                        Profile <ChevronRight size={14} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {!loading && filteredEmployees.length === 0 && (
            <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-gray-200 py-20 dark:border-gray-800">
              <User size={40} className="mb-4 text-gray-200 dark:text-gray-800" />
              <p className="text-gray-500">No employees found matching your filter.</p>
            </div>
          )}
        </main>
      </div>
    </ProtectedRoute>
  );
}
