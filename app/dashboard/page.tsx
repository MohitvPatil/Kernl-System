"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import Navbar from "@/components/ui/Navbar";
import useAuth from "@/hooks/useAuth";
import type { EmployeeView } from "@/lib/org-types";
import { ROLE_META, canAccessControlConsole, getControlledDepartments, isGlobalController } from "@/lib/rbac";
import {
  Users,
  CalendarDays,
  Clock,
  TrendingUp,
  Bell,
  ShieldCheck,
  Building2,
} from "lucide-react";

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
  const [departmentsCount, setDepartmentsCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch("/api/projects").then((r) => (r.ok ? r.json() : [])),
      fetch("/api/employees").then((r) => (r.ok ? r.json() : [])),
      fetch("/api/departments").then((r) => (r.ok ? r.json() : [])),
    ])
      .then(([projData, empData, deptData]) => {
        setProjects(Array.isArray(projData) ? projData : []);
        setEmployees(Array.isArray(empData) ? empData : []);
        setDepartmentsCount(Array.isArray(deptData) ? deptData.length : 0);
      })
      .finally(() => setLoading(false));
  }, []);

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
