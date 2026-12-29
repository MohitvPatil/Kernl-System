"use client";

import { useCallback, useEffect, useState } from "react";
import type { PublicUser } from "@/lib/org-types";
import api from "@/lib/axios";
import { getCurrentUser } from "@/services/authService";

interface SessionFetchState {
  user: PublicUser | null;
  suspended: boolean;
}

let inFlightUserPromise: Promise<SessionFetchState> | null = null;

async function fetchSessionUserShared(): Promise<SessionFetchState> {
  if (!inFlightUserPromise) {
    inFlightUserPromise = (async () => {
      try {
        const user = (await getCurrentUser()) as PublicUser;
        return { user, suspended: false };
      } catch (err: unknown) {
        const status = (err as { response?: { status?: number; data?: { code?: string } } })
          ?.response?.status;
        const code = (err as { response?: { data?: { code?: string } } })?.response?.data
          ?.code;
        if (status === 403 && code === "ACCOUNT_SUSPENDED") {
          return { user: null, suspended: true };
        }
        try {
          const refreshed = await api.post("/api/auth/refresh");
          if (refreshed.data?.user) {
            return { user: refreshed.data.user as PublicUser, suspended: false };
          }
        } catch {
          // ignore
        }
        return { user: null, suspended: false };
      } finally {
        setTimeout(() => {
          inFlightUserPromise = null;
        }, 250);
      }
    })();
  }
  return inFlightUserPromise;
}

export default function useAuth() {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [suspended, setSuspended] = useState(false);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      inFlightUserPromise = null;
      const res = await fetchSessionUserShared();
      setUser(res.user);
      setSuspended(res.suspended);
    } catch {
      setUser(null);
      setSuspended(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchSessionUserShared().then((res) => {
      if (!active) return;
      setUser(res.user);
      setSuspended(res.suspended);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  return {
    user,
    suspended,
    loading,
    refresh,
  };
}
