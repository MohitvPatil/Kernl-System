import { Suspense } from "react";
import Link from "next/link";
import LoginForm from "@/components/forms/LoginForm";
import ContactAdminModal from "@/components/forms/ContactAdminModal";
import { ShieldAlert } from "lucide-react";

export default function LoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-100 p-4 dark:bg-gray-950">
      <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-8 shadow-lg dark:border-gray-800 dark:bg-gray-900">
        <div className="mb-6">
          <div className="mb-2 inline-flex items-center gap-2 rounded-lg bg-gray-100 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-gray-700 dark:bg-gray-800 dark:text-gray-300">
            Kernl Internal System
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
            Sign in to your account
          </h1>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            Use your corporate email (<span className="font-mono">firstname@kernl.department</span>) and password.
          </p>
        </div>

        <Suspense fallback={null}>
          <LoginForm />
        </Suspense>

        <div className="mt-4 flex items-start justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-3 text-xs text-amber-900 dark:border-amber-900/40 dark:bg-amber-950/30 dark:text-amber-200">
          <div className="flex items-start gap-2.5">
            <ShieldAlert size={15} className="mt-0.5 shrink-0 text-amber-600 dark:text-amber-400" />
            <div>
              <p className="font-semibold">Having trouble or don&apos;t have credentials?</p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-amber-800/90 dark:text-amber-200/80">
                Send an in-built request directly to your <strong>System Admin</strong> to provision
                or reset your login.
              </p>
            </div>
          </div>
          <ContactAdminModal buttonLabel="Contact Admin" />
        </div>

        <p className="mt-4 text-center text-xs text-gray-500 dark:text-gray-400">
          Already received an invite from Admin / HR?{" "}
          <Link href="/register" className="font-semibold text-gray-900 hover:underline dark:text-white">
            Activate your Employee ID
          </Link>
        </p>
      </div>
    </div>
  );
}
