"use client";

import { useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { ShieldCheck, Mail, ArrowRight, CheckCircle, Loader2, AlertTriangle, Lock } from "lucide-react";
import Link from "next/link";

function LoginForm() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const callbackError = searchParams.get("error");
  const redirectTo    = searchParams.get("redirect") ?? "/dashboard";

  const [mode,      setMode]      = useState<"login" | "register">("login");
  const [email,     setEmail]     = useState("");
  const [password,  setPassword]  = useState("");
  const [loading,   setLoading]   = useState(false);
  const [error,     setError]     = useState(callbackError ?? "");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || !password) return;
    setLoading(true);
    setError("");

    try {
      const res = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Authentication failed");
        setLoading(false);
        return;
      }

      router.push(redirectTo);
      router.refresh();
      
    } catch (err) {
      setError("An unexpected error occurred");
      setLoading(false);
    }
  }

  return (
    <div className="card p-8 animate-fade-in">
      <h1 className="text-xl font-bold mb-1">
        {mode === "login" ? "Sign in to GSTGuard" : "Create an account"}
      </h1>
      <p className="text-sm text-slate-500 mb-7">
        {mode === "login" 
          ? "Welcome back. Please enter your details." 
          : "Start checking GST invoices instantly."}
      </p>

      {error && (
        <div className="flex items-start gap-2.5 p-3 rounded-lg border border-red-500/20 bg-red-500/6 mb-5">
          <AlertTriangle size={13} className="text-red-400 mt-0.5 shrink-0" />
          <p className="text-xs text-red-300 font-mono">{decodeURIComponent(error)}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="label block mb-1.5">Email address</label>
          <div className="relative">
            <Mail size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-600 pointer-events-none" />
            <input
              type="email"
              value={email}
              onChange={(e) => { setEmail(e.target.value); setError(""); }}
              placeholder="you@company.com"
              required
              className="input pl-9"
            />
          </div>
        </div>

        <div>
          <label className="label block mb-1.5">Password</label>
          <div className="relative">
            <Lock size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-600 pointer-events-none" />
            <input
              type="password"
              value={password}
              onChange={(e) => { setPassword(e.target.value); setError(""); }}
              placeholder="••••••••"
              required
              minLength={6}
              className="input pl-9"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading || !email.trim() || !password}
          className="btn-gold w-full justify-center disabled:cursor-not-allowed disabled:opacity-40"
        >
          {loading ? (
            <><Loader2 size={14} className="animate-spin" /> Please wait…</>
          ) : (
             <>{mode === "login" ? "Sign in" : "Create account"} <ArrowRight size={14} /></>
          )}
        </button>
      </form>

      <div className="mt-5 text-center">
        <button 
          onClick={() => {
            setMode(mode === "login" ? "register" : "login");
            setError("");
          }}
          className="text-xs text-slate-400 hover:text-slate-200 transition-colors"
        >
          {mode === "login" 
            ? "Don't have an account? Sign up" 
            : "Already have an account? Sign in"}
        </button>
      </div>

      <div className="mt-6 space-y-1.5 pt-5 border-t" style={{ borderColor: "rgba(255,255,255,0.06)" }}>
        {[
          "10 free analyses on signup",
          "Invoice files never stored",
          "No credit card required",
        ].map((t) => (
          <p key={t} className="flex items-center gap-2 text-[11px] text-slate-600 font-mono">
            <CheckCircle size={10} className="text-emerald-500/60 shrink-0" />
            {t}
          </p>
        ))}
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-[#080c14] flex items-center justify-center px-4 relative">
      <div className="pointer-events-none fixed inset-0 bg-grid opacity-100" />
      <div className="pointer-events-none fixed inset-0 bg-vignette" />

      <div className="relative z-10 w-full max-w-sm">
        {/* Logo */}
        <div className="flex items-center justify-center gap-2.5 mb-10">
          <div className="w-9 h-9 rounded-xl bg-[#f59e0b] flex items-center justify-center shadow-[0_0_20px_rgba(245,158,11,0.45)]">
            <ShieldCheck size={18} className="text-[#080c14]" />
          </div>
          <span className="font-bold text-xl tracking-tight">GSTGuard</span>
        </div>

        <Suspense
          fallback={
            <div className="card p-8 flex items-center justify-center">
              <Loader2 size={20} className="animate-spin text-slate-600" />
            </div>
          }
        >
          <LoginForm />
        </Suspense>

        <p className="text-center text-xs text-slate-700 mt-6">
          By continuing, you agree to our{" "}
          <Link href="/privacy" className="text-slate-500 hover:text-slate-400 underline">
            Privacy Policy
          </Link>
        </p>
      </div>
    </div>
  );
}
