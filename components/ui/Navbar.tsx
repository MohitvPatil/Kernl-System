"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import UserDropdown from "@/components/ui/UserDropdown";
import ThemeToggle from "@/components/ui/ThemeToggle";
import useAuth from "@/hooks/useAuth";
import { canAccessControlConsole } from "@/lib/rbac";
import {
  LayoutDashboard,
  FolderKanban,
  CheckSquare,
  CalendarDays,
  Users,
  ShieldCheck,
  BriefcaseBusiness,
  MessageSquare,
  Wallet,
  Scale,
  Building2,
} from "lucide-react";

const baseNavLinks = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/projects", label: "Projects", icon: FolderKanban },
  { href: "/tasks", label: "Tasks", icon: CheckSquare },
  { href: "/deadlines", label: "Deadlines", icon: CalendarDays },
  { href: "/employees", label: "Employees", icon: Users },
  { href: "/hr", label: "HR", icon: BriefcaseBusiness },
  { href: "/finance", label: "Finance", icon: Wallet },
  { href: "/law", label: "Law", icon: Scale },
  { href: "/admin-ops", label: "Admin", icon: Building2 },
  { href: "/chat", label: "Chat", icon: MessageSquare },
];

export default function Navbar() {
  const pathname = usePathname();
  const { user } = useAuth();

  const navLinks =
    user && canAccessControlConsole(user)
      ? [...baseNavLinks, { href: "/access-control", label: "Access", icon: ShieldCheck }]
      : baseNavLinks;

  return (
    <header className="sticky top-0 z-40 border-b border-gray-200 bg-white transition-colors dark:border-gray-800 dark:bg-gray-950">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 md:px-8">
        <Link
          href="/dashboard"
          className="flex items-center gap-2 text-base font-bold tracking-tight text-gray-900 dark:text-white"
        >
          <span>Kernl</span>
          <span className="rounded-md bg-gray-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-gray-600 dark:bg-gray-800 dark:text-gray-300">
            Internal
          </span>
        </Link>

        <nav className="hidden items-center gap-0.5 lg:flex">
          {navLinks.map(({ href, label, icon: Icon }) => {
            const active = pathname === href || pathname.startsWith(`${href}/`);
            return (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold transition-colors ${
                  active
                    ? "bg-gray-100 text-gray-900 dark:bg-gray-800 dark:text-white"
                    : "text-gray-500 hover:bg-gray-50 hover:text-gray-800 dark:text-gray-400 dark:hover:bg-gray-900 dark:hover:text-gray-200"
                }`}
              >
                <Icon size={14} />
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <UserDropdown />
        </div>
      </div>
    </header>
  );
}
