"use client"

import { createClient } from "@/lib/supabase/client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function SignUpPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const supabase = createClient();

  async function handleSignUp(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const { error } = await supabase.auth.signUp({ email, password });
    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }
    router.push("/onboarding");
  }

  return (
    <main className="min-h-screen flex flex-col md:flex-row bg-[var(--isc-canvas)] text-[var(--isc-near-black)]">
      {/* Branding Column */}
      <div className="hidden md:flex md:w-1/2 bg-[var(--isc-dark-sage)] text-[var(--isc-canvas)] p-12 lg:p-24 flex-col justify-between relative overflow-hidden">
        {/* Background Decorative Pattern */}
        <div className="absolute inset-0 opacity-10 pointer-events-none text-[var(--isc-sage)] font-display text-[20rem] leading-none select-none break-all -rotate-12 translate-x-12 translate-y-24">
          INITIALIZE_CORE_JOIN_V0.4.0
        </div>

        <div className="relative z-10">
          <Link href="/" className="inline-flex items-center gap-2 mb-24 group">
            <div className="w-8 h-8 bg-[var(--isc-sage)] text-[var(--isc-dark-sage)] flex items-center justify-center font-bold rounded-sm group-hover:rotate-90 transition-transform">I</div>
            <span className="font-display font-bold tracking-tighter text-xl">ISC_CORE</span>
          </Link>

          <h2 className="font-display text-5xl lg:text-7xl font-bold leading-none tracking-tight mb-8">
            JOIN THE <br />
            <span className="text-[var(--isc-sage)]">NETWORK.</span>
          </h2>
          <p className="max-w-md text-lg opacity-60 leading-relaxed">
            Start collecting, processing, and routing system signals at scale. Deploy your first pipeline in minutes.
          </p>
        </div>

        <div className="relative z-10">
          <div className="flex gap-4 items-center mb-6">
            <div className="px-3 py-1 bg-[var(--isc-sage)]/10 border border-[var(--isc-sage)]/30 rounded text-[10px] font-display font-bold text-[var(--isc-sage)]">
              LICENSE: COMMUNITY_EDITION
            </div>
          </div>
          <p className="text-sm font-display opacity-80 max-w-xs">
            Infrastructure for engineers who treat signals as first-class citizens.
          </p>
          <div className="mt-8 font-display text-[10px] uppercase tracking-[0.4em] font-bold text-[var(--isc-sage)]">
            // SIGNAL_CORE_PROCESSED_V1.1
          </div>
        </div>
      </div>

      {/* Form Column */}
      <div className="flex-1 flex flex-col justify-center items-center p-8 md:p-24 bg-[var(--isc-canvas)]">
        <div className="w-full max-w-sm">
          <div className="mb-12">
            <div className="font-display text-[10px] uppercase tracking-[0.3em] font-bold text-[var(--isc-dark-sage)] mb-4">
              REGISTRATION_PROTOCOL: 002
            </div>
            <h1 className="text-3xl font-display font-bold text-[var(--isc-dark-sage)]">Create Account.</h1>
          </div>

          <form onSubmit={handleSignUp} className="space-y-6">
            {error && (
              <div className="bg-[var(--isc-alert)]/10 border border-[var(--isc-alert)] p-4 text-[var(--isc-alert)] text-xs font-display flex gap-3 items-center">
                <span className="text-lg">!</span>
                {error}
              </div>
            )}

            <div className="space-y-1">
              <label className="font-display text-[10px] uppercase tracking-widest font-bold text-[var(--isc-near-black)]/40 ml-1">
                OPERATOR_EMAIL
              </label>
              <input
                type="email"
                placeholder="operator@system.io"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full px-4 py-3 bg-white border border-[var(--isc-dark-sage)]/10 focus:border-[var(--isc-sage)] focus:ring-1 focus:ring-[var(--isc-sage)] outline-none transition-all font-display text-sm appearance-none rounded-none"
              />
            </div>

            <div className="space-y-1">
              <label className="font-display text-[10px] uppercase tracking-widest font-bold text-[var(--isc-near-black)]/40 ml-1">
                CREATE_ACCESS_KEY
              </label>
              <input
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full px-4 py-3 bg-white border border-[var(--isc-dark-sage)]/10 focus:border-[var(--isc-sage)] focus:ring-1 focus:ring-[var(--isc-sage)] outline-none transition-all font-display text-sm appearance-none rounded-none"
              />
              <p className="text-[10px] text-[var(--isc-near-black)]/30 font-display mt-2 px-1">
                Min 8 characters, highly recommended to use a passphrase.
              </p>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 bg-[var(--isc-dark-sage)] text-[var(--isc-sage)] font-display text-xs uppercase tracking-widest font-bold shadow-xl hover:shadow-[var(--isc-sage)]/20 transition-all hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-50 disabled:cursor-not-allowed group"
            >
              <span className="flex items-center justify-center gap-2">
                {loading ? "INITIALIZING..." : "JOIN_CORE_NETWORK()"}
                {!loading && <span className="group-hover:translate-x-1 transition-transform">→</span>}
              </span>
            </button>
          </form>

          <div className="mt-12 pt-8 border-t border-[var(--isc-dark-sage)]/5 text-center">
            <p className="font-display text-[11px] text-[var(--isc-near-black)]/40 uppercase tracking-widest font-bold">
              Already have an account?{" "}
              <Link href="/sign-in" className="text-[var(--isc-dark-sage)] hover:underline ml-2">
                Sign_in_here →
              </Link>
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
