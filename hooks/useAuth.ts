"use client";

import { useCallback, useEffect, useState } from "react";
import type { PublicUser } from "@/lib/org-types";
import { getCurrentUser } from "@/services/authService";

export default function useAuth() {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const data = await getCurrentUser();
      setUser(data);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return {
    user,
    loading,
    refresh,
  };
}
