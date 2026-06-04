"use client";

import { signIn, useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import Link from "next/link";

export default function LoginPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (status === "authenticated") {
      router.replace("/dashboard/projects");
    }
  }, [status, router]);

  if (status === "loading" || status === "authenticated") {
    return (
      <div className="relative flex min-h-screen items-center justify-center bg-[#FAFAFA]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
          <p className="text-xs font-bold text-slate-500">Checking session...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#FAFAFA]">
      {/* Background Gradients */}
      <div className="gradient-hero absolute inset-0 pointer-events-none" />
      <div className="absolute left-1/3 top-1/3 h-96 w-96 rounded-full bg-blue-500/5 blur-3xl animate-float pointer-events-none" />
      <div className="absolute right-1/3 bottom-1/3 h-96 w-96 rounded-full bg-indigo-500/5 blur-3xl animate-float pointer-events-none" style={{ animationDelay: "2s" }} />

      <div className="relative z-10 w-full max-w-md px-6 animate-fadeIn">
        {/* Logo & Header */}
        <div className="mb-8 text-center">
          <Link href="/" className="inline-flex flex-col items-center group">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-600 shadow-lg shadow-blue-500/25 transition-transform group-hover:scale-105">
              <svg className="h-6 w-6 text-white" viewBox="0 0 24 24" fill="currentColor">
                <path d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Welcome to AppForge</h1>
            <p className="mt-2 text-xs font-semibold text-slate-500">Sign in to start building apps from JSON</p>
          </Link>
        </div>

        {/* Login Card */}
        <div className="rounded-3xl border border-slate-200/80 bg-white p-8 shadow-xl shadow-slate-200/40 space-y-6">
          <button
            onClick={() => signIn("google", { callbackUrl: "/dashboard/projects" })}
            className="flex w-full items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white px-6 py-3.5 text-xs font-bold text-slate-700 
                       shadow-sm transition-all duration-200 hover:bg-slate-50 hover:border-slate-300"
          >
            <svg className="h-4.5 w-4.5" viewBox="0 0 24 24">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4" />
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
            </svg>
            Continue with Google
          </button>

          <p className="text-[10px] text-center text-slate-400 font-semibold leading-relaxed">
            By signing in, you agree to our <span className="text-slate-500 underline cursor-pointer">Terms of Service</span> and <span className="text-slate-500 underline cursor-pointer">Privacy Policy</span>
          </p>
        </div>

        {/* Back Link */}
        <div className="mt-8 text-center">
          <Link href="/" className="text-xs font-bold text-slate-500 transition-colors hover:text-slate-800">
            ← Back to home
          </Link>
        </div>
      </div>
    </div>
  );
}
