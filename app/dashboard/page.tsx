"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import Navbar from "@/components/ui/Navbar";
import useAuth from "@/hooks/useAuth";
import type { EmployeeView } from "@/lib/org-types";
import {
  ROLE_META,
  canAccessControlConsole,
  canPostAnnouncement,
  getControlledDepartments,
  isGlobalController,
} from "@/lib/rbac";
import toast from "react-hot-toast";
import {
  Users,
  CalendarDays,
  Clock,
  TrendingUp,
  Bell,
  ShieldCheck,
  Building2,
  Megaphone,
  Pin,
  Plus,
  X,
} from "lucide-react";

interface AnnouncementItem {
  id: string;
  title: string;
  body: string;
  departmentCode: string;
  pinned: boolean;
  createdAt: string;
  authorName?: string;
  authorRole?: string;
}

interface ProjectItem {
  id: string;
  title: string;
  description: string | null;
  departmentCode: string;
  assignedAt: string;
  deadline: string | null;
  completedAt: string | null;
  state: string;
  health: string;
  progress: number;
  members: Array<{
    id: string;
    user: { id: string; name: string } | null;
  }>;
  _count: { tasks: number };
}

const fmt = (iso: string | null) =>
  iso
    ? new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric" }).format(
        new Date(iso)
      )
    : "—";

function ProjectCard({ project }: { project: ProjectItem }) {
  const done = project.state === "COMPLETED";
  const onHold = project.state === "ON_HOLD";
  const planning = project.state === "PLANNING";
  const atRisk = project.health === "At Risk";

  const badgeClass = done
    ? "bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-400"
    : onHold
      ? "bg-yellow-50 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-500"
      : planning
        ? "bg-purple-50 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400"
        : atRisk
          ? "bg-red-50 text-red-600 dark:bg-red-900/30 dark:text-red-400"
          : "bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400";

  const badgeLabel = done ? "Done" : onHold ? "On Hold" : project.health;

  return (
    <div className="group relative flex flex-col gap-4 rounded-xl border border-gray-200 bg-white p-5 transition-colors dark:border-gray-800 dark:bg-gray-950">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="mb-1 flex items-center gap-2">
            <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-bold text-gray-600 dark:bg-gray-800 dark:text-gray-300">
              {project.departmentCode}
            </span>
          </div>
          <Link href={`/projects/${project.id}`} className="hover:underline">
            <h3 className="truncate text-sm font-semibold text-gray-900 dark:text-white">
              {project.title}
            </h3>
          </Link>
          {project.description && (
            <p className="mt-0.5 line-clamp-2 text-xs text-gray-500 dark:text-gray-400">
              {project.description}
            </p>
          )}
        </div>
        <span className={`shrink-0 rounded-md px-2 py-0.5 text-xs font-medium ${badgeClass}`}>
          {badgeLabel}
        </span>
      </div>

      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500">
        <span className="flex items-center gap-1">
          <Clock size={11} />
          {fmt(project.assignedAt)}
        </span>
        <span className="flex items-center gap-1">
          <CalendarDays size={11} />
          {fmt(project.deadline)}
        </span>
        <span className="flex items-center gap-1">
          <Users size={11} />
          {project.members.length}
        </span>
      </div>

      <div>
        <div className="mb-1 flex justify-between text-xs text-gray-400">
          <span>Progress</span>
          <span>{project.progress}%</span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
          <div
            className={`h-full rounded-full ${
              done
                ? "bg-green-500"
                : onHold
                  ? "bg-yellow-400"
                  : planning
                    ? "bg-purple-400"
                    : "bg-gray-800 dark:bg-gray-200"
            }`}
            style={{ width: `${project.progress}%` }}
          />
        </div>
      </div>

      {project.members.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {project.members.map((e) => (
            <span
              key={e.id}
              className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600 dark:bg-gray-800 dark:text-gray-300"
            >
              {e.user?.name?.split(" ")[0] || "Staff"}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function ProjectSkeleton() {
  return (
    <div className="flex flex-col gap-4 rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-950">
      <div className="h-4 w-36 animate-pulse rounded bg-gray-200 dark:bg-gray-800" />
      <div className="h-3 w-48 animate-pulse rounded bg-gray-100 dark:bg-gray-900" />
      <div className="h-1.5 w-full animate-pulse rounded-full bg-gray-100 dark:bg-gray-900" />
    </div>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [employees, setEmployees] = useState<EmployeeView[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [departmentsCount, setDepartmentsCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [annModal, setAnnModal] = useState(false);
  const [annForm, setAnnForm] = useState({
    title: "",
    body: "",
    departmentCode: "ALL",
    pinned: false,
  });

  const loadAnnouncements = async () => {
    const r = await fetch("/api/announcements");
    if (r.ok) {
      const data = await r.json();
      setAnnouncements(Array.isArray(data) ? data : []);
    }
  };

  useEffect(() => {
    Promise.all([
      fetch("/api/projects").then((r) => (r.ok ? r.json() : [])),
      fetch("/api/employees").then((r) => (r.ok ? r.json() : [])),
      fetch("/api/departments").then((r) => (r.ok ? r.json() : [])),
      fetch("/api/announcements").then((r) => (r.ok ? r.json() : [])),
    ])
      .then(([projData, empData, deptData, annData]) => {
        setProjects(Array.isArray(projData) ? projData : []);
        setEmployees(Array.isArray(empData) ? empData : []);
        setDepartmentsCount(Array.isArray(deptData) ? deptData.length : 0);
        setAnnouncements(Array.isArray(annData) ? annData : []);
      })
      .finally(() => setLoading(false));
  }, []);

  const canPost = user ? canPostAnnouncement(user) : false;

  const handlePostAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/announcements", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(annForm),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.message || "Could not post announcement");
      return;
    }
    toast.success("Announcement published");
    setAnnModal(false);
    setAnnForm({ title: "", body: "", departmentCode: "ALL", pinned: false });
    await loadAnnouncements();
  };

  const planning = projects.filter((p) => p.state === "PLANNING");
  const ongoing = projects.filter((p) => p.state === "ONGOING");
  const onHold = projects.filter((p) => p.state === "ON_HOLD");
  const completed = projects.filter((p) => p.state === "COMPLETED");
  const activeCount = planning.length + ongoing.length + onHold.length;

  const controlledDepts = user ? getControlledDepartments(user) : [];

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-gray-50 transition-colors dark:bg-gray-950">
        <Navbar />

        <main className="mx-auto max-w-7xl px-4 py-8 md:px-8">
          <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
                {user ? `Welcome, ${user.name}` : "Dashboard"}
              </h1>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                {user
                  ? `${ROLE_META[user.systemRole]?.label ?? user.systemRole} · ${user.departmentCode} ${
                      isGlobalController(user)
                        ? "(Global Organization Control)"
                        : controlledDepts.length
                          ? `(Scope: ${controlledDepts.join(", ")})`
                          : ""
                    }`
                  : "Corporate IT workspace overview."}
              </p>
            </div>
            {user && canAccessControlConsole(user) && (
              <Link
                href="/access-control"
                className="inline-flex items-center gap-2 rounded-xl bg-gray-900 px-4 py-2 text-xs font-bold text-white hover:bg-gray-800 dark:bg-white dark:text-gray-900"
              >
                <ShieldCheck size={14} />
                Open Access Control
              </Link>
            )}
          </div>

          <div className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: "Visible Active Projects", value: activeCount, icon: TrendingUp },
              { label: "Completed Projects", value: completed.length, icon: CalendarDays },
              { label: "Org Employees", value: employees.length, icon: Users },
              { label: "Departments", value: departmentsCount, icon: Building2 },
            ].map(({ label, value, icon: Icon }) => (
              <div
                key={label}
                className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white px-4 py-3 transition-colors dark:border-gray-800 dark:bg-gray-900"
              >
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gray-100 dark:bg-gray-800">
                  <Icon size={15} className="text-gray-600 dark:text-gray-400" />
                </div>
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400">{label}</p>
                  <p className="text-lg font-semibold text-gray-900 dark:text-white">{value}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Announcements Feed */}
          <section className="mb-8 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-bold text-gray-900 dark:text-white">
                <Megaphone size={16} className="text-blue-600" />
                Company &amp; Department Announcements
              </h2>
              {canPost && (
                <button
                  onClick={() => {
                    setAnnForm({
                      title: "",
                      body: "",
                      departmentCode: isGlobalController(user!) ? "ALL" : user!.departmentCode,
                      pinned: false,
                    });
                    setAnnModal(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-gray-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-gray-800 dark:bg-white dark:text-gray-900"
                >
                  <Plus size={13} /> Post Notice
                </button>
              )}
            </div>
            {announcements.length === 0 ? (
              <p className="text-xs text-gray-400">No announcements posted yet.</p>
            ) : (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {announcements.slice(0, 4).map((ann) => (
                  <div
                    key={ann.id}
                    className={`rounded-xl border p-4 ${
                      ann.pinned
                        ? "border-blue-200 bg-blue-50/40 dark:border-blue-900/40 dark:bg-blue-950/20"
                        : "border-gray-100 bg-gray-50/50 dark:border-gray-800 dark:bg-gray-950/50"
                    }`}
                  >
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 rounded bg-gray-900 px-2 py-0.5 text-[10px] font-bold text-white dark:bg-gray-800">
                        {ann.pinned && <Pin size={10} />}
                        {ann.departmentCode === "ALL" ? "ORG-WIDE" : ann.departmentCode}
                      </span>
                      <span className="text-[11px] text-gray-400">{fmt(ann.createdAt)}</span>
                    </div>
                    <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                      {ann.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-gray-600 dark:text-gray-300">
                      {ann.body}
                    </p>
                    <p className="mt-2 text-[11px] font-medium text-gray-400">
                      — {ann.authorName || "Executive Office"}{" "}
                      {ann.authorRole ? `(${ann.authorRole})` : ""}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>

          {annModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
              <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-gray-800 dark:bg-gray-950">
                <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4 dark:border-gray-800">
                  <h2 className="text-sm font-bold text-gray-900 dark:text-white">
                    Publish Announcement
                  </h2>
                  <button onClick={() => setAnnModal(false)} className="text-gray-400">
                    <X size={16} />
                  </button>
                </div>
                <form onSubmit={handlePostAnnouncement} className="space-y-3 px-6 py-5">
                  <input
                    type="text"
                    placeholder="Headline *"
                    value={annForm.title}
                    onChange={(e) => setAnnForm({ ...annForm, title: e.target.value })}
                    className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                    required
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <select
                      value={annForm.departmentCode}
                      onChange={(e) => setAnnForm({ ...annForm, departmentCode: e.target.value })}
                      className="rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                    >
                      {user && isGlobalController(user) && <option value="ALL">ALL (Org-Wide)</option>}
                      <option value="IT">IT</option>
                      <option value="HR">HR</option>
                      <option value="LAW">LAW</option>
                      <option value="FINANCE">FINANCE</option>
                      <option value="ADMIN">ADMIN</option>
                    </select>
                    <label className="flex items-center gap-2 rounded-xl border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-700 dark:border-gray-800 dark:text-gray-300">
                      <input
                        type="checkbox"
                        checked={annForm.pinned}
                        onChange={(e) => setAnnForm({ ...annForm, pinned: e.target.checked })}
                      />
                      Pin Notice
                    </label>
                  </div>
                  <textarea
                    rows={3}
                    placeholder="Announcement details *"
                    value={annForm.body}
                    onChange={(e) => setAnnForm({ ...annForm, body: e.target.value })}
                    className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                    required
                  />
                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setAnnModal(false)}
                      className="rounded-xl px-4 py-2 text-sm text-gray-500 hover:bg-gray-100"
                    >
                      Cancel
                    </button>
                    <button className="rounded-xl bg-gray-900 px-5 py-2 text-sm font-bold text-white dark:bg-white dark:text-gray-900">
                      Publish
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Ongoing */}
          <section className="mb-10">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                Ongoing Projects
                <span className="ml-2 rounded-full bg-blue-100 px-2 py-0.5 text-xs font-normal text-blue-600 dark:bg-blue-900/30 dark:text-blue-400">
                  {ongoing.length}
                </span>
              </h2>
              <Link href="/projects" className="text-xs font-semibold text-blue-600 hover:underline">
                View all
              </Link>
            </div>
            {loading ? (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
                {[...Array(3)].map((_, i) => (
                  <ProjectSkeleton key={i} />
                ))}
              </div>
            ) : ongoing.length === 0 ? (
              <div className="rounded-xl border border-dashed border-gray-200 py-6 text-center text-sm text-gray-400 dark:border-gray-800">
                No ongoing projects in your access scope.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
                {ongoing.map((p) => (
                  <ProjectCard key={p.id} project={p} />
                ))}
              </div>
            )}
          </section>

          {/* Planning & On Hold */}
          {(planning.length > 0 || onHold.length > 0) && (
            <section className="mb-10">
              <h2 className="mb-3 text-sm font-semibold text-gray-800 dark:text-gray-200">
                Planning & On Hold
                <span className="ml-2 rounded-full bg-purple-100 px-2 py-0.5 text-xs font-normal text-purple-600 dark:bg-purple-900/30 dark:text-purple-400">
                  {planning.length + onHold.length}
                </span>
              </h2>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
                {[...planning, ...onHold].map((p) => (
                  <ProjectCard key={p.id} project={p} />
                ))}
              </div>
            </section>
          )}

          {/* Org Team Preview */}
          <section className="mb-10">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                Organization Personnel
                <span className="ml-2 rounded-full bg-gray-100 px-2 py-0.5 text-xs font-normal text-gray-500 dark:bg-gray-800 dark:text-gray-400">
                  {employees.length}
                </span>
              </h2>
              <Link href="/employees" className="text-xs font-semibold text-blue-600 hover:underline">
                Full directory
              </Link>
            </div>

            {employees.length > 0 ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                {employees.slice(0, 10).map((e) => (
                  <div
                    key={e.id}
                    className="flex flex-col items-center rounded-xl border border-gray-200 bg-white px-4 py-5 text-center transition-colors dark:border-gray-800 dark:bg-gray-950"
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-900 text-sm font-bold text-white dark:bg-white dark:text-gray-900">
                      {e.name.charAt(0)}
                    </div>
                    <p className="mt-2.5 text-xs font-semibold text-gray-900 dark:text-white">
                      {e.name}
                    </p>
                    <p className="mt-0.5 line-clamp-1 text-xs text-gray-400 dark:text-gray-500">
                      {e.position}
                    </p>
                    <span
                      className={`mt-2 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        ROLE_META[e.systemRole]?.badgeClass ?? ""
                      }`}
                    >
                      {e.systemRole}
                    </span>
                    <p className="mt-1 text-[11px] text-gray-400">{e.departmentCode}</p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-gray-200 py-10 text-center dark:border-gray-800">
                <Bell size={24} className="mx-auto mb-2 text-gray-300 dark:text-gray-700" />
                <p className="text-sm text-gray-400">No employees found.</p>
              </div>
            )}
          </section>

          {/* Completed */}
          <section>
            <h2 className="mb-3 text-sm font-semibold text-gray-800 dark:text-gray-200">
              Completed Projects
              <span className="ml-2 rounded-full bg-gray-100 px-2 py-0.5 text-xs font-normal text-gray-500 dark:bg-gray-800 dark:text-gray-400">
                {completed.length}
              </span>
            </h2>

            {completed.length === 0 ? (
              <div className="rounded-xl border border-dashed border-gray-200 py-10 text-center text-sm text-gray-400 dark:border-gray-800">
                No completed projects yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
                {completed.map((p) => (
                  <ProjectCard key={p.id} project={p} />
                ))}
              </div>
            )}
          </section>
        </main>
      </div>
    </ProtectedRoute>
  );
}
