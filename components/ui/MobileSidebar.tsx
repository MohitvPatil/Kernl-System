"use client";

import Link from "next/link";
import { X } from "lucide-react";

interface MobileSidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function MobileSidebar({ isOpen, onClose }: MobileSidebarProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 lg:hidden">
      <div className="h-full w-72 bg-white p-6 shadow-xl dark:bg-gray-950">
        <div className="mb-8 flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Kernl System</h1>
          <button onClick={onClose} className="text-gray-500">
            <X />
          </button>
        </div>

        <nav className="space-y-4 text-sm font-medium text-gray-700 dark:text-gray-300">
          <Link href="/dashboard" onClick={onClose} className="block">Dashboard</Link>
          <Link href="/projects" onClick={onClose} className="block">Projects</Link>
          <Link href="/tasks" onClick={onClose} className="block">Tasks</Link>
          <Link href="/deadlines" onClick={onClose} className="block">Deadlines</Link>
          <Link href="/employees" onClick={onClose} className="block">Employees</Link>
          <Link href="/hr" onClick={onClose} className="block">HR Portal</Link>
          <Link href="/finance" onClick={onClose} className="block">Finance</Link>
          <Link href="/law" onClick={onClose} className="block">Law &amp; Compliance</Link>
          <Link href="/admin-ops" onClick={onClose} className="block">Admin Ops</Link>
          <Link href="/chat" onClick={onClose} className="block">Team Chat</Link>
          <Link href="/access-control" onClick={onClose} className="block">Access Control</Link>
          <Link href="/profile" onClick={onClose} className="block">Profile</Link>
          <Link href="/settings" onClick={onClose} className="block">Settings</Link>
        </nav>
      </div>
    </div>
  );
}
