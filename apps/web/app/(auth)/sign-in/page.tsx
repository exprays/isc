"use client"

import { createClient } from "@/lib/supabase/client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AuthBranding } from "@/components/AuthBranding";

export default function SignInPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const supabase = createClient();

  async function handleSignIn(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }
    router.push("/dashboard");
  }

  return (
    <main className="h-screen overflow-hidden flex flex-col md:flex-row bg-[var(--isc-canvas)] text-[var(--isc-near-black)]">
      <AuthBranding type="sign-in" />

      {/* Form Column */}
      <div className="flex-1 flex flex-col justify-center items-center p-6 lg:p-12 bg-[var(--isc-canvas)]">
        <div className="w-full max-w-sm">
          <div className="mb-12">
            <div className="font-display text-[10px] uppercase tracking-[0.3em] font-bold text-[var(--isc-dark-sage)] mb-4">
              AUTHENTICATION_SEQUENCE: 001
            </div>
            <h1 className="text-3xl font-display font-bold text-[var(--isc-dark-sage)]">Welcome Back.</h1>
          </div>

          <form onSubmit={handleSignIn} className="space-y-6">
            {error && (
              <div className="bg-[var(--isc-alert)]/10 border border-[var(--isc-alert)] p-4 text-[var(--isc-alert)] text-xs font-display flex gap-3 items-center">
                <span className="text-lg">!</span>
                {error}
              </div>
            )}

            <div className="space-y-1">
              <label className="font-display text-[10px] uppercase tracking-widest font-bold text-[var(--isc-near-black)]/40 ml-1">
                E_MAIL_ADDRESS
              </label>
              <input
                type="email"
                placeholder="operator@isc.dev"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full px-4 py-3 bg-white border border-[var(--isc-dark-sage)]/10 focus:border-[var(--isc-sage)] focus:ring-1 focus:ring-[var(--isc-sage)] outline-none transition-all font-display text-sm appearance-none rounded-none"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between items-center px-1">
                <label className="font-display text-[10px] uppercase tracking-widest font-bold text-[var(--isc-near-black)]/40">
                  SECURE_PASSWORD
                </label>
                <Link href="/forgot-password" className="font-display text-[9px] uppercase tracking-widest font-bold text-[var(--isc-dark-sage)]/60 hover:text-[var(--isc-dark-sage)] mt-1">
                  Forgot?
                </Link>
              </div>
              <input
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full px-4 py-3 bg-white border border-[var(--isc-dark-sage)]/10 focus:border-[var(--isc-sage)] focus:ring-1 focus:ring-[var(--isc-sage)] outline-none transition-all font-display text-sm appearance-none rounded-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 bg-[var(--isc-dark-sage)] text-[var(--isc-sage)] font-display text-xs uppercase tracking-widest font-bold shadow-xl hover:shadow-[var(--isc-sage)]/40 hover:bg-[var(--isc-near-black)] transition-all duration-300 hover:-translate-y-1 active:translate-y-0 disabled:opacity-50 disabled:cursor-not-allowed group"
            >
              <span className="flex items-center justify-center gap-2">
                {loading ? "AUTHENTICATING..." : "INITIATE_SESSION()"}
                {!loading && <span className="group-hover:translate-x-1 transition-transform">→</span>}
              </span>
            </button>
          </form>

          <div className="mt-12 pt-8 border-t border-[var(--isc-dark-sage)]/5 text-center">
            <p className="font-display text-[11px] text-[var(--isc-near-black)]/40 uppercase tracking-widest font-bold">
              New to the platform?{" "}
              <Link href="/sign-up" className="text-[var(--isc-dark-sage)] hover:underline ml-2">
                Join_the_Network →
              </Link>
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
