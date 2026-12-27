"use client";

import { useState } from "react";
import { X } from "lucide-react";

export type ProjectState = "PLANNING" | "ONGOING" | "ON_HOLD" | "COMPLETED";
export type ProjectHealth = "On Track" | "At Risk" | "Completed";

export const STATE_OPTIONS: { value: ProjectState; label: string }[] = [
  { value: "PLANNING", label: "Planning" },
  { value: "ONGOING", label: "Ongoing" },
  { value: "ON_HOLD", label: "On Hold" },
  { value: "COMPLETED", label: "Completed" },
];

export const HEALTH_OPTIONS: { value: ProjectHealth; label: string }[] = [
  { value: "On Track", label: "On Track" },
  { value: "At Risk", label: "At Risk" },
  { value: "Completed", label: "Completed" },
];

export interface ProjectFormData {
  title: string;
  description: string;
  departmentCode: string;
  assignedAt: string;
  deadline: string;
  state: ProjectState;
  health: ProjectHealth;
}

export interface DepartmentOption {
  code: string;
  name: string;
}

const toInputDate = (iso: string | null) => (iso ? iso.slice(0, 10) : "");

export default function ProjectModal({
  initial,
  departments = [],
  defaultDepartment = "IT",
  canSelectDepartment = false,
  onSave,
  onClose,
}: {
  initial: ProjectFormData | null;
  departments?: DepartmentOption[];
  defaultDepartment?: string;
  canSelectDepartment?: boolean;
  onSave: (d: ProjectFormData) => void;
  onClose: () => void;
}) {
  const [form, setForm] = useState<ProjectFormData>(
    initial ?? {
      title: "",
      description: "",
      departmentCode: defaultDepartment,
      assignedAt: toInputDate(new Date().toISOString()),
      deadline: "",
      state: "PLANNING",
      health: "On Track",
    }
  );

  const valid = form.title.trim().length >= 2 && Boolean(form.deadline);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-gray-800 dark:bg-gray-950">
        <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4 dark:border-gray-800">
          <h2 className="text-sm font-semibold text-gray-900 dark:text-white">
            {initial ? "Edit Project" : "New Project"}
          </h2>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-900"
          >
            <X size={16} />
          </button>
        </div>

        <div className="space-y-4 px-6 py-5">
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-gray-400">
              Project Name *
            </label>
            <input
              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-gray-800 focus:ring-1 focus:ring-gray-800 dark:border-gray-800 dark:bg-gray-900 dark:text-white"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. Oracle Autonomous DB Cutover"
            />
          </div>

          {departments.length > 0 && (
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-gray-400">
                Owning Department
              </label>
              <select
                disabled={!canSelectDepartment || Boolean(initial)}
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-gray-800 disabled:opacity-60 dark:border-gray-800 dark:bg-gray-900 dark:text-white"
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
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-gray-400">
              Description
            </label>
            <textarea
              rows={2}
              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-gray-800 focus:ring-1 focus:ring-gray-800 dark:border-gray-800 dark:bg-gray-900 dark:text-white"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Brief scope and deliverables..."
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-gray-400">
                Start Date
              </label>
              <input
                type="date"
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-gray-800 dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                value={form.assignedAt}
                onChange={(e) => setForm({ ...form, assignedAt: e.target.value })}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-gray-400">
                Deadline *
              </label>
              <input
                type="date"
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-gray-800 dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                value={form.deadline}
                onChange={(e) => setForm({ ...form, deadline: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-gray-400">
                Status
              </label>
              <select
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-gray-800 dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                value={form.state}
                onChange={(e) => setForm({ ...form, state: e.target.value as ProjectState })}
              >
                {STATE_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-gray-400">
                Health
              </label>
              <select
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-gray-800 dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                value={form.health}
                onChange={(e) => setForm({ ...form, health: e.target.value as ProjectHealth })}
              >
                {HEALTH_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t border-gray-100 px-6 py-4 dark:border-gray-800">
          <button
            onClick={onClose}
            className="rounded-lg px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-900"
          >
            Cancel
          </button>
          <button
            onClick={() => onSave(form)}
            disabled={!valid}
            className="rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-700 disabled:opacity-50 dark:bg-white dark:text-gray-900"
          >
            Save Project
          </button>
        </div>
      </div>
    </div>
  );
}
