"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import { ArrowDown, ArrowUp, RotateCcw, SlidersHorizontal, X } from "lucide-react";

export interface RuntimeWidgetItem {
  widgetId: string;
  type: string;
  title: string;
  moduleKey: string;
  visible: boolean;
}

export interface RuntimeDashboardMeta {
  roles: Array<{
    id: string;
    code: string;
    name: string;
    scope: string;
    isTemporary: boolean;
    expiresAt: string | null;
  }>;
  positions: Array<{ id: string; positionTitle: string; departmentCode: string }>;
  permissions: string[];
  preferences: {
    dateRangePreset: "7D" | "30D" | "QUARTER" | "FY";
    customized: boolean;
  };
  widgets: RuntimeWidgetItem[];
}

export function getWidgetLayout(
  runtime: RuntimeDashboardMeta | null | undefined,
  widgetId: string,
  fallbackOrder = 0
): { visible: boolean; order: number } {
  if (!runtime) return { visible: true, order: fallbackOrder };
  const idx = runtime.widgets.findIndex((w) => w.widgetId === widgetId);
  if (idx === -1) return { visible: true, order: fallbackOrder };
  return { visible: runtime.widgets[idx].visible, order: idx + 1 };
}

export default function DashboardCustomizer({
  runtime,
  onUpdated,
}: {
  runtime: RuntimeDashboardMeta;
  onUpdated: () => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<RuntimeWidgetItem[]>(runtime.widgets);
  const [preset, setPreset] = useState<"7D" | "30D" | "QUARTER" | "FY">(
    runtime.preferences.dateRangePreset
  );
  const [saving, setSaving] = useState(false);

  const openModal = () => {
    setItems(runtime.widgets);
    setPreset(runtime.preferences.dateRangePreset);
    setOpen(true);
  };

  const move = (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= items.length) return;
    const copy = [...items];
    const [removed] = copy.splice(idx, 1);
    copy.splice(nextIdx, 0, removed);
    setItems(copy);
  };

  const toggle = (id: string) => {
    setItems((prev) =>
      prev.map((w) => (w.widgetId === id ? { ...w, visible: !w.visible } : w))
    );
  };

  const save = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/v1/dashboards/runtime", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          widgetOrder: items.map((w) => w.widgetId),
          hiddenWidgets: items.filter((w) => !w.visible).map((w) => w.widgetId),
          dateRangePreset: preset,
        }),
      });
      if (!res.ok) throw new Error("Failed to save dashboard layout");
      toast.success("Dashboard layout saved");
      setOpen(false);
      await onUpdated();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const resetDefault = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/v1/dashboards/runtime", { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to reset");
      toast.success("Default layout restored");
      setOpen(false);
      await onUpdated();
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white px-4 py-3 text-xs dark:border-gray-800 dark:bg-gray-900">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-bold uppercase tracking-wider text-gray-400">
            Access Context:
          </span>
          {runtime.positions.slice(0, 2).map((p) => (
            <span
              key={p.id}
              className="rounded-md bg-gray-100 px-2 py-0.5 font-semibold text-gray-800 dark:bg-gray-800 dark:text-gray-200"
            >
              Position: {p.positionTitle} ({p.departmentCode})
            </span>
          ))}
          {runtime.roles.map((r) => (
            <span
              key={r.id}
              className="rounded-md bg-indigo-50 px-2 py-0.5 font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300"
            >
              Role: {r.name}
              {r.isTemporary ? " (Temporary)" : ""}
            </span>
          ))}
          <span className="rounded-md bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
            {runtime.permissions.length} Permissions · Window: {runtime.preferences.dateRangePreset}
          </span>
        </div>

        <button
          onClick={openModal}
          className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-gray-50 px-3 py-1.5 font-semibold text-gray-700 hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
        >
          <SlidersHorizontal size={13} />
          Customize Dashboard ({runtime.widgets.filter((w) => w.visible).length}/{runtime.widgets.length})
        </button>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-gray-200 bg-white p-6 shadow-xl dark:border-gray-800 dark:bg-gray-900">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-bold text-gray-900 dark:text-white">
                Dynamic Dashboard Engine Preferences
              </h3>
              <button onClick={() => setOpen(false)} className="rounded p-1 text-gray-400">
                <X size={16} />
              </button>
            </div>

            <div className="mb-4">
              <label className="mb-1 block text-xs font-semibold text-gray-600 dark:text-gray-400">
                Analytics Date Filter
              </label>
              <select
                value={preset}
                onChange={(e) => setPreset(e.target.value as typeof preset)}
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-xs dark:border-gray-700 dark:bg-gray-950"
              >
                <option value="7D">Last 7 Days</option>
                <option value="30D">Last 30 Days</option>
                <option value="QUARTER">Current Quarter</option>
                <option value="FY">Fiscal Year (FY2026-27)</option>
              </select>
            </div>

            <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
              {items.map((w, idx) => (
                <div
                  key={w.widgetId}
                  className="flex items-center justify-between rounded-lg border border-gray-200 px-3 py-2 text-xs dark:border-gray-800"
                >
                  <label className="flex items-center gap-2 font-semibold text-gray-800 dark:text-gray-200">
                    <input
                      type="checkbox"
                      checked={w.visible}
                      onChange={() => toggle(w.widgetId)}
                      className="rounded"
                    />
                    {w.title}
                  </label>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => move(idx, -1)}
                      className="rounded border border-gray-200 p-1 hover:bg-gray-100 dark:border-gray-700"
                    >
                      <ArrowUp size={12} />
                    </button>
                    <button
                      type="button"
                      onClick={() => move(idx, 1)}
                      className="rounded border border-gray-200 p-1 hover:bg-gray-100 dark:border-gray-700"
                    >
                      <ArrowDown size={12} />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-5 flex items-center justify-between">
              <button
                type="button"
                disabled={saving}
                onClick={resetDefault}
                className="inline-flex items-center gap-1 text-xs font-semibold text-gray-500 hover:text-gray-800"
              >
                <RotateCcw size={12} /> Restore Defaults
              </button>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-lg border px-3.5 py-2 text-xs font-semibold dark:border-gray-700"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={save}
                  className="rounded-lg bg-gray-900 px-4 py-2 text-xs font-semibold text-white dark:bg-white dark:text-gray-900"
                >
                  {saving ? "Saving..." : "Save Layout"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
