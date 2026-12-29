"use client";

import { useState } from "react";
import Link from "next/link";
import type { ApprovalRequestRecord, Priority, PublicUser, TaskStatus } from "@/lib/org-types";
import { ROLE_META, canVerifyTaskCompletion } from "@/lib/rbac";
import toast from "react-hot-toast";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileCheck2,
  FolderKanban,
  RotateCcw,
  UserCheck,
  Users,
} from "lucide-react";
import type {
  DashboardAnnouncement,
  DashboardProject,
  DashboardStaffSummary,
  DashboardTask,
  DashboardTeam,
} from "./types";
import {
  getWidgetLayout,
  type RuntimeDashboardMeta,
} from "@/components/dashboard/DashboardCustomizer";

interface ManagerDashboardProps {
  user: PublicUser;
  projects: DashboardProject[];
  tasks: DashboardTask[];
  teams: DashboardTeam[];
  employees: DashboardStaffSummary[];
  approvals: ApprovalRequestRecord[];
  announcements: DashboardAnnouncement[];
  runtime?: RuntimeDashboardMeta | null;
  onRefresh: () => Promise<void>;
}

const PRIORITY_BADGE: Record<Priority, string> = {
  URGENT: "bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300",
  HIGH: "bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300",
  MEDIUM: "bg-sky-100 text-sky-800 dark:bg-sky-950/70 dark:text-sky-300",
  LOW: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300",
};

export default function ManagerDashboard({
  user,
  projects,
  tasks,
  teams,
  employees,
  approvals,
  announcements,
  runtime,
  onRefresh,
}: ManagerDashboardProps) {
  const statLayout = getWidgetLayout(runtime, "stat-summary", 1);
  const taskLayout = getWidgetLayout(runtime, "task-verification", 2);
  const dept = user.departmentCode;
  const roleMeta = ROLE_META[user.systemRole];
  const isTeamLead = user.systemRole === "TEAM_LEAD";
  const canVerifyComplete = canVerifyTaskCompletion(user, { departmentCode: dept });
  const [busyTaskId, setBusyTaskId] = useState<string | null>(null);

  const deptProjects = projects.filter((p) => p.departmentCode === dept);
  const deptTasks = tasks.filter(
    (t) => t.departmentCode === dept || t.project?.departmentCode === dept
  );
  const deptTeams = teams.filter((t) => t.departmentCode === dept);
  const deptStaff = employees.filter((e) => e.departmentCode === dept);
  const benchStaff = deptStaff.filter((e) => !e.teamStatus);

  const reviewQueue = deptTasks.filter((t) => t.status === "REVIEW");
  const activeExecutionTasks = deptTasks.filter(
    (t) => t.status === "TODO" || t.status === "IN_PROGRESS"
  );
  const urgentTasksCount = activeExecutionTasks.filter(
    (t) => t.priority === "URGENT" || t.priority === "HIGH"
  ).length;

  const updateTask = async (
    taskId: string,
    payload: {
      status?: TaskStatus;
      priority?: Priority;
      assignedToId?: string | null;
    },
    successMessage: string
  ) => {
    setBusyTaskId(taskId);
    try {
      const res = await fetch(`/api/tasks/${taskId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Update failed");
      toast.success(successMessage);
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Action failed");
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
            <span className="rounded-full bg-indigo-600 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-white">
              {isTeamLead ? `Team Leader Workspace · ${dept}` : `Management & Verification · ${dept}`}
            </span>
            <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-[11px] font-semibold text-gray-700 dark:bg-gray-800 dark:text-gray-300">
              {roleMeta.label} · {user.position}
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900 md:text-3xl dark:text-white">
            {isTeamLead ? "Squad Supervision & Task Distribution" : "Team Delivery & Verification Desk"}
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            {isTeamLead
              ? "Distribute daily squad tasks, track WIP blockers, and review work before manager sign-off."
              : "Assign staff, prioritize urgent work, handle department approvals, and verify completed submissions."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/approvals"
            className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3.5 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-200"
          >
            <FileCheck2 size={14} /> Approvals ({approvals.filter((a) => ["SUBMITTED", "UNDER_REVIEW"].includes(a.status)).length})
          </Link>
          <Link
            href="/hr"
            className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3.5 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-200"
          >
            <Users size={14} /> Staffing & Leaves
          </Link>
          <Link
            href="/tasks"
            className="inline-flex items-center gap-2 rounded-lg bg-gray-900 px-4 py-2 text-xs font-semibold text-white hover:bg-gray-800 dark:bg-white dark:text-gray-900"
          >
            <ClipboardCheck size={14} /> Kanban Board
          </Link>
        </div>
      </div>

      {/* KPIs */}
      {statLayout.visible && (
        <div
          style={{ order: statLayout.order }}
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
        >
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs dark:border-gray-800 dark:bg-gray-900">
          <div className="flex items-center justify-between text-xs font-medium text-gray-500 dark:text-gray-400">
            <span>Verification Queue</span>
            <ClipboardCheck size={15} className="text-amber-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">{reviewQueue.length}</div>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">Submissions awaiting sign-off</p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs dark:border-gray-800 dark:bg-gray-900">
          <div className="flex items-center justify-between text-xs font-medium text-gray-500 dark:text-gray-400">
            <span>Urgent / High Tasks</span>
            <AlertCircle size={15} className="text-rose-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">{urgentTasksCount}</div>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">Out of {activeExecutionTasks.length} active WIP tasks</p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs dark:border-gray-800 dark:bg-gray-900">
          <div className="flex items-center justify-between text-xs font-medium text-gray-500 dark:text-gray-400">
            <span>{dept} Active Projects</span>
            <FolderKanban size={15} className="text-indigo-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">
            {deptProjects.filter((p) => p.state !== "COMPLETED").length}
          </div>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">Across {deptTeams.length} teams</p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs dark:border-gray-800 dark:bg-gray-900">
          <div className="flex items-center justify-between text-xs font-medium text-gray-500 dark:text-gray-400">
            <span>Department Bench</span>
            <UserCheck size={15} className="text-emerald-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">{benchStaff.length}</div>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{deptStaff.length} total dept members</p>
        </div>
      </div>
      )}

      {/* Verification Queue + Task Assignment */}
      {taskLayout.visible && (
        <div style={{ order: taskLayout.order }} className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-amber-200 bg-white p-5 shadow-xs lg:col-span-5 dark:border-amber-900/50 dark:bg-gray-900">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-gray-900 dark:text-white">
                {canVerifyComplete ? "Verification & Approval Queue" : "Peer Review Submissions"}
              </h2>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {canVerifyComplete
                  ? "Verify developer work before marking tasks Completed"
                  : "Request changes or escalate for final Manager approval"}
              </p>
            </div>
            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
              {reviewQueue.length}
            </span>
          </div>

          <div className="space-y-3">
            {reviewQueue.map((task) => (
              <div key={task.id} className="rounded-lg border border-gray-200 p-3.5 dark:border-gray-800">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-gray-900 dark:text-white">{task.title}</p>
                    <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                      {task.project?.title ?? dept} · Submitted by{" "}
                      <span className="font-medium text-gray-700 dark:text-gray-200">
                        {task.assignedTo?.name ?? "Unassigned"}
                      </span>
                    </p>
                  </div>
                  <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${PRIORITY_BADGE[task.priority]}`}>
                    {task.priority}
                  </span>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {canVerifyComplete && (
                    <button
                      disabled={busyTaskId === task.id}
                      onClick={() =>
                        updateTask(task.id, { status: "COMPLETED" }, "Task verified and approved as Completed")
                      }
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                    >
                      <CheckCircle2 size={13} /> Approve Complete
                    </button>
                  )}
                  <button
                    disabled={busyTaskId === task.id}
                    onClick={() =>
                      updateTask(task.id, { status: "IN_PROGRESS" }, "Task returned to developer for changes")
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:text-gray-300"
                  >
                    <RotateCcw size={13} /> Request Changes
                  </button>
                </div>
              </div>
            ))}
            {reviewQueue.length === 0 && (
              <div className="rounded-lg border border-dashed border-gray-200 p-6 text-center text-xs text-gray-500 dark:border-gray-800">
                No tasks currently awaiting verification.
              </div>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs lg:col-span-7 dark:border-gray-800 dark:bg-gray-900">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-gray-900 dark:text-white">
                Assign Staff & Prioritize Work ({dept})
              </h2>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Reassign owners, mark urgent blockers, or monitor deadlines
              </p>
            </div>
            <Link href="/tasks" className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline">
              Open Full Board <ArrowRight size={13} />
            </Link>
          </div>

          <div className="space-y-3">
            {activeExecutionTasks.slice(0, 6).map((task) => (
              <div
                key={task.id}
                className="flex flex-col justify-between gap-3 rounded-lg border border-gray-200 p-3.5 sm:flex-row sm:items-center dark:border-gray-800"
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
                  <p className="mt-1 flex items-center gap-2 text-xs text-gray-500">
                    <span>{task.project?.title ?? dept}</span>
                    {task.dueDate && (
                      <span className="inline-flex items-center gap-1">
                        <Clock size={11} /> {new Date(task.dueDate).toLocaleDateString()}
                      </span>
                    )}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label={`Assign ${task.title}`}
                    disabled={busyTaskId === task.id}
                    value={task.assignedToId ?? ""}
                    onChange={(e) =>
                      updateTask(task.id, { assignedToId: e.target.value || null }, "Task assignee updated")
                    }
                    className="rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs text-gray-800 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-200"
                  >
                    <option value="">Unassigned</option>
                    {deptStaff.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} ({m.position})
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label={`Priority ${task.title}`}
                    disabled={busyTaskId === task.id}
                    value={task.priority}
                    onChange={(e) =>
                      updateTask(task.id, { priority: e.target.value as Priority }, `Priority set to ${e.target.value}`)
                    }
                    className="rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-xs font-semibold text-gray-800 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-200"
                  >
                    <option value="LOW">LOW</option>
                    <option value="MEDIUM">MEDIUM</option>
                    <option value="HIGH">HIGH</option>
                    <option value="URGENT">URGENT</option>
                  </select>

                  {canVerifyComplete && (
                    <button
                      disabled={busyTaskId === task.id}
                      onClick={() => updateTask(task.id, { status: "COMPLETED" }, "Task completed by Manager")}
                      className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300"
                    >
                      Complete
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      )}

      {/* Notices */}
      {announcements.length > 0 && (
        <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
          <h2 className="mb-3 text-sm font-semibold text-gray-900 dark:text-white">
            Department & Company Notices
          </h2>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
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
  );
}
