"use client";

import { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import ProjectModal, {
  ProjectFormData,
  ProjectHealth,
  ProjectState,
} from "@/components/projects/ProjectModal";
import TaskModal, { TaskFormData } from "@/components/projects/TaskModal";
import ManageEmployeesModal from "@/components/projects/ManageEmployeesModal";
import Navbar from "@/components/ui/Navbar";
import useAuth from "@/hooks/useAuth";
import {
  canManageProject,
  canManageTeamTasks,
  canUpdateTask,
  canVerifyTaskCompletion,
} from "@/lib/rbac";
import toast from "react-hot-toast";
import {
  CalendarDays,
  Clock,
  Users,
  ChevronLeft,
  CheckCircle2,
  Circle,
  MessageSquare,
  Plus,
} from "lucide-react";

interface ProjectDetailResponse {
  id: string;
  title: string;
  description: string | null;
  departmentCode: string;
  assignedAt: string;
  deadline: string | null;
  completedAt: string | null;
  state: ProjectState;
  health: ProjectHealth;
  progress: number;
  ownerId: string;
  financeSummary?: {
    contractValue: number;
    collectedRevenue: number;
    pendingReceivables: number;
    approvedExpenses: number;
    netMargin: number;
    invoiceCount: number;
  } | null;
  members: Array<{
    id: string;
    userId: string;
    role: string;
    position: string | null;
    user: {
      id: string;
      name: string;
      email: string;
      employeeId?: string;
      departmentCode?: string;
      position?: string;
    } | null;
  }>;
  tasks: Array<{
    id: string;
    title: string;
    description: string | null;
    status: string;
    priority: string;
    dueDate: string | null;
    assignedToId: string | null;
    createdById: string;
    departmentCode: string;
    assignedTo: { id: string; name: string } | null;
    comments: Array<{
      id: string;
      body: string;
      createdAt: string;
      user: { id: string; name: string } | null;
    }>;
  }>;
}

const fmt = (iso: string | null) =>
  iso
    ? new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric" }).format(
        new Date(iso)
      )
    : "—";

const toInputDate = (iso: string | null) => (iso ? iso.slice(0, 10) : "");

export default function ProjectDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { user } = useAuth();

  const [project, setProject] = useState<ProjectDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [newComment, setNewComment] = useState("");
  const [modal, setModal] = useState(false);
  const [taskModal, setTaskModal] = useState(false);
  const [employeesModal, setEmployeesModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [taskFilter, setTaskFilter] = useState<"ALL" | "COMPLETED" | "ON_IT" | "SCHEDULED">("ALL");

  const loadProject = useCallback(async () => {
    try {
      const res = await fetch(`/api/projects/${id}`);
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.message || "Unable to load project");
        setProject(null);
      } else {
        setProject(data);
        setErrorMsg(null);
      }
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadProject();
  }, [loadProject]);

  const canManage = user && project ? canManageProject(user, project) : false;
  const canCreateTask = user ? user.systemRole !== "INTERN" : false;
  const canAssignTask = user && project ? canManageTeamTasks(user, project.departmentCode) : false;

  const toggleTask = async (taskId: string, currentStatus: string) => {
    const canVerify = user && project ? canVerifyTaskCompletion(user, { departmentCode: project.departmentCode }) : false;
    const nextStatus = canVerify
      ? currentStatus === "COMPLETED"
        ? "TODO"
        : "COMPLETED"
      : currentStatus === "TODO"
        ? "IN_PROGRESS"
        : "REVIEW";
    const res = await fetch(`/api/tasks/${taskId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (!res.ok) {
      const err = await res.json();
      toast.error(err.message || "Cannot update task");
      return;
    }
    toast.success(
      nextStatus === "REVIEW"
        ? "Submitted to Manager Verification Queue"
        : nextStatus === "COMPLETED"
          ? "Task verified and completed"
          : "Task updated"
    );
    await loadProject();
  };

  const addComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim() || !project?.tasks[0]) return;
    const taskId = project.tasks[0].id;
    const res = await fetch(`/api/tasks/${taskId}/comments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ body: newComment.trim() }),
    });
    if (!res.ok) {
      const err = await res.json();
      toast.error(err.message || "Could not post update");
      return;
    }
    setNewComment("");
    await loadProject();
  };

  const handleSave = async (data: ProjectFormData) => {
    const res = await fetch(`/api/projects/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const body = await res.json();
    if (!res.ok) {
      toast.error(body.message || "Update failed");
      return;
    }
    toast.success("Project updated");
    setModal(false);
    await loadProject();
  };

  const handleUpdateMember = async (
    userId: string,
    data: { role: string; position: string }
  ) => {
    const res = await fetch(`/api/projects/${id}/members`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, ...data }),
    });
    if (!res.ok) {
      const err = await res.json();
      toast.error(err.message || "Failed to update member");
      return;
    }
    toast.success("Team assignment updated");
    await loadProject();
  };

  const handleRemoveMember = async (userId: string) => {
    const res = await fetch(`/api/projects/${id}/members?userId=${encodeURIComponent(userId)}`, {
      method: "DELETE",
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.message || "Failed to remove member");
      return;
    }
    toast.success("Removed from team (employee teamStatus reset to null)");
    await loadProject();
  };

  const handleSaveTask = async (data: TaskFormData) => {
    const res = await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...data,
        projectId: id,
        dueDate: data.dueDate ? new Date(data.dueDate).toISOString() : null,
      }),
    });
    const body = await res.json();
    if (!res.ok) {
      toast.error(body.message || "Failed to create task");
      return;
    }
    toast.success("Task created");
    setTaskModal(false);
    await loadProject();
  };

  const handleDeleteConfirm = async () => {
    const res = await fetch(`/api/projects/${id}`, { method: "DELETE" });
    if (!res.ok) {
      const err = await res.json();
      toast.error(err.message || "Failed to delete project");
      return;
    }
    toast.success("Project deleted");
    router.push("/dashboard");
  };

  const allComments =
    project?.tasks.flatMap((t) =>
      t.comments.map((c) => ({ ...c, taskTitle: t.title }))
    ) ?? [];

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-gray-50 transition-colors dark:bg-gray-950">
        <Navbar />

        {loading ? (
          <main className="mx-auto max-w-5xl px-4 py-12 text-center text-sm text-gray-500">
            Loading project...
          </main>
        ) : errorMsg || !project ? (
          <main className="mx-auto max-w-3xl px-4 py-16 text-center">
            <div className="rounded-2xl border border-red-200 bg-white p-8 dark:border-red-900/40 dark:bg-gray-900">
              <p className="font-semibold text-red-600">{errorMsg || "Project not found"}</p>
              <Link href="/projects" className="mt-4 inline-block text-sm text-blue-600 underline">
                Back to Projects
              </Link>
            </div>
          </main>
        ) : (
          <>
            {modal && (
              <ProjectModal
                initial={{
                  title: project.title,
                  description: project.description ?? "",
                  departmentCode: project.departmentCode,
                  assignedAt: toInputDate(project.assignedAt),
                  deadline: toInputDate(project.deadline),
                  state: project.state,
                  health: project.health,
                }}
                onSave={handleSave}
                onClose={() => setModal(false)}
              />
            )}
            {taskModal && (
              <TaskModal
                canAssign={canAssignTask}
                onSave={handleSaveTask}
                onClose={() => setTaskModal(false)}
              />
            )}
            {employeesModal && (
              <ManageEmployeesModal
                projectId={project.id}
                members={project.members}
                onUpdateMember={handleUpdateMember}
                onAddMember={handleUpdateMember}
                onRemoveMember={handleRemoveMember}
                onClose={() => setEmployeesModal(false)}
              />
            )}

            {showDeleteConfirm && (
              <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
                <div className="w-full max-w-sm rounded-2xl border border-gray-200 bg-white p-6 shadow-2xl dark:border-gray-800 dark:bg-gray-950">
                  <h2 className="mb-2 text-lg font-bold text-gray-900 dark:text-white">
                    Delete Project
                  </h2>
                  <p className="mb-6 text-sm text-gray-600 dark:text-gray-400">
                    Delete <span className="font-semibold">{project.title}</span>?
                  </p>
                  <div className="flex justify-end gap-3">
                    <button
                      onClick={() => setShowDeleteConfirm(false)}
                      className="rounded-lg px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 dark:text-gray-300"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleDeleteConfirm}
                      className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            )}

            <main className="mx-auto max-w-5xl px-4 py-8 md:px-8">
              <Link
                href="/projects"
                className="mb-6 inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-900"
              >
                <ChevronLeft size={16} />
                Back to Projects
              </Link>

              <div className="mb-8 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm transition-colors dark:border-gray-800 dark:bg-gray-900 sm:p-8">
                <div className="flex flex-col items-start justify-between gap-4 sm:flex-row">
                  <div>
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="rounded bg-gray-100 px-2 py-0.5 text-xs font-bold text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                        {project.departmentCode}
                      </span>
                      <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
                        {project.title}
                      </h1>
                      <span className="rounded-md bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">
                        {project.state === "COMPLETED" ? "Done" : project.health}
                      </span>
                    </div>
                    <p className="mt-2 max-w-2xl text-sm text-gray-600 dark:text-gray-400">
                      {project.description}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/chat?roomType=PROJECT&projectId=${project.id}`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-800 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                    >
                      <MessageSquare size={13} />
                      Team Chat
                    </Link>
                    {canManage && (
                      <>
                        <button
                          onClick={() => setModal(true)}
                          className="rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300"
                        >
                          Edit Project
                        </button>
                        <button
                          onClick={() => setShowDeleteConfirm(true)}
                          className="rounded-lg border border-red-100 bg-white px-4 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50 dark:border-red-900/30 dark:bg-red-900/20"
                        >
                          Delete
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <div className="mt-8 grid grid-cols-2 gap-6 border-t border-gray-100 pt-6 dark:border-gray-800 sm:grid-cols-4">
                  <div>
                    <p className="flex items-center gap-1.5 text-xs font-medium text-gray-500">
                      <Clock size={14} /> Start Date
                    </p>
                    <p className="mt-1.5 text-sm font-semibold text-gray-900 dark:text-white">
                      {fmt(project.assignedAt)}
                    </p>
                  </div>
                  <div>
                    <p className="flex items-center gap-1.5 text-xs font-medium text-gray-500">
                      <CalendarDays size={14} /> Deadline
                    </p>
                    <p className="mt-1.5 text-sm font-semibold text-gray-900 dark:text-white">
                      {fmt(project.deadline)}
                    </p>
                  </div>
                  <div>
                    <p className="flex items-center gap-1.5 text-xs font-medium text-gray-500">
                      <Users size={14} /> Team Size
                    </p>
                    <p className="mt-1.5 text-sm font-semibold text-gray-900 dark:text-white">
                      {project.members.length} employees
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-gray-500">Progress</p>
                    <div className="mt-2 flex items-center gap-3">
                      <div className="h-2 w-full flex-1 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                        <div
                          className="h-full rounded-full bg-gray-800 dark:bg-gray-200"
                          style={{ width: `${project.progress}%` }}
                        />
                      </div>
                      <span className="text-sm font-semibold text-gray-900 dark:text-white">
                        {project.progress}%
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
                <div className="space-y-8 lg:col-span-2">
                  <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
                    <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex items-center gap-3">
                        <h2 className="text-base font-semibold text-gray-900 dark:text-white">
                          Project Tasks
                        </h2>
                        <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-600 dark:bg-gray-800 dark:text-gray-400">
                          {project.tasks.filter((t) => t.status === "COMPLETED").length} /{" "}
                          {project.tasks.length} Done
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {[
                          { id: "ALL", label: `All (${project.tasks.length})` },
                          {
                            id: "COMPLETED",
                            label: `Completed (${project.tasks.filter((t) => t.status === "COMPLETED").length})`,
                          },
                          {
                            id: "ON_IT",
                            label: `On It (${project.tasks.filter((t) => t.status === "IN_PROGRESS" || t.status === "REVIEW").length})`,
                          },
                          {
                            id: "SCHEDULED",
                            label: `Scheduled (${project.tasks.filter((t) => t.status === "TODO").length})`,
                          },
                        ].map((f) => (
                          <button
                            key={f.id}
                            onClick={() => setTaskFilter(f.id as typeof taskFilter)}
                            className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                              taskFilter === f.id
                                ? "bg-gray-900 text-white dark:bg-white dark:text-gray-900"
                                : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300"
                            }`}
                          >
                            {f.label}
                          </button>
                        ))}
                        {canCreateTask && (
                          <button
                            onClick={() => setTaskModal(true)}
                            className="ml-2 flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
                          >
                            <Plus size={14} /> Add Task
                          </button>
                        )}
                      </div>
                    </div>

                    {project.tasks.length === 0 ? (
                      <div className="rounded-lg border border-dashed border-gray-200 py-8 text-center text-sm text-gray-400 dark:border-gray-800">
                        No tasks assigned yet.
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {project.tasks
                          .filter((task) => {
                            if (taskFilter === "COMPLETED") return task.status === "COMPLETED";
                            if (taskFilter === "ON_IT")
                              return task.status === "IN_PROGRESS" || task.status === "REVIEW";
                            if (taskFilter === "SCHEDULED") return task.status === "TODO";
                            return true;
                          })
                          .map((task) => {
                          const canToggle = user ? canUpdateTask(user, task) : false;
                          return (
                            <div
                              key={task.id}
                              className="flex items-start justify-between gap-4 rounded-xl border border-gray-100 p-4 transition hover:border-gray-200 dark:border-gray-800 dark:hover:bg-gray-800/50"
                            >
                              <div className="flex items-start gap-3">
                                <button
                                  onClick={() => canToggle && toggleTask(task.id, task.status)}
                                  disabled={!canToggle}
                                  className={`mt-0.5 shrink-0 transition ${
                                    canToggle
                                      ? "cursor-pointer hover:scale-110"
                                      : "cursor-not-allowed opacity-40"
                                  }`}
                                >
                                  {task.status === "COMPLETED" ? (
                                    <CheckCircle2 size={18} className="text-green-500" />
                                  ) : (
                                    <Circle size={18} className="text-gray-300 hover:text-gray-400" />
                                  )}
                                </button>
                                <div>
                                  <p
                                    className={`text-sm font-medium ${
                                      task.status === "COMPLETED"
                                        ? "text-gray-500 line-through"
                                        : "text-gray-900 dark:text-white"
                                    }`}
                                  >
                                    {task.title}
                                  </p>
                                  <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-gray-500">
                                    <span
                                      className={`font-medium ${
                                        task.priority === "URGENT" || task.priority === "HIGH"
                                          ? "text-red-600"
                                          : ""
                                      }`}
                                    >
                                      {task.priority} Priority
                                    </span>
                                    {task.dueDate && (
                                      <span className="flex items-center gap-1">
                                        <CalendarDays size={12} />
                                        {fmt(task.dueDate)}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>
                              {task.assignedTo && (
                                <div className="flex shrink-0 items-center gap-2 rounded-full border border-gray-100 bg-white px-2 py-1 dark:border-gray-800 dark:bg-gray-900">
                                  <div className="flex h-5 w-5 items-center justify-center rounded-full bg-gray-900 text-[10px] font-bold text-white dark:bg-gray-700">
                                    {task.assignedTo.name.charAt(0)}
                                  </div>
                                  <span className="text-xs font-medium text-gray-700 dark:text-gray-300">
                                    {task.assignedTo.name.split(" ")[0]}
                                  </span>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </section>

                  <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
                    <h2 className="mb-4 flex items-center gap-2 text-base font-semibold text-gray-900 dark:text-white">
                      <MessageSquare size={18} /> Updates & Comments
                    </h2>
                    {project.tasks.length > 0 && (
                      <form onSubmit={addComment} className="mb-6 flex gap-3">
                        <input
                          type="text"
                          value={newComment}
                          onChange={(e) => setNewComment(e.target.value)}
                          placeholder="Share an update on this project..."
                          className="flex-1 rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-gray-800 dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                        />
                        <button
                          type="submit"
                          disabled={!newComment.trim()}
                          className="rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-gray-700 disabled:opacity-50 dark:bg-white dark:text-gray-900"
                        >
                          Post
                        </button>
                      </form>
                    )}
                    {allComments.length === 0 ? (
                      <div className="rounded-lg border border-dashed border-gray-200 py-8 text-center text-sm text-gray-400 dark:border-gray-800">
                        No updates reported yet.
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {allComments.map((comment) => (
                          <div
                            key={comment.id}
                            className="flex gap-4 border-b border-gray-100 pb-4 last:border-0 last:pb-0 dark:border-gray-800"
                          >
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gray-100 text-xs font-bold text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                              {comment.user?.name?.charAt(0) || "?"}
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <p className="text-sm font-medium text-gray-900 dark:text-white">
                                  {comment.user?.name || "Employee"}
                                </p>
                                <span className="text-xs text-gray-400">
                                  {fmt(comment.createdAt)}
                                </span>
                              </div>
                              <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
                                {comment.body}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>
                </div>

                <div className="space-y-8">
                  <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
                    <div className="mb-4 flex items-center justify-between">
                      <h2 className="text-base font-semibold text-gray-900 dark:text-white">
                        Project Team
                      </h2>
                      {canManage && (
                        <button
                          onClick={() => setEmployeesModal(true)}
                          className="rounded-md px-2 py-1 text-xs font-semibold text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/30"
                        >
                          Manage
                        </button>
                      )}
                    </div>
                    <div className="space-y-3">
                      {project.members.map((e) => (
                        <div
                          key={e.id}
                          className="flex items-center gap-3 rounded-lg border border-gray-100 p-3 dark:border-gray-800"
                        >
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gray-900 text-sm font-bold text-white dark:bg-gray-800">
                            {e.user?.name?.charAt(0) || "?"}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <p className="truncate text-sm font-medium text-gray-900 dark:text-white">
                                {e.user?.name || "Member"}
                              </p>
                              {e.user?.employeeId && (
                                <span className="text-[10px] font-bold text-blue-600 dark:text-blue-400">
                                  {e.user.employeeId}
                                </span>
                              )}
                            </div>
                            <p className="truncate text-xs text-gray-500 dark:text-gray-400">
                              {e.position || e.user?.position}
                            </p>
                          </div>
                          <span className="shrink-0 rounded bg-gray-100 px-2 py-0.5 text-[10px] font-bold text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                            {e.role}
                          </span>
                        </div>
                      ))}
                    </div>
                  </section>

                  {project.financeSummary && (
                    <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
                      <div className="mb-4 flex items-center justify-between">
                        <h2 className="text-base font-semibold text-gray-900 dark:text-white">
                          Project Client Finance
                        </h2>
                        <Link
                          href="/finance"
                          className="text-xs font-semibold text-blue-600 hover:underline"
                        >
                          Finance Desk →
                        </Link>
                      </div>
                      <div className="space-y-3 text-xs">
                        <div className="flex justify-between">
                          <span className="text-gray-500">Client Contract Value</span>
                          <span className="font-bold text-gray-900 dark:text-white">
                            ₹{project.financeSummary.contractValue.toLocaleString("en-IN")}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500">Collected from Client</span>
                          <span className="font-bold text-emerald-600">
                            ₹{project.financeSummary.collectedRevenue.toLocaleString("en-IN")}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500">Pending Receivables</span>
                          <span className="font-bold text-amber-600">
                            ₹{project.financeSummary.pendingReceivables.toLocaleString("en-IN")}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500">Approved Project Expenses</span>
                          <span className="font-bold text-red-600">
                            ₹{project.financeSummary.approvedExpenses.toLocaleString("en-IN")}
                          </span>
                        </div>
                        <div className="flex justify-between border-t border-gray-100 pt-2.5 dark:border-gray-800">
                          <span className="font-semibold text-gray-700 dark:text-gray-300">
                            Net Project Cash Margin
                          </span>
                          <span className="font-bold text-gray-900 dark:text-white">
                            ₹{project.financeSummary.netMargin.toLocaleString("en-IN")}
                          </span>
                        </div>
                      </div>
                    </section>
                  )}
                </div>
              </div>
            </main>
          </>
        )}
      </div>
    </ProtectedRoute>
  );
}
