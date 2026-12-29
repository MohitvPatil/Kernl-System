"use client";

import { useState } from "react";
import Link from "next/link";
import type { Priority, PublicUser, TaskStatus } from "@/lib/org-types";
import { ROLE_META } from "@/lib/rbac";
import toast from "react-hot-toast";
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  FolderKanban,
  LifeBuoy,
  MessageSquare,
  Play,
  Send,
  ShieldAlert,
  UserCircle2,
} from "lucide-react";
import type {
  DashboardAnnouncement,
  DashboardDomainMetrics,
  DashboardProject,
  DashboardTask,
  DashboardTeam,
} from "./types";
import {
  getWidgetLayout,
  type RuntimeDashboardMeta,
} from "@/components/dashboard/DashboardCustomizer";

interface DeveloperDashboardProps {
  user: PublicUser;
  projects: DashboardProject[];
  tasks: DashboardTask[];
  teams: DashboardTeam[];
  announcements: DashboardAnnouncement[];
  domainMetrics: DashboardDomainMetrics;
  runtime?: RuntimeDashboardMeta | null;
  onRefresh: () => Promise<void>;
}

const PRIORITY_BADGE: Record<Priority, string> = {
  URGENT: "bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300",
  HIGH: "bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300",
  MEDIUM: "bg-sky-100 text-sky-800 dark:bg-sky-950/70 dark:text-sky-300",
  LOW: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300",
};

export default function DeveloperDashboard({
  user,
  projects,
  tasks,
  teams,
  announcements,
  domainMetrics,
  runtime,
  onRefresh,
}: DeveloperDashboardProps) {
  const statLayout = getWidgetLayout(runtime, "stat-summary", 1);
  const taskLayout = getWidgetLayout(runtime, "task-verification", 2);
  const roleMeta = ROLE_META[user.systemRole];
  const isIntern = user.systemRole === "INTERN";
  const isSenior = user.systemRole === "SENIOR";
  const [busyTaskId, setBusyTaskId] = useState<string | null>(null);

  const myTasks = tasks.filter((t) => t.assignedToId === user.id);
  const myProjects = projects.filter((p) => p.members.some((m) => m.user?.id === user.id));
  const myTeam = teams.find(
    (t) =>
      t.departmentCode === user.departmentCode &&
      (t.lead?.id === user.id || t.members.some((m) => m.id === user.id))
  );

  const todoTasks = myTasks.filter((t) => t.status === "TODO");
  const inProgressTasks = myTasks.filter((t) => t.status === "IN_PROGRESS");
  const inReviewTasks = myTasks.filter((t) => t.status === "REVIEW");
  const completedTasks = myTasks.filter((t) => t.status === "COMPLETED");

  const updateOwnStatus = async (
    taskId: string,
    status: Exclude<TaskStatus, "COMPLETED">,
    successMessage: string
  ) => {
    setBusyTaskId(taskId);
    try {
      const res = await fetch(`/api/tasks/${taskId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Update failed");
      toast.success(successMessage);
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update task");
    } finally {
      setBusyTaskId(null);
    }
  };

  return (
    <div className="flex flex-col gap-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-gray-200 pb-6 md:flex-row md:items-center dark:border-gray-800">
        <div>
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-white ${
                isIntern ? "bg-orange-600" : isSenior ? "bg-emerald-600" : "bg-sky-600"
              }`}
            >
              {isIntern
                ? `Intern / Trainee Workspace · ${user.departmentCode}`
                : isSenior
                  ? `Senior Specialist Workspace · ${user.departmentCode}`
                  : `Employee & Developer Workspace · ${user.departmentCode}`}
            </span>
            <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-[11px] font-semibold text-gray-700 dark:bg-gray-800 dark:text-gray-300">
              {user.position} ({roleMeta.label})
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900 md:text-3xl dark:text-white">
            Hi, {user.name}
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            {isIntern
              ? "View your assigned training projects, submit work for review, and access attendance & leave requests."
              : "Execute assigned work, submit completed items for Manager verification, and manage your Employee Portal."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/portal"
            className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3.5 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-200"
          >
            <UserCircle2 size={14} /> Employee Portal
          </Link>
          <Link
            href="/chat"
            className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3.5 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-200"
          >
            <MessageSquare size={14} /> Team Chat
          </Link>
          <Link
            href="/tasks"
            className="inline-flex items-center gap-2 rounded-lg bg-gray-900 px-4 py-2 text-xs font-semibold text-white hover:bg-gray-800 dark:bg-white dark:text-gray-900"
          >
            <FolderKanban size={14} /> My Tasks
          </Link>
        </div>
      </div>

      {/* Personal Execution KPIs */}
      {statLayout.visible && (
        <div style={{ order: statLayout.order }} className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs dark:border-gray-800 dark:bg-gray-900">
          <span className="text-xs font-medium text-gray-500">Assigned To Do</span>
          <div className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">{todoTasks.length}</div>
          <p className="mt-1 text-xs text-gray-500">Ready to start</p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs dark:border-gray-800 dark:bg-gray-900">
          <span className="text-xs font-medium text-gray-500">In Progress</span>
          <div className="mt-2 text-2xl font-bold text-sky-600">{inProgressTasks.length}</div>
          <p className="mt-1 text-xs text-gray-500">Active sprint work</p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs dark:border-gray-800 dark:bg-gray-900">
          <span className="text-xs font-medium text-gray-500">In Manager Review</span>
          <div className="mt-2 text-2xl font-bold text-amber-600">{inReviewTasks.length}</div>
          <p className="mt-1 text-xs text-gray-500">Awaiting verification</p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs dark:border-gray-800 dark:bg-gray-900">
          <span className="text-xs font-medium text-gray-500">Verified Completed</span>
          <div className="mt-2 text-2xl font-bold text-emerald-600">{completedTasks.length}</div>
          <p className="mt-1 text-xs text-gray-500">
            Today: {domainMetrics.personal?.myTodayAttendance?.status ?? "Not Clocked In"}
          </p>
        </div>
      </div>
      )}

      {/* Main Queue + Pod/Portal */}
      {taskLayout.visible && (
        <div style={{ order: taskLayout.order }} className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs lg:col-span-8 dark:border-gray-800 dark:bg-gray-900">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-gray-900 dark:text-white">
                My Assigned Tasks
              </h2>
              <p className="text-xs text-gray-500">
                Submit completed work for Manager verification — managers approve final completion
              </p>
            </div>
            <Link href="/tasks" className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline">
              Open Kanban <ArrowRight size={13} />
            </Link>
          </div>

          <div className="space-y-3">
            {myTasks.map((task) => (
              <div
                key={task.id}
                className="flex flex-col justify-between gap-3 rounded-lg border border-gray-200 p-4 sm:flex-row sm:items-center dark:border-gray-800"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${PRIORITY_BADGE[task.priority]}`}>
                      {task.priority}
                    </span>
                    <span className="truncate text-sm font-semibold text-gray-900 dark:text-white">
                      {task.title}
                    </span>
                  </div>
                  <p className="mt-1 flex flex-wrap items-center gap-3 text-xs text-gray-500">
                    <span>{task.project?.title ?? user.departmentCode}</span>
                    {task.dueDate && (
                      <span className="inline-flex items-center gap-1">
                        <Clock size={11} /> Due {new Date(task.dueDate).toLocaleDateString()}
                      </span>
                    )}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {task.status === "TODO" && (
                    <button
                      disabled={busyTaskId === task.id}
                      onClick={() => updateOwnStatus(task.id, "IN_PROGRESS", "Moved task to In Progress")}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-700 disabled:opacity-50"
                    >
                      <Play size={12} /> Start Work
                    </button>
                  )}
                  {task.status === "IN_PROGRESS" && (
                    <button
                      disabled={busyTaskId === task.id}
                      onClick={() => updateOwnStatus(task.id, "REVIEW", "Submitted to Manager Verification Queue")}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
                    >
                      <Send size={12} /> Submit for Review
                    </button>
                  )}
                  {task.status === "REVIEW" && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                      <Clock size={12} /> Awaiting Manager Approval
                    </span>
                  )}
                  {task.status === "COMPLETED" && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                      <CheckCircle2 size={12} /> Verified by Manager
                    </span>
                  )}
                </div>
              </div>
            ))}

            {myTasks.length === 0 && (
              <div className="rounded-lg border border-dashed border-gray-200 p-8 text-center text-xs text-gray-500 dark:border-gray-800">
                No tasks currently assigned to you.
              </div>
            )}
          </div>
        </div>

        <div className="space-y-6 lg:col-span-4">
          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs dark:border-gray-800 dark:bg-gray-900">
            <h2 className="mb-3 text-sm font-semibold text-gray-900 dark:text-white">
              My Active Pod & Projects
            </h2>
            {myTeam ? (
              <div className="rounded-lg border border-gray-200 p-3.5 dark:border-gray-800">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-indigo-600">{myTeam.code}</span>
                  <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                    {myTeam.status}
                  </span>
                </div>
                <p className="mt-1 text-sm font-semibold text-gray-900 dark:text-white">{myTeam.name}</p>
                <p className="mt-1 text-xs text-gray-500">Lead: {myTeam.lead?.name ?? "Manager"} · {myTeam.sprintCadence}</p>
              </div>
            ) : (
              <p className="text-xs text-gray-500">Currently unassigned (`teamStatus: null`).</p>
            )}

            <div className="mt-3 space-y-2">
              {myProjects.map((p) => (
                <Link
                  key={p.id}
                  href={`/projects/${p.id}`}
                  className="flex items-center justify-between rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-800 hover:bg-gray-50 dark:border-gray-800 dark:text-gray-200"
                >
                  <span className="truncate">{p.title}</span>
                  <span className="text-gray-400">{p.progress}%</span>
                </Link>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs dark:border-gray-800 dark:bg-gray-900">
            <h2 className="mb-3 text-sm font-semibold text-gray-900 dark:text-white">
              Self-Service & Support
            </h2>
            <div className="grid grid-cols-1 gap-2">
              <Link href="/portal" className="flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 dark:border-gray-800 dark:text-gray-300">
                <Calendar size={14} className="text-indigo-500" /> Attendance, Payslips & Leaves
              </Link>
              <Link href="/approvals" className="flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 dark:border-gray-800 dark:text-gray-300">
                <LifeBuoy size={14} className="text-sky-500" /> Submit Expense / Approval
              </Link>
              <Link href="/admin-ops" className="flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 dark:border-gray-800 dark:text-gray-300">
                <ShieldAlert size={14} className="text-rose-500" /> Raise IT / Facilities Ticket
              </Link>
            </div>
          </div>

          {announcements.length > 0 && (
            <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs dark:border-gray-800 dark:bg-gray-900">
              <h2 className="mb-3 text-sm font-semibold text-gray-900 dark:text-white">Notices</h2>
              <div className="space-y-2">
                {announcements.slice(0, 2).map((a) => (
                  <div key={a.id} className="rounded-lg border border-gray-200 p-3 dark:border-gray-800">
                    <p className="text-xs font-semibold text-gray-900 dark:text-white">{a.title}</p>
                    <p className="mt-1 text-xs text-gray-600 dark:text-gray-300">{a.body}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
      )}
    </div>
  );
}
