"use client";

import { useEffect } from "react";
import Loader from "@/components/ui/Loader";
import useAuth from "@/hooks/useAuth";

export default function ProtectedRoute({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, loading } = useAuth();

  useEffect(() => {
    if (!loading && !user) {
      const currentPath =
        typeof window !== "undefined" ? window.location.pathname : "/dashboard";
      const target =
        currentPath && currentPath !== "/login"
          ? `/login?next=${encodeURIComponent(currentPath)}`
          : "/login";
      window.location.replace(target);
    }
  }, [user, loading]);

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
          Redirecting to sign in...
        </p>
      </div>
    );
  }

  return <>{children}</>;
}
