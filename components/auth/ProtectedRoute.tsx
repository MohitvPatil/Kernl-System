"use client";

import { useEffect } from "react";
import Loader from "@/components/ui/Loader";
import useAuth from "@/hooks/useAuth";

export default function ProtectedRoute({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, suspended, loading } = useAuth();

  useEffect(() => {
    if (!loading && !user) {
      if (suspended && typeof window !== "undefined") {
        localStorage.removeItem("user");
        window.location.replace("/login?suspended=1");
        return;
      }
      const currentPath =
        typeof window !== "undefined" ? window.location.pathname : "/dashboard";
      const target =
        currentPath && currentPath !== "/login"
          ? `/login?next=${encodeURIComponent(currentPath)}`
          : "/login";
      window.location.replace(target);
    }
  }, [user, suspended, loading]);

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-gray-50 dark:bg-gray-950">
        <Loader />
        <p className="mt-2 text-xs font-medium text-gray-500 dark:text-gray-400">
          Loading workspace...
        </p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-gray-50 dark:bg-gray-950">
        <Loader />
        <p className="mt-2 text-xs font-medium text-gray-500 dark:text-gray-400">
          {suspended ? "Account suspended — redirecting..." : "Redirecting to sign in..."}
        </p>
      </div>
    );
  }

  return <>{children}</>;
}
