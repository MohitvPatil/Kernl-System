"use client";

import { useCallback, useEffect, useState } from "react";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import Navbar from "@/components/ui/Navbar";
import useAuth from "@/hooks/useAuth";
import DashboardCustomizer, {
  type RuntimeDashboardMeta,
} from "@/components/dashboard/DashboardCustomizer";
import ExecutiveDashboard from "@/components/dashboard/views/ExecutiveDashboard";
import ManagerDashboard from "@/components/dashboard/views/ManagerDashboard";
import DeveloperDashboard from "@/components/dashboard/views/DeveloperDashboard";
import type { DashboardSummaryPayload } from "@/components/dashboard/views/types";

export default function DashboardPage() {
  const { user } = useAuth();
  const [summary, setSummary] = useState<DashboardSummaryPayload | null>(null);
  const [runtime, setRuntime] = useState<RuntimeDashboardMeta | null>(null);
  const [loading, setLoading] = useState(true);

  const loadDashboard = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [sumRes, rtRes] = await Promise.all([
        fetch("/api/dashboard/summary"),
        fetch("/api/v1/dashboards/runtime"),
      ]);
      if (sumRes.ok) {
        setSummary((await sumRes.json()) as DashboardSummaryPayload);
      }
      if (rtRes.ok) {
        setRuntime((await rtRes.json()) as RuntimeDashboardMeta);
      }
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-gray-50 transition-colors dark:bg-gray-950">
        <Navbar />
        <main className="mx-auto max-w-7xl px-4 py-8 md:px-8">
          {!user || loading || !summary ? (
            <div className="space-y-4">
              <div className="h-24 animate-pulse rounded-2xl bg-gray-200 dark:bg-gray-900" />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[0, 1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className="h-28 animate-pulse rounded-xl bg-gray-200 dark:bg-gray-900"
                  />
                ))}
              </div>
            </div>
          ) : (
            <>
              {runtime && (
                <DashboardCustomizer runtime={runtime} onUpdated={loadDashboard} />
              )}
              {summary.tier === "EXECUTIVE" ? (
                <ExecutiveDashboard
                  user={user}
                  persona={summary.persona}
                  projects={summary.projects}
                  teams={summary.teams}
                  employees={summary.employees}
                  announcements={summary.announcements}
                  approvals={summary.approvals}
                  domainMetrics={summary.domainMetrics}
                  runtime={runtime}
                  onRefresh={loadDashboard}
                />
              ) : summary.tier === "MANAGER" ? (
                <ManagerDashboard
                  user={user}
                  projects={summary.projects}
                  tasks={summary.tasks}
                  teams={summary.teams}
                  employees={summary.employees}
                  approvals={summary.approvals}
                  announcements={summary.announcements}
                  runtime={runtime}
                  onRefresh={loadDashboard}
                />
              ) : (
                <DeveloperDashboard
                  user={user}
                  projects={summary.projects}
                  tasks={summary.tasks}
                  teams={summary.teams}
                  announcements={summary.announcements}
                  domainMetrics={summary.domainMetrics}
                  runtime={runtime}
                  onRefresh={loadDashboard}
                />
              )}
            </>
          )}
        </main>
      </div>
    </ProtectedRoute>
  );
}
