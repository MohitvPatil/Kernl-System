"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import Modal from "@/components/ui/Modal";
import { inviteEmployee } from "@/services/teamService";
import { ALL_ROLES, ROLE_META } from "@/lib/rbac";

interface InviteEmployeeModalProps {
  isOpen: boolean;
  onClose: () => void;
  projectId?: string;
}

export default function InviteEmployeeModal({
  isOpen,
  onClose,
  projectId,
}: InviteEmployeeModalProps) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("JUNIOR");
  const [position, setPosition] = useState("");
  const [loading, setLoading] = useState(false);

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !position) {
      toast.error("Please fill in all fields");
      return;
    }

    setLoading(true);
    try {
      await inviteEmployee(email, projectId, role, position);
      toast.success("Invitation recorded successfully");
      setEmail("");
      setPosition("");
      onClose();
    } catch (error: unknown) {
      const msg =
        (error as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Failed to invite employee";
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <div className="p-1">
        <h2 className="mb-1 text-xl font-bold text-gray-900 dark:text-white">
          Invite to Team
        </h2>
        <p className="mb-6 text-sm text-gray-500 dark:text-gray-400">
          Send an invitation linked to a corporate role and position.
        </p>

        <form onSubmit={handleInvite} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Email Address
            </label>
            <input
              type="email"
              placeholder="employee@kernl.local"
              className="w-full rounded-xl border border-gray-200 p-3 text-sm outline-none transition-colors focus:border-gray-800 dark:border-gray-800 dark:bg-gray-900 dark:text-white dark:focus:border-gray-500"
              onChange={(e) => setEmail(e.target.value)}
              value={email}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                Position
              </label>
              <input
                type="text"
                placeholder="e.g. Junior Engineer"
                className="w-full rounded-xl border border-gray-200 p-3 text-sm outline-none transition-colors focus:border-gray-800 dark:border-gray-800 dark:bg-gray-900 dark:text-white dark:focus:border-gray-500"
                onChange={(e) => setPosition(e.target.value)}
                value={position}
                required
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                Access Level
              </label>
              <select
                className="w-full appearance-none rounded-xl border border-gray-200 p-3 text-sm outline-none transition-colors focus:border-gray-800 dark:border-gray-800 dark:bg-gray-900 dark:text-white dark:focus:border-gray-500"
                value={role}
                onChange={(e) => setRole(e.target.value)}
              >
                {ALL_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {ROLE_META[r].label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            disabled={loading}
            className="mt-2 w-full rounded-xl bg-gray-900 py-3.5 text-sm font-bold text-white shadow-lg shadow-gray-200 transition-all hover:bg-gray-800 disabled:opacity-50 dark:bg-white dark:text-gray-900 dark:shadow-none dark:hover:bg-gray-100"
          >
            {loading ? "Sending..." : "Send Invitation"}
          </button>
        </form>
      </div>
    </Modal>
  );
}
