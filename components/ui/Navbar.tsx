"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import UserDropdown from "@/components/ui/UserDropdown";
import ThemeToggle from "@/components/ui/ThemeToggle";
import useAuth from "@/hooks/useAuth";
import {
  canAccessControlConsole,
  canViewReports,
  getRoleRank,
  isAuditor,
  isGlobalController,
} from "@/lib/rbac";
import {
  Bell,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  CheckSquare,
  FileCheck2,
  FolderKanban,
  GanttChartSquare,
  Headset,
  LayoutDashboard,
  Menu,
  MessageSquare,
  PieChart,
  Scale,
  ShieldAlert,
  ShieldCheck,
  ShoppingCart,
  TrendingUp,
  UserCircle2,
  Users,
  Wallet,
  Wrench,
  X,
} from "lucide-react";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ size?: number }>;
  group: "CORE" | "DEPARTMENTS" | "GOVERNANCE";
}

interface NotificationItem {
  id: string;
  title: string;
  message: string;
  linkUrl: string | null;
  read: boolean;
  createdAt: string;
}

export default function Navbar() {
  const pathname = usePathname();
  const { user } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const loadNotifications = useCallback(async () => {
    if (!user) return;
    try {
      const res = await fetch("/api/notifications");
      if (res.ok) {
        const data = await res.json();
        setNotifications(data.notifications ?? []);
        setUnreadCount(data.unreadCount ?? 0);
      }
    } catch {
      // ignore transient poll errors
    }
  }, [user]);

  useEffect(() => {
    void loadNotifications();
  }, [loadNotifications]);

  const markAllRead = async () => {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAll: true }),
    });
    setUnreadCount(0);
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const navItems = useMemo<NavItem[]>(() => {
    const items: NavItem[] = [
      { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, group: "CORE" },
      { href: "/portal", label: "Employee Portal", icon: UserCircle2, group: "CORE" },
      { href: "/approvals", label: "Approvals", icon: FileCheck2, group: "CORE" },
      { href: "/projects", label: "Projects", icon: FolderKanban, group: "CORE" },
      { href: "/tasks", label: "Tasks", icon: CheckSquare, group: "CORE" },
      { href: "/deadlines", label: "Deadlines", icon: CalendarDays, group: "CORE" },
      { href: "/chat", label: "Team Chat", icon: MessageSquare, group: "CORE" },
    ];

    const dept = user?.departmentCode ?? "";
    const global = user ? isGlobalController(user) || isAuditor(user) : false;
    const isOpsOrMgr = user
      ? global || dept === "OPERATIONS" || getRoleRank(user.systemRole) >= getRoleRank("MANAGER")
      : false;

    if (global || dept === "IT") {
      items.push({ href: "/projects", label: "IT & Delivery", icon: FolderKanban, group: "DEPARTMENTS" });
    }
    if (global || dept === "HR" || isOpsOrMgr) {
      items.push({ href: "/hr", label: "HR Desk", icon: BriefcaseBusiness, group: "DEPARTMENTS" });
    }
    if (global || dept === "FINANCE" || isOpsOrMgr) {
      items.push({ href: "/finance", label: "Finance", icon: Wallet, group: "DEPARTMENTS" });
    }
    if (global || dept === "LAW" || isOpsOrMgr) {
      items.push({ href: "/law", label: "Legal", icon: Scale, group: "DEPARTMENTS" });
    }
    if (global || dept === "ADMIN" || user?.systemRole !== "INTERN") {
      items.push({ href: "/admin-ops", label: "Admin Ops", icon: Building2, group: "DEPARTMENTS" });
    }
    if (global || dept === "OPERATIONS" || dept === "IT") {
      items.push({ href: "/operations", label: "Operations & PMO", icon: GanttChartSquare, group: "DEPARTMENTS" });
    }
    if (global || dept === "SALES") {
      items.push({ href: "/sales", label: "Sales & CRM", icon: TrendingUp, group: "DEPARTMENTS" });
    }
    if (global || dept === "PROCUREMENT" || isOpsOrMgr) {
      items.push({ href: "/procurement", label: "Procurement", icon: ShoppingCart, group: "DEPARTMENTS" });
    }
    if (global || dept === "QA" || dept === "IT") {
      items.push({ href: "/qa", label: "QA & Releases", icon: Wrench, group: "DEPARTMENTS" });
    }
    if (global || dept === "SECURITY" || dept === "IT") {
      items.push({ href: "/security", label: "InfoSec", icon: ShieldAlert, group: "DEPARTMENTS" });
    }
    if (global || dept === "SUPPORT" || dept === "IT") {
      items.push({ href: "/support", label: "Support", icon: Headset, group: "DEPARTMENTS" });
    }

    items.push({ href: "/employees", label: "Directory", icon: Users, group: "GOVERNANCE" });
    if (user && canViewReports(user)) {
      items.push({ href: "/reports", label: "Reports", icon: PieChart, group: "GOVERNANCE" });
    }
    if (user && canAccessControlConsole(user)) {
      items.push({ href: "/access-control", label: "Access & Positions", icon: ShieldCheck, group: "GOVERNANCE" });
    }

    return items;
  }, [user]);

  // Compact top bar links prioritized for rapid navigation
  const topBarLinks = navItems.filter((item) =>
    ["/dashboard", "/portal", "/approvals", "/projects", "/tasks", "/reports", "/access-control"].includes(
      item.href
    ) && item.group !== "DEPARTMENTS"
  );

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-gray-200 bg-white transition-colors dark:border-gray-800 dark:bg-gray-950 print:hidden">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 md:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open Enterprise Navigation"
              className="rounded-lg border border-gray-200 p-1.5 text-gray-600 transition hover:bg-gray-100 dark:border-gray-800 dark:text-gray-300 dark:hover:bg-gray-900"
            >
              <Menu size={17} />
            </button>
            <Link
              href="/dashboard"
              className="flex items-center gap-2 text-base font-bold tracking-tight text-gray-900 dark:text-white"
            >
              <span>Kernl</span>
              <span className="rounded-md bg-indigo-50 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                EMS
              </span>
            </Link>
          </div>

          <nav className="hidden items-center gap-0.5 lg:flex">
            {topBarLinks.map(({ href, label, icon: Icon }) => {
              const active = pathname === href || pathname.startsWith(`${href}/`);
              return (
                <Link
                  key={`${href}-${label}`}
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
            {/* Notification Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                aria-label="Notifications"
                className="relative rounded-lg border border-gray-200 p-2 text-gray-600 transition hover:bg-gray-50 dark:border-gray-800 dark:text-gray-300 dark:hover:bg-gray-900"
              >
                <Bell size={15} />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-xl border border-gray-200 bg-white p-3 shadow-xl dark:border-gray-800 dark:bg-gray-900">
                  <div className="mb-2 flex items-center justify-between border-b border-gray-100 pb-2 dark:border-gray-800">
                    <span className="text-xs font-bold text-gray-900 dark:text-white">
                      Notifications ({unreadCount} unread)
                    </span>
                    {unreadCount > 0 && (
                      <button
                        onClick={markAllRead}
                        className="text-[11px] font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-72 space-y-2 overflow-y-auto">
                    {notifications.slice(0, 8).map((n) => (
                      <Link
                        key={n.id}
                        href={n.linkUrl || "/dashboard"}
                        onClick={() => setNotifOpen(false)}
                        className={`block rounded-lg border p-2.5 text-xs transition ${
                          n.read
                            ? "border-gray-100 bg-white text-gray-600 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-400"
                            : "border-indigo-100 bg-indigo-50/50 text-gray-900 dark:border-indigo-900/50 dark:bg-indigo-950/30 dark:text-white"
                        }`}
                      >
                        <p className="font-semibold">{n.title}</p>
                        <p className="mt-0.5 text-[11px] opacity-80">{n.message}</p>
                      </Link>
                    ))}
                    {notifications.length === 0 && (
                      <p className="py-4 text-center text-xs text-gray-500">All caught up.</p>
                    )}
                  </div>
                </div>
              )}
            </div>

            <ThemeToggle />
            <UserDropdown />
          </div>
        </div>
      </header>

      {/* Collapsible Enterprise Sidebar Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex print:hidden">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative z-10 flex h-full w-72 flex-col border-r border-gray-200 bg-white p-4 shadow-2xl dark:border-gray-800 dark:bg-gray-950">
            <div className="mb-4 flex items-center justify-between border-b border-gray-100 pb-3 dark:border-gray-800">
              <div>
                <p className="text-sm font-bold text-gray-900 dark:text-white">Kernl EMS</p>
                <p className="text-[11px] text-gray-500">
                  {user?.departmentCode ?? ""} · {user?.position ?? ""}
                </p>
              </div>
              <button
                onClick={() => setDrawerOpen(false)}
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-900"
              >
                <X size={16} />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto pr-1">
              {(["CORE", "DEPARTMENTS", "GOVERNANCE"] as const).map((groupName) => {
                const groupItems = navItems.filter((i) => i.group === groupName);
                if (groupItems.length === 0) return null;
                return (
                  <div key={groupName}>
                    <p className="mb-1.5 px-2 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                      {groupName === "CORE"
                        ? "Workspace & Portal"
                        : groupName === "DEPARTMENTS"
                          ? "Department Portals"
                          : "Governance & Analytics"}
                    </p>
                    <div className="space-y-0.5">
                      {groupItems.map(({ href, label, icon: Icon }) => {
                        const active = pathname === href || pathname.startsWith(`${href}/`);
                        return (
                          <Link
                            key={`${groupName}-${href}-${label}`}
                            href={href}
                            onClick={() => setDrawerOpen(false)}
                            className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-semibold transition ${
                              active
                                ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300"
                                : "text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-900"
                            }`}
                          >
                            <Icon size={15} />
                            {label}
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
