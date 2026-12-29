"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import { CheckCircle2, LifeBuoy, X } from "lucide-react";

type IssueType = "FORGOT_PASSWORD" | "MISSING_CREDENTIALS" | "ACCOUNT_LOCKED" | "ACCESS_ISSUE";

export default function ContactAdminModal({
  prefillEmail = "",
  buttonLabel = "Contact Admin",
  buttonClassName = "",
}: {
  prefillEmail?: string;
  buttonLabel?: string;
  buttonClassName?: string;
}) {
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [ticketNumber, setTicketNumber] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: "",
    email: prefillEmail,
    employeeId: "",
    issueType: "FORGOT_PASSWORD" as IssueType,
    message: "",
  });

  const openModal = () => {
    setTicketNumber(null);
    setForm((prev) => ({
      ...prev,
      email: prefillEmail || prev.email,
    }));
    setOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/contact-admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Could not submit support request");
      setTicketNumber(data.ticketNumber);
      toast.success(`Admin notified (Ticket ${data.ticketNumber})`);
      setForm({
        name: "",
        email: "",
        employeeId: "",
        issueType: "FORGOT_PASSWORD",
        message: "",
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Request failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={openModal}
        className={
          buttonClassName ||
          "inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-white px-2.5 py-1.5 text-[11px] font-bold text-amber-900 shadow-2xs transition hover:bg-amber-100 dark:border-amber-800 dark:bg-gray-900 dark:text-amber-200 dark:hover:bg-amber-950/60"
        }
      >
        <LifeBuoy size={13} />
        {buttonLabel}
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-2xl dark:border-gray-800 dark:bg-gray-900">
            <div className="mb-4 flex items-center justify-between border-b border-gray-100 pb-3 dark:border-gray-800">
              <div>
                <h2 className="text-base font-bold text-gray-900 dark:text-white">
                  Contact System Admin
                </h2>
                <p className="text-[11px] text-gray-500 dark:text-gray-400">
                  In-built credential &amp; login help request (no external email needed)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                <X size={16} />
              </button>
            </div>

            {ticketNumber ? (
              <div className="space-y-4 py-4 text-center">
                <CheckCircle2 size={36} className="mx-auto text-emerald-600" />
                <div>
                  <p className="text-sm font-bold text-gray-900 dark:text-white">
                    Request Logged for System Admin
                  </p>
                  <p className="mt-1 text-xs text-gray-600 dark:text-gray-300">
                    Reference Ticket:{" "}
                    <span className="rounded bg-emerald-50 px-2 py-0.5 font-mono font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                      {ticketNumber}
                    </span>
                  </p>
                  <p className="mt-2 text-[11px] text-gray-500">
                    System Admin and Corporate Ops have received an in-app notification to reset or provision your credentials.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="w-full rounded-xl bg-gray-900 py-2.5 text-xs font-bold text-white dark:bg-white dark:text-gray-900"
                >
                  Back to Sign In
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3 text-xs">
                <div>
                  <label className="mb-1 block font-semibold text-gray-700 dark:text-gray-300">
                    Full Name
                  </label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Your full name"
                    className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-950 dark:text-white"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="mb-1 block font-semibold text-gray-700 dark:text-gray-300">
                      Corporate Email
                    </label>
                    <input
                      required
                      type="email"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      placeholder="name@kernl.it"
                      className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-950 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-gray-700 dark:text-gray-300">
                      Employee ID (Optional)
                    </label>
                    <input
                      value={form.employeeId}
                      onChange={(e) => setForm({ ...form, employeeId: e.target.value })}
                      placeholder="EMP-011"
                      className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-950 dark:text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block font-semibold text-gray-700 dark:text-gray-300">
                    Issue Type
                  </label>
                  <select
                    value={form.issueType}
                    onChange={(e) =>
                      setForm({ ...form, issueType: e.target.value as IssueType })
                    }
                    className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-950 dark:text-white"
                  >
                    <option value="FORGOT_PASSWORD">Forgot / Reset Password</option>
                    <option value="MISSING_CREDENTIALS">Missing Corporate Credentials</option>
                    <option value="ACCOUNT_LOCKED">Account Temporarily Locked</option>
                    <option value="ACCESS_ISSUE">Wrong Department / Access Problem</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block font-semibold text-gray-700 dark:text-gray-300">
                    Details
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    placeholder="Briefly explain what happened when signing in..."
                    className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-950 dark:text-white"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="rounded-xl border border-gray-200 px-3.5 py-2 font-semibold text-gray-700 dark:border-gray-700 dark:text-gray-300"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="rounded-xl bg-gray-900 px-4 py-2 font-bold text-white hover:bg-gray-800 disabled:opacity-50 dark:bg-white dark:text-gray-900"
                  >
                    {submitting ? "Sending..." : "Send to Admin"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
