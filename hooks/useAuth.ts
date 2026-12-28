"use client";

import { useCallback, useEffect, useState } from "react";
import type { PublicUser } from "@/lib/org-types";
import api from "@/lib/axios";
import { getCurrentUser } from "@/services/authService";

let inFlightUserPromise: Promise<PublicUser | null> | null = null;

async function fetchSessionUserShared(): Promise<PublicUser | null> {
  if (!inFlightUserPromise) {
    inFlightUserPromise = (async () => {
      try {
        return await getCurrentUser();
      } catch {
        // Attempt one silent refresh if an expired access token left a valid refresh cookie
        try {
          const refreshed = await api.post("/api/auth/refresh");
          if (refreshed.data?.user) return refreshed.data.user as PublicUser;
        } catch {
          // ignore
        }
        return null;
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
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      inFlightUserPromise = null;
      const data = await fetchSessionUserShared();
      setUser(data);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchSessionUserShared().then((data) => {
      if (!active) return;
      setUser(data);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  return {
    user,
    loading,
    refresh,
  };
}
