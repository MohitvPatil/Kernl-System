"use client";

import { useEffect, useState } from "react";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import Navbar from "@/components/ui/Navbar";
import type { PublicUser } from "@/lib/org-types";
import { ROLE_META } from "@/lib/rbac";

interface ProfileData extends PublicUser {
  department: string;
  phone: string;
  address: string;
  salary: string;
  joinedDate: string;
  stats: {
    totalProjects: number;
    assignedTasks: number;
    completedTasks: number;
  };
}

export default function ProfilePage() {
  const [profile, setProfile] = useState<ProfileData | null>(null);

  useEffect(() => {
    fetch("/api/profile")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => setProfile(data));
  }, []);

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
            <div className="rounded-2xl border border-gray-200 bg-white p-8 shadow-sm dark:border-gray-800 dark:bg-gray-900">
              <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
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

              <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="rounded-xl border border-gray-200 p-5 dark:border-gray-800">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-gray-400">
                    Assigned Projects
                  </h2>
                  <p className="mt-2 text-3xl font-bold text-gray-900 dark:text-white">
                    {profile.stats.totalProjects}
                  </p>
                </div>
                <div className="rounded-xl border border-gray-200 p-5 dark:border-gray-800">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-gray-400">
                    Completed / Assigned Tasks
                  </h2>
                  <p className="mt-2 text-3xl font-bold text-gray-900 dark:text-white">
                    {profile.stats.completedTasks} / {profile.stats.assignedTasks}
                  </p>
                </div>
                <div className="rounded-xl border border-gray-200 p-5 dark:border-gray-800">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-gray-400">
                    Annual CTC (Private)
                  </h2>
                  <p className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">
                    {profile.salary}
                  </p>
                </div>
              </div>

              <div className="mt-8 rounded-xl border border-gray-100 bg-gray-50 p-5 dark:border-gray-800 dark:bg-gray-950">
                <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400">
                  Effective Permissions ({profile.permissions.length})
                </h3>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {profile.permissions.map((perm) => (
                    <span
                      key={perm}
                      className="rounded-md bg-white px-2.5 py-1 font-mono text-[11px] text-gray-700 shadow-sm dark:bg-gray-900 dark:text-gray-300"
                    >
                      {perm}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </ProtectedRoute>
  );
}
