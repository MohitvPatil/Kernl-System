"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Search, X } from "lucide-react";

export interface CommandPaletteLink {
  href: string;
  label: string;
  group?: string;
}

const DEFAULT_LINKS: CommandPaletteLink[] = [
  { href: "/dashboard", label: "Dashboard", group: "Workspace" },
  { href: "/portal", label: "Employee Self-Service Portal", group: "Workspace" },
  { href: "/profile", label: "My Profile & MFA Security", group: "Workspace" },
  { href: "/settings", label: "Account Settings", group: "Workspace" },
];

export default function CommandPalette({
  open: controlledOpen,
  onOpenChange,
  items,
}: {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  items?: CommandPaletteLink[];
}) {
  const router = useRouter();
  const [internalOpen, setInternalOpen] = useState(false);
  const [query, setQuery] = useState("");

  const isOpen = controlledOpen ?? internalOpen;
  const setOpen = (next: boolean | ((prev: boolean) => boolean)) => {
    const resolved = typeof next === "function" ? next(isOpen) : next;
    if (onOpenChange) onOpenChange(resolved);
    else setInternalOpen(resolved);
    if (!resolved) setQuery("");
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (e.key === "Escape" && isOpen) {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  });

  const links = useMemo(() => {
    const source = items?.length ? items : DEFAULT_LINKS;
    const seen = new Set<string>();
    const deduped: CommandPaletteLink[] = [];
    for (const item of source) {
      if (seen.has(item.href)) continue;
      seen.add(item.href);
      deduped.push(item);
    }
    const q = query.trim().toLowerCase();
    if (!q) return deduped;
    return deduped.filter(
      (i) =>
        i.label.toLowerCase().includes(q) ||
        i.href.toLowerCase().includes(q) ||
        (i.group ?? "").toLowerCase().includes(q)
    );
  }, [items, query]);

  if (!isOpen) return null;

  const navigate = (href: string) => {
    setOpen(false);
    router.push(href);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 p-4 pt-24 backdrop-blur-sm print:hidden"
      onClick={() => setOpen(false)}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-gray-800 dark:bg-gray-950"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-gray-100 px-4 py-3 dark:border-gray-800">
          <Search size={16} className="text-gray-400" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to workspace, department portal, reports, or access control..."
            className="w-full bg-transparent text-sm text-gray-900 outline-none placeholder:text-gray-400 dark:text-white"
          />
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-900"
            aria-label="Close Global Search"
          >
            <X size={15} />
          </button>
        </div>

        <div className="max-h-80 space-y-1 overflow-y-auto p-3">
          {links.length === 0 ? (
            <p className="py-8 text-center text-xs text-gray-400">
              No matching authorized workspace found.
            </p>
          ) : (
            links.map((item) => (
              <button
                key={item.href}
                type="button"
                onClick={() => navigate(item.href)}
                className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-xs transition hover:bg-indigo-50 dark:hover:bg-indigo-950/40"
              >
                <div>
                  <span className="font-semibold text-gray-900 dark:text-white">
                    {item.label}
                  </span>
                  {item.group && (
                    <span className="ml-2 rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-medium text-gray-500 dark:bg-gray-800 dark:text-gray-400">
                      {item.group}
                    </span>
                  )}
                </div>
                <ArrowRight size={13} className="text-gray-400" />
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}