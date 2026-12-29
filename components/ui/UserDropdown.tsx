"use client";

import { useState, useRef, useEffect } from "react";
import { LogOut, Settings, User, ChevronDown, ShieldCheck } from "lucide-react";
import { logout } from "@/services/authService";
import useAuth from "@/hooks/useAuth";
import { canAccessControlConsole, ROLE_META } from "@/lib/rbac";
import toast from "react-hot-toast";
import Link from "next/link";

export default function UserDropdown() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  const handleLogout = async () => {
    try {
      await logout();
      localStorage.removeItem("user");
      toast.success("Logged out successfully");
      window.location.href = "/login";
    } catch {
      toast.error("Logout failed");
    }
  };

  const displayName = user?.name ?? "Loading...";
  const firstName = displayName.split(" ")[0];
  const roleLabel = user ? ROLE_META[user.systemRole]?.label ?? user.systemRole : "";

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-950 dark:hover:bg-gray-900 transition-colors"
      >
        <div className="flex h-7 w-7 items-center justify-center rounded-full bg-gray-900 text-xs font-bold text-white dark:bg-white dark:text-gray-900">
          {displayName.charAt(0).toUpperCase()}
        </div>
        <div className="hidden text-left sm:block">
          <p className="text-xs font-semibold leading-tight text-gray-800 dark:text-gray-200">
            {firstName}
          </p>
          {user && (
            <p className="text-[10px] leading-tight text-gray-400 dark:text-gray-500">
              {user.systemRole} · {user.departmentCode}
            </p>
          )}
        </div>
        <ChevronDown size={14} className="text-gray-400 dark:text-gray-500" />
      </button>

      {open && (
        <div className="absolute right-0 top-full z-50 mt-2 w-60 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-lg dark:border-gray-800 dark:bg-gray-950">
          <div className="border-b border-gray-100 px-4 py-3 dark:border-gray-800">
            <p className="text-sm font-semibold text-gray-900 dark:text-white">{displayName}</p>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {roleLabel} {user ? `• ${user.departmentCode}` : ""}
            </p>
            {user?.employeeId && (
              <p className="mt-0.5 text-[10px] font-medium text-blue-600 dark:text-blue-400">
                {user.employeeId}
              </p>
            )}
          </div>
          <div className="p-1">
            <Link
              href="/profile"
              onClick={() => setOpen(false)}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-gray-900"
            >
              <User size={15} />
              Profile
            </Link>
            {user && canAccessControlConsole(user) && (
              <Link
                href="/access-control"
                onClick={() => setOpen(false)}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-gray-900"
              >
                <ShieldCheck size={15} />
                Access Control
              </Link>
            )}
            <Link
              href="/settings"
              onClick={() => setOpen(false)}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-gray-900"
            >
              <Settings size={15} />
              {user?.systemRole === "ADMIN" ? "System Settings" : "Account Settings"}
            </Link>
            <button
              onClick={handleLogout}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-red-500 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/50"
            >
              <LogOut size={15} />
              Logout
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
