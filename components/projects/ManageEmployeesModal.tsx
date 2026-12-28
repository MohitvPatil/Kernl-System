"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { X, UserPlus, Shield, Briefcase, Trash2, Send } from "lucide-react";
import type { EmployeeView, SystemRole } from "@/lib/org-types";
import { ALL_ROLES, ROLE_META } from "@/lib/rbac";
import toast from "react-hot-toast";

export default function ManageEmployeesModal({
  projectId,
  members,
  onUpdateMember,
  onAddMember,
  onRemoveMember,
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
  onRemoveMember?: (userId: string) => void;
  onClose: () => void;
}) {
  const [allEmployees, setAllEmployees] = useState<EmployeeView[]>([]);
  const [mode, setMode] = useState<"members" | "add_bench" | "ask_hr">("members");
  const [selectedUserId, setSelectedUserId] = useState("");
  const [assignedPosition, setAssignedPosition] = useState("");

  // Request HR form
  const [hrType, setHrType] = useState<"NEW_HIRE" | "TRANSFER">("NEW_HIRE");
  const [hrTransferUserId, setHrTransferUserId] = useState("");
  const [hrRole, setHrRole] = useState<SystemRole>("MID");
  const [hrPosition, setHrPosition] = useState("");
  const [hrSkills, setHrSkills] = useState("");
  const [hrNotes, setHrNotes] = useState("");

  const fetchEmployees = useCallback(async () => {
    try {
      const res = await fetch("/api/employees");
      if (res.ok) setAllEmployees(await res.json());
    } catch {
      setAllEmployees([]);
    }
  }, []);

  useEffect(() => {
    fetchEmployees();
  }, [fetchEmployees]);

  const memberIds = new Set(members.map((m) => m.userId));
  // Only unassigned / bench employees (teamStatus === null) can be directly added by PM
  const benchEmployees = allEmployees.filter(
    (e) => !memberIds.has(e.id) && e.teamStatus === null
  );
  // Employees on OTHER teams require an HR Transfer request
  const otherTeamEmployees = allEmployees.filter(
    (e) => !memberIds.has(e.id) && e.teamStatus !== null
  );

  const handleAddFromBench = async () => {
    if (!selectedUserId || !onAddMember) return;
    const emp = allEmployees.find((e) => e.id === selectedUserId);
    if (!emp) return;
    await onAddMember(emp.id, {
      role: emp.systemRole,
      position: assignedPosition.trim() || emp.position,
    });
    setSelectedUserId("");
    setAssignedPosition("");
    await fetchEmployees();
    setMode("members");
  };

  const handleRequestHR = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/hr/requests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: hrType,
        targetProjectId: projectId,
        targetUserId: hrType === "TRANSFER" ? hrTransferUserId : null,
        requestedRole: hrRole,
        requestedPosition: hrPosition,
        skills: hrSkills,
        notes: hrNotes,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.message || "Failed to send request to HR");
      return;
    }
    toast.success("Staffing request sent to HR Portal");
    setHrPosition("");
    setHrSkills("");
    setHrNotes("");
    setMode("members");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm transition-all">
      <div className="w-full max-w-xl overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-gray-800 dark:bg-gray-950">
        <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4 dark:border-gray-800">
          <div>
            <h2 className="text-base font-bold text-gray-900 dark:text-white">
              Manage Project Team
            </h2>
            <p className="text-xs text-gray-500">
              Assign positions, remove members (resets status to null), or request staff from HR.
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-2 text-gray-400 transition-colors hover:bg-gray-100 dark:hover:bg-gray-900"
          >
            <X size={18} />
          </button>
        </div>

        {/* Sub-navigation */}
        <div className="flex gap-2 border-b border-gray-100 px-6 py-3 dark:border-gray-800">
          <button
            onClick={() => setMode("members")}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
              mode === "members"
                ? "bg-gray-900 text-white dark:bg-white dark:text-gray-900"
                : "text-gray-500 hover:bg-gray-100 dark:text-gray-400"
            }`}
          >
            Team ({members.length})
          </button>
          <button
            onClick={() => setMode("add_bench")}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
              mode === "add_bench"
                ? "bg-gray-900 text-white dark:bg-white dark:text-gray-900"
                : "text-gray-500 hover:bg-gray-100 dark:text-gray-400"
            }`}
          >
            + Add Available (null) ({benchEmployees.length})
          </button>
          <button
            onClick={() => setMode("ask_hr")}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
              mode === "ask_hr"
                ? "bg-gray-900 text-white dark:bg-white dark:text-gray-900"
                : "text-gray-500 hover:bg-gray-100 dark:text-gray-400"
            }`}
          >
            Reach Out to HR
          </button>
        </div>

        <div className="max-h-[60vh] space-y-4 overflow-y-auto p-6">
          {mode === "members" ? (
            members.length === 0 ? (
              <div className="rounded-xl border border-dashed border-gray-200 py-10 text-center text-sm text-gray-400 dark:border-gray-800">
                No members assigned yet. Add an available employee or reach out to HR.
              </div>
            ) : (
              members.map((member) => (
                <div
                  key={member.id}
                  className="flex flex-col gap-3 rounded-xl border border-gray-100 bg-gray-50/50 p-4 dark:border-gray-800 dark:bg-gray-900/30"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gray-900 text-sm font-bold text-white dark:bg-gray-800">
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
                    {onRemoveMember && (
                      <button
                        onClick={async () => {
                          await onRemoveMember(member.userId);
                          await fetchEmployees();
                        }}
                        title="Remove from team (sets teamStatus to null)"
                        className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1 text-[11px] font-semibold text-red-600 hover:bg-red-50 dark:border-red-900/40 dark:hover:bg-red-950/30"
                      >
                        <Trash2 size={12} /> Remove
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="relative">
                      <Briefcase
                        size={12}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                      />
                      <input
                        type="text"
                        value={member.position || ""}
                        onChange={(e) =>
                          onUpdateMember(member.userId, {
                            role: member.role,
                            position: e.target.value,
                          })
                        }
                        placeholder="Assigned Position"
                        className="w-full rounded-lg border border-gray-200 py-2 pl-8 pr-3 text-xs outline-none focus:border-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                      />
                    </div>
                    <div className="relative">
                      <Shield
                        size={12}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                      />
                      <select
                        value={member.role || "MID"}
                        onChange={(e) =>
                          onUpdateMember(member.userId, {
                            role: e.target.value,
                            position: member.position || "Contributor",
                          })
                        }
                        className="w-full appearance-none rounded-lg border border-gray-200 py-2 pl-8 pr-3 text-xs outline-none focus:border-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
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
            )
          ) : mode === "add_bench" ? (
            <div className="space-y-4">
              <div className="rounded-xl bg-emerald-50 p-3 text-xs text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
                Only unassigned employees with <span className="font-mono font-bold">teamStatus: null</span>{" "}
                can be taken in directly. To bring someone from another team, use{" "}
                <strong>Reach Out to HR</strong>.
              </div>

              {benchEmployees.length === 0 ? (
                <p className="py-6 text-center text-sm text-gray-400">
                  No unassigned employees currently on the bench. Use Reach Out to HR!
                </p>
              ) : (
                <>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-gray-500">
                      Select Available Employee (teamStatus: null)
                    </label>
                    <select
                      value={selectedUserId}
                      onChange={(e) => setSelectedUserId(e.target.value)}
                      className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                    >
                      <option value="">Choose available employee...</option>
                      {benchEmployees.map((emp) => (
                        <option key={emp.id} value={emp.id}>
                          {emp.name} ({emp.employeeId} · {emp.departmentCode} · {emp.systemRole})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-gray-500">
                      Assign Team Position *
                    </label>
                    <input
                      value={assignedPosition}
                      onChange={(e) => setAssignedPosition(e.target.value)}
                      placeholder="e.g. QA Automation Lead, B2C Frontend Dev"
                      className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                    />
                  </div>
                  <button
                    onClick={handleAddFromBench}
                    disabled={!selectedUserId}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gray-900 py-2.5 text-sm font-bold text-white disabled:opacity-40 dark:bg-white dark:text-gray-900"
                  >
                    <UserPlus size={15} />
                    Take Employee Into Team
                  </button>
                </>
              )}
            </div>
          ) : (
            <form onSubmit={handleRequestHR} className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                {(["NEW_HIRE", "TRANSFER"] as const).map((t) => (
                  <button
                    type="button"
                    key={t}
                    onClick={() => setHrType(t)}
                    className={`rounded-xl py-2 text-xs font-bold ${
                      hrType === t
                        ? "bg-gray-900 text-white dark:bg-white dark:text-gray-900"
                        : "border border-gray-200 text-gray-600 dark:border-gray-800 dark:text-gray-300"
                    }`}
                  >
                    {t === "NEW_HIRE" ? "Request New Hiring" : "Transfer From Other Team"}
                  </button>
                ))}
              </div>

              {hrType === "TRANSFER" && (
                <select
                  value={hrTransferUserId}
                  onChange={(e) => setHrTransferUserId(e.target.value)}
                  className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                  required
                >
                  <option value="">Select employee currently on another team...</option>
                  {otherTeamEmployees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.name} ({emp.departmentCode} · {emp.currentTeamPosition || "Assigned"})
                    </option>
                  ))}
                </select>
              )}

              <div className="grid grid-cols-2 gap-3">
                <input
                  placeholder="Team Position Needed *"
                  value={hrPosition}
                  onChange={(e) => setHrPosition(e.target.value)}
                  className="rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                  required
                />
                <select
                  value={hrRole}
                  onChange={(e) => setHrRole(e.target.value as SystemRole)}
                  className="rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                >
                  {ALL_ROLES.filter((r) => !["ADMIN", "CEO", "CXO"].includes(r)).map((r) => (
                    <option key={r} value={r}>
                      {ROLE_META[r].label}
                    </option>
                  ))}
                </select>
              </div>
              <input
                placeholder="Skills required"
                value={hrSkills}
                onChange={(e) => setHrSkills(e.target.value)}
                className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-white"
              />
              <textarea
                rows={2}
                placeholder="Notes for HR..."
                value={hrNotes}
                onChange={(e) => setHrNotes(e.target.value)}
                className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-white"
              />
              <div className="flex items-center justify-between pt-1">
                <Link href="/hr" className="text-xs font-semibold text-blue-600 hover:underline">
                  Open full HR Portal →
                </Link>
                <button className="inline-flex items-center gap-1.5 rounded-xl bg-gray-900 px-4 py-2 text-xs font-bold text-white dark:bg-white dark:text-gray-900">
                  <Send size={13} />
                  Send to HR
                </button>
              </div>
            </form>
          )}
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
