"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { login } from "@/services/authService";
import ContactAdminModal from "@/components/forms/ContactAdminModal";
import toast from "react-hot-toast";
import { AlertCircle, Eye, EyeOff, Lock, Mail, ShieldCheck } from "lucide-react";

export default function LoginForm() {
  const searchParams = useSearchParams();
  const isSuspendedRedirect = searchParams.get("suspended") === "1";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mfaCode, setMfaCode] = useState("");
  const [mfaRequired, setMfaRequired] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(
    isSuspendedRedirect
      ? "You are suspended. You cannot access the system — please contact System Admin or HR."
      : ""
  );

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const data = await login({
        email: email.trim(),
        password,
        ...(mfaCode.trim() ? { mfaCode: mfaCode.trim() } : {}),
      });
      localStorage.setItem("user", JSON.stringify(data.user));
      toast.success(`Signed in as ${data.user.name}`);
      const nextParam = searchParams.get("next");
      const target =
        nextParam && nextParam.startsWith("/") && !nextParam.startsWith("//")
          ? nextParam
          : "/dashboard";
      window.location.assign(target);
    } catch (err: unknown) {
      const payload = (err as { response?: { data?: { message?: string; mfaRequired?: boolean } } })
        ?.response?.data;
      if (payload?.mfaRequired) {
        setMfaRequired(true);
      }
      const message = payload?.message || "Invalid email or password";
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleLogin} className="space-y-4">
      {error && (
        <div className="flex items-start justify-between gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
          <div className="flex items-start gap-2">
            <AlertCircle size={16} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
          <ContactAdminModal
            prefillEmail={email.trim()}
            buttonLabel="Get Help"
            buttonClassName="shrink-0 rounded-lg border border-red-300 bg-white px-2.5 py-1 text-[11px] font-bold text-red-700 hover:bg-red-100 dark:border-red-800 dark:bg-gray-900 dark:text-red-200"
          />
        </div>
      )}

      <div>
        <label className="mb-1.5 block text-xs font-semibold text-gray-600 dark:text-gray-300">
          Corporate Email
        </label>
        <div className="relative">
          <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="email"
            placeholder="firstname@kernl.department"
            className="w-full rounded-xl border border-gray-200 bg-white py-3 pl-10 pr-4 text-sm outline-none transition-all focus:border-gray-900 focus:ring-1 focus:ring-gray-900 dark:border-gray-700 dark:bg-gray-950 dark:text-white dark:focus:border-white"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        <p className="mt-1 text-[11px] text-gray-400">
          Format: <span className="font-mono">firstname@kernl.it</span> /{" "}
          <span className="font-mono">.hr</span> / <span className="font-mono">.finance</span> /{" "}
          <span className="font-mono">.law</span> / <span className="font-mono">.admin</span>
        </p>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-semibold text-gray-600 dark:text-gray-300">
          Password
        </label>
        <div className="relative">
          <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type={showPassword ? "text" : "password"}
            placeholder="Enter your password"
            className="w-full rounded-xl border border-gray-200 bg-white py-3 pl-10 pr-10 text-sm outline-none transition-all focus:border-gray-900 focus:ring-1 focus:ring-gray-900 dark:border-gray-700 dark:bg-gray-950 dark:text-white dark:focus:border-white"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
          >
            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>
      </div>

      {mfaRequired && (
        <div>
          <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300">
            <ShieldCheck size={14} /> 6-Digit Authenticator Code (TOTP MFA)
          </label>
          <input
            type="text"
            inputMode="numeric"
            pattern="\d{6}"
            maxLength={6}
            placeholder="000000"
            value={mfaCode}
            onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
            required
            className="w-full rounded-xl border border-indigo-300 bg-indigo-50/40 px-4 py-3 font-mono text-sm tracking-[0.3em] outline-none focus:border-indigo-600 dark:border-indigo-800 dark:bg-indigo-950/30 dark:text-white"
          />
        </div>
      )}

      <button
        disabled={loading}
        className="w-full rounded-xl bg-gray-900 py-3 text-sm font-bold text-white transition hover:bg-gray-800 disabled:opacity-50 dark:bg-white dark:text-gray-900 dark:hover:bg-gray-200"
      >
        {loading ? "Authenticating..." : "Sign In"}
      </button>
    </form>
  );
}
