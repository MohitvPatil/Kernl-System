"use client";

import { useCallback, useEffect, useState } from "react";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import Navbar from "@/components/ui/Navbar";
import type { PublicUser, TeamHistoryEntry } from "@/lib/org-types";
import { ROLE_META } from "@/lib/rbac";
import toast from "react-hot-toast";
import {
  CheckCircle2,
  Clock,
  CalendarDays,
  FileText,
  Upload,
  ExternalLink,
  Briefcase,
} from "lucide-react";

interface ProfileTask {
  id: string;
  title: string;
  status: string;
  priority: string;
  dueDate: string | null;
  completedAt: string | null;
}

interface ProfileData extends PublicUser {
  department: string;
  phone: string;
  address: string;
  salary: string;
  joinedDate: string;
  teamStatus: string | null;
  currentProjectId: string | null;
  currentTeamPosition: string | null;
  teamHistory: TeamHistoryEntry[];
  resumeFileName: string | null;
  resumeUploadedAt: string | null;
  tasks: ProfileTask[];
  stats: {
    totalProjects: number;
    assignedTasks: number;
    completedTasks: number;
    onItTasks: number;
    scheduledTasks: number;
  };
}

export default function ProfilePage() {
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [uploading, setUploading] = useState(false);

  const loadProfile = useCallback(async () => {
    const res = await fetch("/api/profile");
    if (res.ok) {
      setProfile(await res.json());
    }
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const handleResumeUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !profile) return;
    if (!file.name.toLowerCase().endsWith(".pdf")) {
      toast.error("Please select a PDF (.pdf) file");
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch(`/api/employees/${profile.id}/resume`, {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.message || "Upload failed");
        return;
      }
      toast.success("Resume PDF uploaded to your profile");
      await loadProfile();
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-gray-50 transition-colors dark:bg-gray-950">
        <Navbar />

        <main className="mx-auto max-w-5xl px-4 py-8 md:px-8">
          {!profile ? (
            <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center text-sm text-gray-400 dark:border-gray-800 dark:bg-gray-900">
              Loading profile...
            </div>
          ) : (
            <div className="space-y-6">
              <div className="rounded-2xl border border-gray-200 bg-white p-8 shadow-sm dark:border-gray-800 dark:bg-gray-900">
                <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
                  <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
                    <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-gray-900 text-3xl font-bold text-white dark:bg-white dark:text-gray-900">
                      {profile.name.charAt(0)}
                    </div>

                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                          {profile.name}
                        </h1>
                        <span
                          className={`rounded-full px-3 py-0.5 text-xs font-bold ${
                            ROLE_META[profile.systemRole]?.badgeClass ?? ""
                          }`}
                        >
                          {ROLE_META[profile.systemRole]?.label ?? profile.systemRole}
                        </span>
                        <span
                          className={`rounded-full px-3 py-0.5 text-xs font-bold ${
                            profile.teamStatus === null
                              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400"
                              : "bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-400"
                          }`}
                        >
                          Team Status: {profile.teamStatus === null ? "null (Available / Bench)" : `${profile.teamStatus} (${profile.currentTeamPosition})`}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                        {profile.position} • {profile.department} •{" "}
                        <span className="font-bold text-blue-600 dark:text-blue-400">
                          {profile.employeeId}
                        </span>
                      </p>
                      <p className="mt-1 text-xs text-gray-400">
                        {profile.email} · {profile.phone} · Joined {profile.joinedDate}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Resume / Past History PDF Upload */}
                <div className="mt-6 flex flex-col justify-between gap-4 rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-800 dark:bg-gray-950 sm:flex-row sm:items-center">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 text-red-600 dark:bg-red-950/40 dark:text-red-400">
                      <FileText size={18} />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-gray-900 dark:text-white">
                        Resume & Past History (PDF)
                      </p>
                      {profile.resumeFileName ? (
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          Uploaded: <span className="font-semibold">{profile.resumeFileName}</span>{" "}
                          ({new Date(profile.resumeUploadedAt!).toLocaleDateString()})
                        </p>
                      ) : (
                        <p className="text-xs text-gray-400">
                          No PDF resume uploaded yet. Upload your resume/past history PDF (max 5 MB).
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {profile.resumeFileName && (
                      <a
                        href={`/api/employees/${profile.id}/resume`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-4 py-2 text-xs font-bold text-gray-800 hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                      >
                        <ExternalLink size={13} />
                        View PDF
                      </a>
                    )}
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gray-900 px-4 py-2 text-xs font-bold text-white hover:bg-gray-800 dark:bg-white dark:text-gray-900">
                      <Upload size={13} />
                      {uploading
                        ? "Uploading..."
                        : profile.resumeFileName
                          ? "Replace PDF"
                          : "Upload Resume PDF"}
                      <input
                        type="file"
                        accept="application/pdf,.pdf"
                        onChange={handleResumeUpload}
                        disabled={uploading}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>

                {/* Stats */}
                <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">
                  <div className="rounded-xl border border-gray-200 p-4 dark:border-gray-800">
                    <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-600">
                      <CheckCircle2 size={13} /> Completed
                    </p>
                    <p className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">
                      {profile.stats.completedTasks}
                    </p>
                  </div>
                  <div className="rounded-xl border border-gray-200 p-4 dark:border-gray-800">
                    <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-blue-600">
                      <Clock size={13} /> On It
                    </p>
                    <p className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">
                      {profile.stats.onItTasks}
                    </p>
                  </div>
                  <div className="rounded-xl border border-gray-200 p-4 dark:border-gray-800">
                    <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-purple-600">
                      <CalendarDays size={13} /> Scheduled
                    </p>
                    <p className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">
                      {profile.stats.scheduledTasks}
                    </p>
                  </div>
                  <div className="rounded-xl border border-gray-200 p-4 dark:border-gray-800">
                    <p className="text-xs font-bold uppercase tracking-wider text-gray-400">
                      Annual CTC (Private)
                    </p>
                    <p className="mt-2 text-xl font-bold text-gray-900 dark:text-white">
                      {profile.salary}
                    </p>
                  </div>
                </div>
              </div>

              {/* Team History + Task Breakdown */}
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
                  <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-gray-900 dark:text-white">
                    <Briefcase size={16} /> Project Team History
                  </h2>
                  {profile.teamHistory.length === 0 ? (
                    <p className="text-sm text-gray-400">No project team history recorded yet.</p>
                  ) : (
                    <div className="space-y-3">
                      {profile.teamHistory.map((h, i) => (
                        <div
                          key={`${h.projectId}-${i}`}
                          className="rounded-xl border border-gray-100 bg-gray-50 p-3 dark:border-gray-800 dark:bg-gray-950"
                        >
                          <div className="flex items-center justify-between">
                            <p className="text-sm font-semibold text-gray-900 dark:text-white">
                              {h.projectTitle}
                            </p>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                h.leftAt
                                  ? "bg-gray-200 text-gray-600 dark:bg-gray-800 dark:text-gray-400"
                                  : "bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-400"
                              }`}
                            >
                              {h.leftAt ? "Completed / Left" : "Active Team"}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-gray-500">
                            Position: <span className="font-medium">{h.position}</span> · Joined{" "}
                            {new Date(h.joinedAt).toLocaleDateString()}
                            {h.leftAt && ` · Left ${new Date(h.leftAt).toLocaleDateString()}`}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
                  <h2 className="mb-4 text-base font-bold text-gray-900 dark:text-white">
                    My Tasks (Completed / On It / Scheduled)
                  </h2>
                  {profile.tasks.length === 0 ? (
                    <p className="text-sm text-gray-400">No tasks assigned.</p>
                  ) : (
                    <div className="space-y-2.5">
                      {profile.tasks.map((t) => (
                        <div
                          key={t.id}
                          className="flex items-center justify-between rounded-xl border border-gray-100 bg-gray-50 px-3 py-2.5 dark:border-gray-800 dark:bg-gray-950"
                        >
                          <div className="min-w-0 pr-2">
                            <p className="truncate text-sm font-medium text-gray-900 dark:text-white">
                              {t.title}
                            </p>
                            <p className="text-[11px] text-gray-400">
                              {t.status === "COMPLETED" && t.completedAt
                                ? `Completed ${new Date(t.completedAt).toLocaleDateString()}`
                                : t.dueDate
                                  ? `Scheduled due ${new Date(t.dueDate).toLocaleDateString()}`
                                  : "No due date"}
                            </p>
                          </div>
                          <span
                            className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              t.status === "COMPLETED"
                                ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400"
                                : t.status === "IN_PROGRESS" || t.status === "REVIEW"
                                  ? "bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-400"
                                  : "bg-purple-50 text-purple-700 dark:bg-purple-950/60 dark:text-purple-400"
                            }`}
                          >
                            {t.status === "COMPLETED"
                              ? "Completed"
                              : t.status === "TODO"
                                ? "Scheduled"
                                : "On It"}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </ProtectedRoute>
  );
}
