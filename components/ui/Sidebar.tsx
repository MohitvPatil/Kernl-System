"use client";

import Link from "next/link";
import useAuth from "@/hooks/useAuth";
import { canAccessControlConsole } from "@/lib/rbac";
import {
  LayoutDashboard,
  FolderKanban,
  CheckSquare,
  CalendarDays,
  Settings,
  User,
  Users,
  ShieldCheck,
} from "lucide-react";

export default function Sidebar() {
  const { user } = useAuth();

  return (
    <aside className="hidden min-h-screen w-64 border-r border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-950 lg:block">
      <h1 className="mb-10 text-2xl font-bold text-gray-900 dark:text-white">
        Kernl System
      </h1>

      <nav className="space-y-5 text-sm font-medium text-gray-700 dark:text-gray-300">
        <Link href="/dashboard" className="flex items-center gap-3 hover:text-gray-900 dark:hover:text-white">
          <LayoutDashboard size={18} />
          <span>Dashboard</span>
        </Link>
        <Link href="/projects" className="flex items-center gap-3 hover:text-gray-900 dark:hover:text-white">
          <FolderKanban size={18} />
          <span>Projects</span>
        </Link>
        <Link href="/tasks" className="flex items-center gap-3 hover:text-gray-900 dark:hover:text-white">
          <CheckSquare size={18} />
          <span>Tasks</span>
        </Link>
        <Link href="/deadlines" className="flex items-center gap-3 hover:text-gray-900 dark:hover:text-white">
          <CalendarDays size={18} />
          <span>Deadlines</span>
        </Link>
        <Link href="/employees" className="flex items-center gap-3 hover:text-gray-900 dark:hover:text-white">
          <Users size={18} />
          <span>Employees</span>
        </Link>
        {user && canAccessControlConsole(user) && (
          <Link href="/access-control" className="flex items-center gap-3 hover:text-gray-900 dark:hover:text-white">
            <ShieldCheck size={18} />
            <span>Access Control</span>
          </Link>
        )}
        <Link href="/profile" className="flex items-center gap-3 hover:text-gray-900 dark:hover:text-white">
          <User size={18} />
          <span>Profile</span>
        </Link>
        <Link href="/settings" className="flex items-center gap-3 hover:text-gray-900 dark:hover:text-white">
          <Settings size={18} />
          <span>Settings</span>
        </Link>
      </nav>
    </aside>
  );
}
