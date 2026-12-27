"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import Navbar from "@/components/ui/Navbar";
import useAuth from "@/hooks/useAuth";
import { canUpdateTask } from "@/lib/rbac";
import toast from "react-hot-toast";

type TaskStatus = "TODO" | "IN_PROGRESS" | "REVIEW" | "COMPLETED";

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
  { id: "TODO", title: "To Do" },
  { id: "IN_PROGRESS", title: "In Progress" },
  { id: "REVIEW", title: "Review" },
  { id: "COMPLETED", title: "Completed" },
];

export default function TasksPage() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [loading, setLoading] = useState(true);

  const loadTasks = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/tasks");
      if (res.ok) setTasks(await res.json());
    } finally {
      setLoading(false);
    }
  }, []);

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
          </div>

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
                                    const options: TaskStatus[] = [];
                                    if (col.id === "TODO") options.push("IN_PROGRESS");
                                    else if (col.id === "IN_PROGRESS") options.push("REVIEW");
                                    else if (col.id === "REVIEW") options.push("COMPLETED");
                                    else if (col.id === "COMPLETED")
                                      options.push("IN_PROGRESS", "REVIEW");

                                    return options.map((statusId) => {
                                      const targetCol = COLUMNS.find((c) => c.id === statusId);
                                      if (!targetCol) return null;
                                      return (
                                        <button
                                          key={statusId}
                                          onClick={() => moveTask(task.id, statusId)}
                                          className="rounded-md border border-gray-200 px-2 py-0.5 text-[10px] font-semibold text-gray-600 transition-all hover:bg-gray-50 active:scale-95 dark:border-gray-800 dark:text-gray-400 dark:hover:bg-gray-900"
                                        >
                                          {targetCol.title}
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
