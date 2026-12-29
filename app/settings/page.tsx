"use client";

import { useEffect, useState } from "react";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import Navbar from "@/components/ui/Navbar";
import useAuth from "@/hooks/useAuth";
import type { OrgSettingsRecord } from "@/lib/org-types";
import { hasPermission } from "@/lib/rbac";
import toast from "react-hot-toast";
import { Database, Lock, ShieldCheck } from "lucide-react";

export default function SettingsPage() {
  const { user, refresh } = useAuth();
  const [name, setName] = useState("");
  const [availability, setAvailability] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");

  const [orgSettings, setOrgSettings] = useState<OrgSettingsRecord | null>(null);

  useEffect(() => {
    fetch("/api/profile")
      .then((r) => (r.ok ? r.json() : null))
      .then((p) => {
        if (!p) return;
        setName(p.name || "");
        setAvailability(p.availability || "");
        setPhone(p.phone || "");
        setAddress(p.address || "");
      });

    fetch("/api/settings")
      .then((r) => (r.ok ? r.json() : null))
      .then((s) => setOrgSettings(s));
  }, []);

  const canManageOrgSettings = user ? hasPermission(user, "settings:manage") : false;

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        availability,
        phone,
        address,
        ...(newPassword ? { currentPassword, newPassword } : {}),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.message || "Failed to update profile");
      return;
    }
    setCurrentPassword("");
    setNewPassword("");
    toast.success("Profile updated");
    await refresh();
  };

  const handleSaveOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgSettings) return;
    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        companyName: orgSettings.companyName,
        domain: orgSettings.domain,
        databaseTarget: orgSettings.databaseTarget,
        enforceDepartmentIsolation: orgSettings.enforceDepartmentIsolation,
        restrictInternDeletes: orgSettings.restrictInternDeletes,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.message || "Forbidden");
      return;
    }
    setOrgSettings(data);
    toast.success("Organization settings updated");
  };

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-gray-50 transition-colors dark:bg-gray-950">
        <Navbar />

        <main className="mx-auto max-w-6xl px-4 py-8 md:px-8">
          <div className="mb-8">
            <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
              Settings
            </h1>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Manage your personal profile, security credentials, and Oracle migration settings.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <form
              onSubmit={handleSaveProfile}
              className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900"
            >
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                Personal & Security Settings
              </h2>
              <div className="mt-5 space-y-4">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-gray-500">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full rounded-xl border border-gray-200 p-3 text-sm dark:border-gray-800 dark:bg-gray-950 dark:text-white"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-gray-500">
                      Availability
                    </label>
                    <input
                      type="text"
                      value={availability}
                      onChange={(e) => setAvailability(e.target.value)}
                      className="w-full rounded-xl border border-gray-200 p-3 text-sm dark:border-gray-800 dark:bg-gray-950 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-gray-500">
                      Phone
                    </label>
                    <input
                      type="text"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full rounded-xl border border-gray-200 p-3 text-sm dark:border-gray-800 dark:bg-gray-950 dark:text-white"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-gray-500">
                    Address
                  </label>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full rounded-xl border border-gray-200 p-3 text-sm dark:border-gray-800 dark:bg-gray-950 dark:text-white"
                  />
                </div>

                <div className="border-t border-gray-100 pt-4 dark:border-gray-800">
                  <p className="mb-3 text-xs font-bold uppercase tracking-wider text-gray-400">
                    Change Password (Optional)
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="password"
                      placeholder="Current password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      className="rounded-xl border border-gray-200 p-3 text-sm dark:border-gray-800 dark:bg-gray-950 dark:text-white"
                    />
                    <input
                      type="password"
                      placeholder="New password (8+ chars)"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="rounded-xl border border-gray-200 p-3 text-sm dark:border-gray-800 dark:bg-gray-950 dark:text-white"
                    />
                  </div>
                </div>

                <button className="rounded-xl bg-gray-900 px-6 py-3 text-sm font-bold text-white hover:bg-gray-800 dark:bg-white dark:text-gray-900">
                  Save Profile
                </button>
              </div>
            </form>

            <form
              onSubmit={handleSaveOrg}
              className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                  Organization & Database Config
                </h2>
                {!canManageOrgSettings && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2.5 py-1 text-[10px] font-bold text-gray-500 dark:bg-gray-800">
                    <Lock size={11} /> System Admin Only
                  </span>
                )}
              </div>

              {orgSettings && (
                <div className="mt-5 space-y-4">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-gray-500">
                      Organization Name
                    </label>
                    <input
                      disabled={!canManageOrgSettings}
                      value={orgSettings.companyName}
                      onChange={(e) =>
                        setOrgSettings({ ...orgSettings, companyName: e.target.value })
                      }
                      className="w-full rounded-xl border border-gray-200 p-3 text-sm disabled:opacity-60 dark:border-gray-800 dark:bg-gray-950 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-gray-500">
                      Corporate Domain
                    </label>
                    <input
                      disabled={!canManageOrgSettings}
                      value={orgSettings.domain}
                      onChange={(e) =>
                        setOrgSettings({ ...orgSettings, domain: e.target.value })
                      }
                      className="w-full rounded-xl border border-gray-200 p-3 text-sm disabled:opacity-60 dark:border-gray-800 dark:bg-gray-950 dark:text-white"
                    />
                  </div>

                  <div className="rounded-xl border border-gray-100 bg-gray-50 p-4 dark:border-gray-800 dark:bg-gray-950">
                    <div className="flex items-center gap-2 text-xs font-bold text-gray-800 dark:text-gray-200">
                      <Database size={14} /> Active Persistence Engine
                    </div>
                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                      Current: <span className="font-mono font-semibold">/data/&lt;domain&gt;/*.json</span> (70
                      relational tables). Oracle Free Tier DDL is ready in{" "}
                      <span className="font-mono">oracle/schema.sql</span> (migration pending).
                    </p>
                  </div>

                  <label className="flex items-center gap-3 text-sm text-gray-700 dark:text-gray-300">
                    <input
                      type="checkbox"
                      disabled={!canManageOrgSettings}
                      checked={orgSettings.enforceDepartmentIsolation}
                      onChange={(e) =>
                        setOrgSettings({
                          ...orgSettings,
                          enforceDepartmentIsolation: e.target.checked,
                        })
                      }
                    />
                    <span>Enforce CXO & Department Access Isolation</span>
                  </label>

                  <label className="flex items-center gap-3 text-sm text-gray-700 dark:text-gray-300">
                    <input
                      type="checkbox"
                      disabled={!canManageOrgSettings}
                      checked={orgSettings.restrictInternDeletes}
                      onChange={(e) =>
                        setOrgSettings({
                          ...orgSettings,
                          restrictInternDeletes: e.target.checked,
                        })
                      }
                    />
                    <span>Restrict Interns from Creating/Deleting Tasks & Projects</span>
                  </label>

                  {canManageOrgSettings && (
                    <button className="inline-flex items-center gap-2 rounded-xl bg-gray-900 px-6 py-3 text-sm font-bold text-white hover:bg-gray-800 dark:bg-white dark:text-gray-900">
                      <ShieldCheck size={15} />
                      Update Organization Config
                    </button>
                  )}
                </div>
              )}
            </form>
          </div>
        </main>
      </div>
    </ProtectedRoute>
  );
}
