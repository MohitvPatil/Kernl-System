"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import Navbar from "@/components/ui/Navbar";
import ProjectModal, {
  DepartmentOption,
  ProjectFormData,
} from "@/components/projects/ProjectModal";
import useAuth from "@/hooks/useAuth";
import { canManageItIncidents, getRoleRank, hasPermission, isGlobalController } from "@/lib/rbac";
import toast from "react-hot-toast";
import { Plus, CalendarDays, Clock, Users, AlertTriangle, CheckCircle2, Layers, MapPin, ShieldCheck, X } from "lucide-react";

interface TeamItem {
  id: string;
  code: string;
  name: string;
  departmentCode: string;
  projectId: string | null;
  projectTitle: string | null;
  sprintCadence: string;
  slaTier: string;
  locationHub: string;
  focusAreas: string[];
  capacity: number;
  status: string;
  description: string;
  lead: { id: string; employeeId: string; name: string; email: string } | null;
  memberCount: number;
  members: Array<{ id: string; employeeId: string; name: string; systemRole: string }>;
}

interface IncidentItem {
  id: string;
  title: string;
  severity: "SEV1" | "SEV2" | "SEV3";
  status: "INVESTIGATING" | "MITIGATED" | "RESOLVED";
  serviceArea: string;
  projectId: string | null;
  projectTitle: string | null;
  summary: string;
  reportedAt: string;
  reportedBy: { id: string; name: string } | null;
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
  members: Array<{ id: string }>;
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
          <span className="mb-1 inline-block rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-bold text-gray-600 dark:bg-gray-800 dark:text-gray-300">
            {project.departmentCode}
          </span>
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
    </div>
  );
}

export default function ProjectsPage() {
  const { user } = useAuth();
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [teams, setTeams] = useState<TeamItem[]>([]);
  const [departments, setDepartments] = useState<DepartmentOption[]>([]);
  const [incidents, setIncidents] = useState<IncidentItem[]>([]);
  const [deptFilter, setDeptFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [teamModalOpen, setTeamModalOpen] = useState(false);
  const [teamForm, setTeamForm] = useState({
    code: "",
    name: "",
    departmentCode: "IT",
    projectId: "",
    sprintCadence: "2-Week Agile",
    slaTier: "99.9% Standard SLA",
    locationHub: "Bangalore HQ",
    focusAreas: "",
    capacity: "10",
    description: "",
  });
  const [incModalOpen, setIncModalOpen] = useState(false);
  const [incForm, setIncForm] = useState({
    title: "",
    severity: "SEV2" as "SEV1" | "SEV2" | "SEV3",
    serviceArea: "B2B_SAAS",
    projectId: "",
    summary: "",
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [pRes, tRes, dRes, iRes] = await Promise.all([
        fetch("/api/projects"),
        fetch("/api/teams"),
        fetch("/api/departments"),
        fetch("/api/it/incidents"),
      ]);
      if (pRes.ok) setProjects(await pRes.json());
      if (tRes.ok) setTeams(await tRes.json());
      if (dRes.ok) setDepartments(await dRes.json());
      if (iRes.ok) setIncidents(await iRes.json());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const canCreate = user ? hasPermission(user, "projects:create") : false;
  const canCreateTeam = user
    ? isGlobalController(user) || getRoleRank(user.systemRole) >= getRoleRank("MANAGER")
    : false;
  const canManageIncidents = user ? canManageItIncidents(user) : false;
  const canPickDept = user
    ? isGlobalController(user) || user.systemRole === "CXO"
    : false;

  const handleCreateTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const res = await fetch("/api/teams", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: teamForm.code,
        name: teamForm.name,
        departmentCode: teamForm.departmentCode,
        projectId: teamForm.projectId || null,
        leadUserId: user.id,
        sprintCadence: teamForm.sprintCadence,
        slaTier: teamForm.slaTier,
        locationHub: teamForm.locationHub,
        focusAreas: teamForm.focusAreas
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        capacity: Number(teamForm.capacity) || 10,
        description: teamForm.description,
      }),
    });
    const body = await res.json();
    if (!res.ok) {
      toast.error(body.message || "Could not create team");
      return;
    }
    toast.success(`Team ${body.code} created`);
    setTeamModalOpen(false);
    setTeamForm({
      code: "",
      name: "",
      departmentCode: user.departmentCode,
      projectId: "",
      sprintCadence: "2-Week Agile",
      slaTier: "99.9% Standard SLA",
      locationHub: "Bangalore HQ",
      focusAreas: "",
      capacity: "10",
      description: "",
    });
    await load();
  };

  const handleReportIncident = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/it/incidents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...incForm,
        projectId: incForm.projectId || null,
      }),
    });
    const body = await res.json();
    if (!res.ok) {
      toast.error(body.message || "Could not report incident");
      return;
    }
    toast.success("Production incident logged");
    setIncModalOpen(false);
    setIncForm({ title: "", severity: "SEV2", serviceArea: "B2B_SAAS", projectId: "", summary: "" });
    await load();
  };

  const handleUpdateIncident = async (id: string, status: "MITIGATED" | "RESOLVED") => {
    const res = await fetch("/api/it/incidents", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    const body = await res.json();
    if (!res.ok) {
      toast.error(body.message || "Could not update incident");
      return;
    }
    toast.success(`Incident marked ${status}`);
    await load();
  };

  const handleSave = async (data: ProjectFormData) => {
    const res = await fetch("/api/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const body = await res.json();
    if (!res.ok) {
      toast.error(body.message || "Could not create project");
      return;
    }
    toast.success(`Created "${body.title}"`);
    setModalOpen(false);
    await load();
  };

  const visibleProjects = projects.filter((p) =>
    deptFilter === "ALL" ? true : p.departmentCode === deptFilter
  );

  const sections = [
    { key: "PLANNING", title: "Planning", badge: "bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400" },
    { key: "ONGOING", title: "Ongoing", badge: "bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400" },
    { key: "ON_HOLD", title: "On Hold", badge: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-500" },
    { key: "COMPLETED", title: "Completed", badge: "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300" },
  ];

  return (
    <ProtectedRoute>
      {modalOpen && user && (
        <ProjectModal
          initial={null}
          departments={departments}
          defaultDepartment={user.departmentCode}
          canSelectDepartment={canPickDept}
          onSave={handleSave}
          onClose={() => setModalOpen(false)}
        />
      )}

      <div className="min-h-screen bg-gray-50 transition-colors dark:bg-gray-950">
        <Navbar />

        <main className="mx-auto max-w-7xl px-4 py-8 md:px-8">
          <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
                Projects
              </h1>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Department-scoped project pipelines from `/data/projects.json`.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <select
                value={deptFilter}
                onChange={(e) => setDeptFilter(e.target.value)}
                className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
              >
                <option value="ALL">All Visible Depts</option>
                {departments.map((d) => (
                  <option key={d.code} value={d.code}>
                    {d.name}
                  </option>
                ))}
              </select>

              {canCreate && (
                <button
                  onClick={() => setModalOpen(true)}
                  className="flex items-center gap-2 rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-gray-800 dark:bg-white dark:text-gray-900 dark:hover:bg-gray-200"
                >
                  <Plus size={14} />
                  New Project
                </button>
              )}
            </div>
          </div>

          {loading ? (
            <div className="rounded-xl border border-gray-200 bg-white p-10 text-center text-sm text-gray-400 dark:border-gray-800 dark:bg-gray-900">
              Loading projects...
            </div>
          ) : (
            sections.map((sec) => {
              const items = visibleProjects.filter((p) => p.state === sec.key);
              return (
                <section key={sec.key} className="mb-10">
                  <div className="mb-3 flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                      {sec.title}
                      <span className={`ml-2 rounded-full px-2 py-0.5 text-xs font-normal ${sec.badge}`}>
                        {items.length}
                      </span>
                    </h2>
                  </div>
                  {items.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-gray-200 py-6 text-center text-sm text-gray-400 dark:border-gray-800">
                      No projects in {sec.title.toLowerCase()}.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
                      {items.map((p) => (
                        <ProjectCard key={p.id} project={p} />
                      ))}
                    </div>
                  )}
                </section>
              );
            })
          )}

          {/* Teams & Metadata Directory */}
          <section className="mt-10 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="flex items-center gap-2 text-base font-bold text-gray-900 dark:text-white">
                  <Layers size={18} className="text-blue-600" />
                  Organization Teams &amp; Metadata
                </h2>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Cross-department squads with SLA tiers, sprint cadence, hubs, leads, and member capacity.
                </p>
              </div>
              {canCreateTeam && (
                <button
                  onClick={() => {
                    setTeamForm((prev) => ({
                      ...prev,
                      departmentCode: user?.departmentCode || "IT",
                    }));
                    setTeamModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-xs font-bold text-gray-800 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-950 dark:text-white"
                >
                  <Plus size={14} /> New Team
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {teams
                .filter((t) => (deptFilter === "ALL" ? true : t.departmentCode === deptFilter))
                .map((team) => (
                  <div
                    key={team.id}
                    className="rounded-xl border border-gray-100 bg-gray-50/70 p-4 dark:border-gray-800 dark:bg-gray-950/60"
                  >
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-gray-900 px-2 py-0.5 font-mono text-[10px] font-bold text-white dark:bg-white dark:text-gray-900">
                          {team.code}
                        </span>
                        <span className="rounded bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                          {team.departmentCode}
                        </span>
                      </div>
                      <span className="text-[11px] font-semibold text-emerald-600">
                        {team.memberCount} / {team.capacity} Members · {team.status}
                      </span>
                    </div>

                    <h3 className="text-sm font-bold text-gray-900 dark:text-white">{team.name}</h3>
                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                      {team.description}
                    </p>

                    <div className="mt-3 flex flex-wrap gap-3 text-[11px] text-gray-500 dark:text-gray-400">
                      <span className="inline-flex items-center gap-1">
                        <ShieldCheck size={12} className="text-blue-500" /> {team.slaTier}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock size={12} /> {team.sprintCadence}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin size={12} /> {team.locationHub}
                      </span>
                    </div>

                    {team.focusAreas.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {team.focusAreas.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-md bg-white px-2 py-0.5 text-[10px] font-semibold text-gray-600 ring-1 ring-gray-200 dark:bg-gray-900 dark:text-gray-300 dark:ring-gray-700"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-gray-200/70 pt-2.5 text-[11px] dark:border-gray-800">
                      <span className="text-gray-500">
                        Lead:{" "}
                        <strong className="text-gray-800 dark:text-gray-200">
                          {team.lead?.name || "Unassigned"}
                        </strong>{" "}
                        {team.lead?.email ? `(${team.lead.email})` : ""}
                      </span>
                      {team.projectId && (
                        <Link
                          href={`/projects/${team.projectId}`}
                          className="font-semibold text-blue-600 hover:underline"
                        >
                          {team.projectTitle || team.projectId}
                        </Link>
                      )}
                    </div>
                  </div>
                ))}
            </div>
          </section>

          {teamModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
              <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-gray-800 dark:bg-gray-950">
                <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4 dark:border-gray-800">
                  <h2 className="text-sm font-bold text-gray-900 dark:text-white">
                    Create Team with Metadata
                  </h2>
                  <button onClick={() => setTeamModalOpen(false)} className="text-gray-400">
                    <X size={16} />
                  </button>
                </div>
                <form onSubmit={handleCreateTeam} className="space-y-3 px-6 py-5">
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="text"
                      placeholder="Code (TEAM-IT-API) *"
                      value={teamForm.code}
                      onChange={(e) => setTeamForm({ ...teamForm, code: e.target.value })}
                      className="rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                      required
                    />
                    <select
                      value={teamForm.departmentCode}
                      onChange={(e) => setTeamForm({ ...teamForm, departmentCode: e.target.value })}
                      disabled={!canPickDept}
                      className="rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                    >
                      {departments.map((d) => (
                        <option key={d.code} value={d.code}>
                          {d.code}
                        </option>
                      ))}
                    </select>
                  </div>
                  <input
                    type="text"
                    placeholder="Team Name *"
                    value={teamForm.name}
                    onChange={(e) => setTeamForm({ ...teamForm, name: e.target.value })}
                    className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                    required
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="text"
                      placeholder="Sprint Cadence"
                      value={teamForm.sprintCadence}
                      onChange={(e) => setTeamForm({ ...teamForm, sprintCadence: e.target.value })}
                      className="rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                    />
                    <input
                      type="text"
                      placeholder="SLA Tier"
                      value={teamForm.slaTier}
                      onChange={(e) => setTeamForm({ ...teamForm, slaTier: e.target.value })}
                      className="rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="text"
                      placeholder="Location Hub"
                      value={teamForm.locationHub}
                      onChange={(e) => setTeamForm({ ...teamForm, locationHub: e.target.value })}
                      className="rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                    />
                    <input
                      type="number"
                      min="1"
                      placeholder="Capacity"
                      value={teamForm.capacity}
                      onChange={(e) => setTeamForm({ ...teamForm, capacity: e.target.value })}
                      className="rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                    />
                  </div>
                  <input
                    type="text"
                    placeholder="Focus Areas (comma separated, e.g. Next.js, Oracle)"
                    value={teamForm.focusAreas}
                    onChange={(e) => setTeamForm({ ...teamForm, focusAreas: e.target.value })}
                    className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                  />
                  <select
                    value={teamForm.projectId}
                    onChange={(e) => setTeamForm({ ...teamForm, projectId: e.target.value })}
                    className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                  >
                    <option value="">Linked Project (Optional)</option>
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title}
                      </option>
                    ))}
                  </select>
                  <textarea
                    rows={2}
                    placeholder="Team mandate / description"
                    value={teamForm.description}
                    onChange={(e) => setTeamForm({ ...teamForm, description: e.target.value })}
                    className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                  />
                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setTeamModalOpen(false)}
                      className="rounded-xl px-4 py-2 text-sm text-gray-500 hover:bg-gray-100"
                    >
                      Cancel
                    </button>
                    <button className="rounded-xl bg-gray-900 px-5 py-2 text-sm font-bold text-white dark:bg-white dark:text-gray-900">
                      Save Team
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* IT Production Incidents & Release Reliability */}
          <section className="mt-10 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="flex items-center gap-2 text-base font-bold text-gray-900 dark:text-white">
                  <AlertTriangle size={18} className="text-amber-500" />
                  IT Operations: Production Incidents &amp; SLA Desk
                </h2>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Live SEV1–SEV3 tracking across B2B SaaS, B2C mobile, and Oracle DB clusters.
                </p>
              </div>
              <button
                onClick={() => setIncModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-xs font-bold text-gray-800 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-950 dark:text-white"
              >
                <Plus size={14} /> Log Incident
              </button>
            </div>

            {incidents.length === 0 ? (
              <p className="text-xs text-gray-400">No production incidents logged.</p>
            ) : (
              <div className="space-y-3">
                {incidents.map((inc) => (
                  <div
                    key={inc.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-gray-100 bg-gray-50/60 p-4 dark:border-gray-800 dark:bg-gray-950/60 md:flex-row md:items-center"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            inc.severity === "SEV1"
                              ? "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300"
                              : inc.severity === "SEV2"
                                ? "bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
                                : "bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300"
                          }`}
                        >
                          {inc.severity}
                        </span>
                        <span className="rounded bg-gray-200/80 px-2 py-0.5 text-[10px] font-bold text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                          {inc.serviceArea}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            inc.status === "RESOLVED"
                              ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                              : inc.status === "MITIGATED"
                                ? "bg-purple-100 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300"
                                : "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300"
                          }`}
                        >
                          {inc.status}
                        </span>
                        {inc.projectTitle && (
                          <span className="text-[11px] font-semibold text-blue-600">
                            {inc.projectTitle}
                          </span>
                        )}
                      </div>
                      <h3 className="text-sm font-bold text-gray-900 dark:text-white">{inc.title}</h3>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        {inc.summary} · Reported by {inc.reportedBy?.name || "Engineer"} on{" "}
                        {fmt(inc.reportedAt)}
                      </p>
                    </div>

                    {canManageIncidents && inc.status !== "RESOLVED" && (
                      <div className="flex shrink-0 items-center gap-2">
                        {inc.status === "INVESTIGATING" && (
                          <button
                            onClick={() => handleUpdateIncident(inc.id, "MITIGATED")}
                            className="rounded-lg border border-purple-200 px-3 py-1.5 text-xs font-semibold text-purple-700 hover:bg-purple-50 dark:border-purple-900 dark:text-purple-300"
                          >
                            Mark Mitigated
                          </button>
                        )}
                        <button
                          onClick={() => handleUpdateIncident(inc.id, "RESOLVED")}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                        >
                          <CheckCircle2 size={13} /> Resolve
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          {incModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
              <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-gray-800 dark:bg-gray-950">
                <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4 dark:border-gray-800">
                  <h2 className="text-sm font-bold text-gray-900 dark:text-white">
                    Log Production Incident
                  </h2>
                  <button onClick={() => setIncModalOpen(false)} className="text-gray-400">
                    <X size={16} />
                  </button>
                </div>
                <form onSubmit={handleReportIncident} className="space-y-3 px-6 py-5">
                  <input
                    type="text"
                    placeholder="Incident Title (e.g. Payment Gateway Latency) *"
                    value={incForm.title}
                    onChange={(e) => setIncForm({ ...incForm, title: e.target.value })}
                    className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                    required
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <select
                      value={incForm.severity}
                      onChange={(e) =>
                        setIncForm({ ...incForm, severity: e.target.value as "SEV1" | "SEV2" | "SEV3" })
                      }
                      className="rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                    >
                      <option value="SEV1">SEV1 (Critical)</option>
                      <option value="SEV2">SEV2 (High)</option>
                      <option value="SEV3">SEV3 (Moderate)</option>
                    </select>
                    <select
                      value={incForm.serviceArea}
                      onChange={(e) => setIncForm({ ...incForm, serviceArea: e.target.value })}
                      className="rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                    >
                      <option value="B2B_SAAS">B2B SaaS</option>
                      <option value="B2C_APP">B2C Mobile App</option>
                      <option value="ORACLE_DB">Oracle DB Tier</option>
                      <option value="INFRA_SECURITY">Infra &amp; Security</option>
                    </select>
                  </div>
                  <select
                    value={incForm.projectId}
                    onChange={(e) => setIncForm({ ...incForm, projectId: e.target.value })}
                    className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                  >
                    <option value="">Impacted Project (Optional)</option>
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title}
                      </option>
                    ))}
                  </select>
                  <textarea
                    rows={3}
                    placeholder="Impact summary & immediate triage steps *"
                    value={incForm.summary}
                    onChange={(e) => setIncForm({ ...incForm, summary: e.target.value })}
                    className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                    required
                  />
                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setIncModalOpen(false)}
                      className="rounded-xl px-4 py-2 text-sm text-gray-500 hover:bg-gray-100"
                    >
                      Cancel
                    </button>
                    <button className="rounded-xl bg-gray-900 px-5 py-2 text-sm font-bold text-white dark:bg-white dark:text-gray-900">
                      Log Incident
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </main>
      </div>
    </ProtectedRoute>
  );
}
