"use client";

import { useEffect, useState } from "react";
import { X, UserPlus, Shield, Briefcase } from "lucide-react";
import type { EmployeeView, SystemRole } from "@/lib/org-types";
import { ALL_ROLES, ROLE_META } from "@/lib/rbac";

export default function ManageEmployeesModal({
  members,
  onUpdateMember,
  onAddMember,
  onClose,
}: {
  projectId: string;
  members: Array<{
    id: string;
    userId: string;
    role: string;
    position: string | null;
    user?: {
      id: string;
      name: string;
      email: string;
      employeeId?: string;
      departmentCode?: string;
    } | null;
  }>;
  onUpdateMember: (userId: string, data: { role: string; position: string }) => void;
  onAddMember?: (userId: string, data: { role: string; position: string }) => void;
  onClose: () => void;
}) {
  const [allEmployees, setAllEmployees] = useState<EmployeeView[]>([]);
  const [adding, setAdding] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState("");

  useEffect(() => {
    fetch("/api/employees")
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => setAllEmployees(Array.isArray(data) ? data : []))
      .catch(() => setAllEmployees([]));
  }, []);

  const memberIds = new Set(members.map((m) => m.userId));
  const availableEmployees = allEmployees.filter((e) => !memberIds.has(e.id));

  const handleAdd = () => {
    if (!selectedUserId || !onAddMember) return;
    const emp = allEmployees.find((e) => e.id === selectedUserId);
    if (!emp) return;
    onAddMember(emp.id, { role: emp.systemRole, position: emp.position });
    setSelectedUserId("");
    setAdding(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm transition-all">
      <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-gray-800 dark:bg-gray-950">
        <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4 dark:border-gray-800">
          <div>
            <h2 className="text-base font-bold text-gray-900 dark:text-white">Manage Project Team</h2>
            <p className="text-xs text-gray-500">Assign corporate staff and update project roles.</p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-2 text-gray-400 transition-colors hover:bg-gray-100 dark:hover:bg-gray-900"
          >
            <X size={18} />
          </button>
        </div>

        <div className="max-h-[60vh] space-y-6 overflow-y-auto p-6">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400">
              Current Members ({members.length})
            </h3>
            {onAddMember && availableEmployees.length > 0 && (
              <button
                onClick={() => setAdding((v) => !v)}
                className="flex items-center gap-1.5 text-xs font-bold text-blue-600 transition-colors hover:text-blue-700"
              >
                <UserPlus size={14} /> {adding ? "Cancel" : "Add Employee"}
              </button>
            )}
          </div>

          {adding && (
            <div className="flex gap-2 rounded-xl border border-blue-100 bg-blue-50/50 p-3 dark:border-blue-900/30 dark:bg-blue-950/20">
              <select
                value={selectedUserId}
                onChange={(e) => setSelectedUserId(e.target.value)}
                className="flex-1 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white"
              >
                <option value="">Select employee to add...</option>
                {availableEmployees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.name} ({emp.systemRole} · {emp.departmentCode})
                  </option>
                ))}
              </select>
              <button
                onClick={handleAdd}
                disabled={!selectedUserId}
                className="rounded-lg bg-gray-900 px-4 py-2 text-xs font-bold text-white disabled:opacity-40 dark:bg-white dark:text-gray-900"
              >
                Add
              </button>
            </div>
          )}

          <div className="space-y-4">
            {members.length === 0 ? (
              <div className="rounded-xl border border-dashed border-gray-200 py-10 text-center text-sm text-gray-400 dark:border-gray-800">
                No members assigned yet.
              </div>
            ) : (
              members.map((member) => (
                <div
                  key={member.id}
                  className="flex flex-col gap-3 rounded-xl border border-gray-100 bg-gray-50/50 p-4 transition-colors hover:border-gray-200 dark:border-gray-800 dark:bg-gray-900/30 dark:hover:border-gray-700"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gray-900 text-sm font-bold text-white shadow-inner dark:bg-gray-800">
                      {member.user?.name?.charAt(0) || "?"}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-sm font-bold text-gray-900 dark:text-white">
                          {member.user?.name || "Unknown User"}
                        </p>
                        {member.user?.employeeId && (
                          <span className="text-[10px] font-bold text-blue-600 dark:text-blue-400">
                            {member.user.employeeId}
                          </span>
                        )}
                      </div>
                      <p className="truncate text-[10px] font-medium uppercase tracking-tight text-gray-400">
                        {member.user?.email || "No Email"}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="relative">
                      <Briefcase size={12} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                      <input
                        type="text"
                        value={member.position || ""}
                        onChange={(e) =>
                          onUpdateMember(member.userId, {
                            role: member.role,
                            position: e.target.value,
                          })
                        }
                        placeholder="Project Position"
                        className="w-full rounded-lg border border-gray-200 py-2 pl-8 pr-3 text-xs outline-none transition-colors focus:border-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white dark:focus:border-gray-400"
                      />
                    </div>
                    <div className="relative">
                      <Shield size={12} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                      <select
                        value={member.role || "MID"}
                        onChange={(e) =>
                          onUpdateMember(member.userId, {
                            role: e.target.value,
                            position: member.position || "Contributor",
                          })
                        }
                        className="w-full appearance-none rounded-lg border border-gray-200 py-2 pl-8 pr-3 text-xs outline-none transition-colors focus:border-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white dark:focus:border-gray-400"
                      >
                        {ALL_ROLES.map((r: SystemRole) => (
                          <option key={r} value={r}>
                            {ROLE_META[r].label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="border-t border-gray-100 bg-gray-50/50 px-6 py-4 dark:border-gray-800 dark:bg-gray-900/50">
          <button
            onClick={onClose}
            className="w-full rounded-xl bg-gray-900 py-3 text-sm font-bold text-white shadow-md transition-all hover:bg-gray-800 dark:bg-white dark:text-gray-900 dark:hover:bg-gray-200"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
