"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import Navbar from "@/components/ui/Navbar";
import useAuth from "@/hooks/useAuth";
import { canManageTeamTasks, canUpdateTask, canVerifyTaskCompletion, hasPermission } from "@/lib/rbac";
import toast from "react-hot-toast";
import { Plus, X } from "lucide-react";

type TaskStatus = "TODO" | "IN_PROGRESS" | "REVIEW" | "COMPLETED";

interface ProjectOption {
  id: string;
  title: string;
  departmentCode: string;
}

interface EmployeeOption {
  id: string;
  name: string;
  departmentCode: string;
  position: string;
}

interface TaskItem {
  id: string;
  title: string;
  status: TaskStatus;
  priority: string;
  projectId: string;
  assignedToId: string | null;
  createdById: string;
  departmentCode: string;
  assignedTo: { id: string; name: string } | null;
  project: { id: string; title: string; departmentCode: string } | null;
}

const COLUMNS: { id: TaskStatus; title: string }[] = [
  { id: "TODO", title: "Pending / To Do" },
  { id: "IN_PROGRESS", title: "In Progress" },
  { id: "REVIEW", title: "Verification Queue (Review)" },
  { id: "COMPLETED", title: "Verified Completed" },
];

export default function TasksPage() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [projects, setProjects] = useState<ProjectOption[]>([]);
  const [employees, setEmployees] = useState<EmployeeOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [taskForm, setTaskForm] = useState({
    projectId: "",
    title: "",
    description: "",
    priority: "MEDIUM",
    dueDate: "",
    assignedToId: "",
  });

  const loadTasks = useCallback(async () => {
    setLoading(true);
    try {
      const [tRes, pRes, eRes] = await Promise.all([
        fetch("/api/tasks"),
        fetch("/api/projects"),
        fetch("/api/employees"),
      ]);
      if (tRes.ok) setTasks(await tRes.json());
      if (pRes.ok) {
        const pData = await pRes.json();
        setProjects(Array.isArray(pData) ? pData : []);
      }
      if (eRes.ok) {
        const eData = await eRes.json();
        setEmployees(Array.isArray(eData) ? eData : []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const canCreateTask = user ? hasPermission(user, "tasks:create") : false;
  const isTaskMgr = user ? canManageTeamTasks(user, user.departmentCode) : false;

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...taskForm,
        assignedToId: taskForm.assignedToId || null,
        dueDate: taskForm.dueDate || null,
      }),
    });
    const body = await res.json();
    if (!res.ok) {
      toast.error(body.message || "Could not create task");
      return;
    }
    toast.success(`Created "${body.title}"`);
    setModalOpen(false);
    setTaskForm({ projectId: projects[0]?.id || "", title: "", description: "", priority: "MEDIUM", dueDate: "", assignedToId: "" });
    await loadTasks();
  };

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  const moveTask = async (taskId: string, newStatus: TaskStatus) => {
    const res = await fetch(`/api/tasks/${taskId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: newStatus }),
    });
    const body = await res.json();
    if (!res.ok) {
      toast.error(body.message || "Permission denied");
      return;
    }
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, status: newStatus } : t))
    );
  };

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-gray-50 transition-colors dark:bg-gray-950">
        <Navbar />

        <main className="mx-auto max-w-7xl px-4 py-8 md:px-8">
          <div className="mb-8 flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
                All Tasks
              </h1>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Department-scoped tasks from `/data/tasks.json`.
              </p>
            </div>
            {canCreateTask && projects.length > 0 && (
              <button
                onClick={() => {
                  setTaskForm((prev) => ({
                    ...prev,
                    projectId: prev.projectId || projects[0]?.id || "",
                  }));
                  setModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gray-900 px-4 py-2 text-xs font-bold text-white hover:bg-gray-800 dark:bg-white dark:text-gray-900"
              >
                <Plus size={14} /> New Task
              </button>
            )}
          </div>

          {modalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
              <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-gray-800 dark:bg-gray-950">
                <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4 dark:border-gray-800">
                  <h2 className="text-sm font-bold text-gray-900 dark:text-white">
                    Create Department Task
                  </h2>
                  <button onClick={() => setModalOpen(false)} className="text-gray-400">
                    <X size={16} />
                  </button>
                </div>
                <form onSubmit={handleCreateTask} className="space-y-3 px-6 py-5">
                  <select
                    value={taskForm.projectId}
                    onChange={(e) => setTaskForm({ ...taskForm, projectId: e.target.value })}
                    className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                    required
                  >
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title} ({p.departmentCode})
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    placeholder="Task Title *"
                    value={taskForm.title}
                    onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
                    className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                    required
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <select
                      value={taskForm.priority}
                      onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value })}
                      disabled={!isTaskMgr}
                      className="rounded-xl border border-gray-200 px-3 py-2 text-sm disabled:opacity-60 dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                    >
                      <option value="LOW">LOW</option>
                      <option value="MEDIUM">MEDIUM</option>
                      <option value="HIGH">HIGH</option>
                      {isTaskMgr && <option value="URGENT">URGENT</option>}
                    </select>
                    <input
                      type="date"
                      value={taskForm.dueDate}
                      onChange={(e) => setTaskForm({ ...taskForm, dueDate: e.target.value })}
                      className="rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                    />
                  </div>
                  {isTaskMgr && (
                    <select
                      value={taskForm.assignedToId}
                      onChange={(e) => setTaskForm({ ...taskForm, assignedToId: e.target.value })}
                      className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                    >
                      <option value="">Unassigned</option>
                      {employees.map((emp) => (
                        <option key={emp.id} value={emp.id}>
                          {emp.name} ({emp.departmentCode} · {emp.position})
                        </option>
                      ))}
                    </select>
                  )}
                  <textarea
                    rows={2}
                    placeholder="Description (optional)"
                    value={taskForm.description}
                    onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })}
                    className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                  />
                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setModalOpen(false)}
                      className="rounded-xl px-4 py-2 text-sm text-gray-500 hover:bg-gray-100"
                    >
                      Cancel
                    </button>
                    <button className="rounded-xl bg-gray-900 px-5 py-2 text-sm font-bold text-white dark:bg-white dark:text-gray-900">
                      Create Task
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {loading ? (
            <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center text-sm text-gray-400 dark:border-gray-800 dark:bg-gray-900">
              Loading tasks...
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
              {COLUMNS.map((col) => {
                const colTasks = tasks.filter((t) => t.status === col.id);

                return (
                  <div
                    key={col.id}
                    className="flex flex-col rounded-2xl bg-gray-100/50 p-4 dark:bg-gray-900/50"
                  >
                    <div className="mb-4 flex items-center justify-between px-1">
                      <h2 className="text-sm font-semibold text-gray-900 dark:text-white">
                        {col.title}
                      </h2>
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-gray-200 text-[10px] font-bold text-gray-600 dark:bg-gray-800 dark:text-gray-400">
                        {colTasks.length}
                      </span>
                    </div>

                    <div className="flex flex-1 flex-col gap-3">
                      {colTasks.map((task) => {
                        const editable = user ? canUpdateTask(user, task) : false;

                        return (
                          <div
                            key={task.id}
                            className="group relative rounded-xl border border-gray-200 bg-white p-4 shadow-sm transition hover:border-gray-300 hover:shadow dark:border-gray-800 dark:bg-gray-950 dark:hover:border-gray-700"
                          >
                            <div className="mb-1 flex items-center justify-between gap-2">
                              <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-bold text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                                {task.departmentCode}
                              </span>
                              <span className="text-[10px] font-semibold text-gray-400">
                                {task.priority}
                              </span>
                            </div>
                            <h3 className="mb-2 line-clamp-2 text-sm font-medium text-gray-900 dark:text-white">
                              {task.title}
                            </h3>

                            {task.project && (
                              <Link
                                href={`/projects/${task.project.id}`}
                                className="mb-3 block truncate text-xs text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200"
                              >
                                {task.project.title}
                              </Link>
                            )}

                            <div className="mt-1 flex items-center justify-between border-t border-gray-100 pt-3 dark:border-gray-800/50">
                              <div className="flex flex-wrap gap-1.5">
                                {editable &&
                                  (() => {
                                    const canVerify = user ? canVerifyTaskCompletion(user, task) : false;
                                    const options: TaskStatus[] = [];
                                    if (col.id === "TODO") {
                                      options.push("IN_PROGRESS");
                                      if (canVerify) options.push("COMPLETED");
                                    } else if (col.id === "IN_PROGRESS") {
                                      options.push("REVIEW");
                                      if (canVerify) options.push("COMPLETED");
                                    } else if (col.id === "REVIEW") {
                                      if (canVerify) options.push("COMPLETED", "IN_PROGRESS");
                                    } else if (col.id === "COMPLETED" && canVerify) {
                                      options.push("IN_PROGRESS", "TODO");
                                    }

                                    if (col.id === "REVIEW" && !canVerify) {
                                      return (
                                        <span className="text-[10px] font-semibold text-amber-600">
                                          Awaiting Manager Approval
                                        </span>
                                      );
                                    }

                                    return options.map((statusId) => {
                                      const label =
                                        statusId === "IN_PROGRESS" && col.id === "REVIEW"
                                          ? "Request Changes"
                                          : statusId === "REVIEW"
                                            ? "Submit for Review"
                                            : statusId === "COMPLETED"
                                              ? "Verify & Approve"
                                              : COLUMNS.find((c) => c.id === statusId)?.title ?? statusId;
                                      return (
                                        <button
                                          key={statusId}
                                          onClick={() => moveTask(task.id, statusId)}
                                          className="rounded-md border border-gray-200 px-2 py-0.5 text-[10px] font-semibold text-gray-600 transition-all hover:bg-gray-50 active:scale-95 dark:border-gray-800 dark:text-gray-400 dark:hover:bg-gray-900"
                                        >
                                          {label}
                                        </button>
                                      );
                                    });
                                  })()}
                              </div>

                              {task.assignedTo && (
                                <div className="flex items-center gap-2 pr-1">
                                  <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gray-900 text-[9px] font-bold text-white dark:bg-gray-800">
                                    {task.assignedTo.name.charAt(0)}
                                  </div>
                                  <span className="max-w-[100px] truncate text-[10px] font-medium text-gray-500 dark:text-gray-400">
                                    {task.assignedTo.name}
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </main>
      </div>
    </ProtectedRoute>
  );
}
