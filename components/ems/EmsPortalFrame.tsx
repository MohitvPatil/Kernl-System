"use client";

import ProtectedRoute from "@/components/auth/ProtectedRoute";
import Navbar from "@/components/ui/Navbar";
import { Lock } from "lucide-react";

export default function EmsPortalFrame({
  title,
  subtitle,
  loading,
  forbidden,
  actions,
  children,
}: {
  title: string;
  subtitle: string;
  loading: boolean;
  forbidden?: boolean;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-gray-50 transition-colors dark:bg-gray-950">
        <Navbar />
        <main className="mx-auto max-w-7xl px-4 py-8 md:px-8">
          <div className="mb-6 flex flex-col justify-between gap-4 border-b border-gray-200 pb-5 sm:flex-row sm:items-center dark:border-gray-800">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{title}</h1>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{subtitle}</p>
            </div>
            {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
          </div>

          {loading ? (
            <div className="h-64 animate-pulse rounded-xl bg-gray-200 dark:bg-gray-900" />
          ) : forbidden ? (
            <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center dark:border-gray-800 dark:bg-gray-900">
              <Lock size={28} className="mx-auto mb-3 text-amber-500" />
              <h2 className="text-base font-bold text-gray-900 dark:text-white">
                Department Portal Restricted
              </h2>
              <p className="mt-1 text-xs text-gray-500">
                Your current department or role does not have access to this module.
              </p>
            </div>
          ) : (
            children
          )}
        </main>
      </div>
    </ProtectedRoute>
  );
}
