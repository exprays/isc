"use client"

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function OnboardingPage() {
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);

    const slug = name.toLowerCase().replace(/ /g, "-").replace(/[^\w-]/g, "");

    const res = await fetch("/api/orgs", {
      method: "POST",
      body: JSON.stringify({ name, slug }),
      headers: { "Content-Type": "application/json" },
    });

    if (res.ok) {
      const { org } = await res.json();
      router.push(`/dashboard/${org.slug}`);
    } else {
      setLoading(false);
      alert("Failed to create tenant");
    }
  }

  return (
    <main className="min-h-screen flex flex-col md:flex-row bg-[var(--isc-canvas)] text-[var(--isc-near-black)]">
      {/* Visual Column */}
      <div className="hidden md:flex md:w-1/2 bg-[var(--isc-dark-sage)] text-[var(--isc-canvas)] p-12 lg:p-24 flex-col justify-between relative overflow-hidden">
        <div className="absolute inset-0 opacity-10 pointer-events-none text-[var(--isc-sage)] font-display text-[15rem] leading-none select-none break-all -rotate-12 translate-x-12 translate-y-24">
          TENANT_INITIALIZATION_V0.1
        </div>

        <div className="relative z-10">
          <Link href="/" className="inline-flex items-center gap-2 mb-24 group">
            <div className="w-8 h-8 bg-[var(--isc-sage)] text-[var(--isc-dark-sage)] flex items-center justify-center font-bold rounded-sm">I</div>
            <span className="font-display font-bold tracking-tighter text-xl">ISC_CORE</span>
          </Link>

          <h2 className="font-display text-5xl lg:text-7xl font-bold leading-none tracking-tight mb-8 uppercase">
            Define Your <br />
            <span className="text-[var(--isc-sage)]">Workspace.</span>
          </h2>
          <p className="max-w-md text-lg opacity-60 leading-relaxed">
            Every tenant is an isolated logical sandbox for your signal processing infrastructure.
          </p>
        </div>

        <div className="relative z-10 font-display text-[10px] uppercase tracking-[0.4em] font-bold text-[var(--isc-sage)]">
          // PROVISIONING_PROTOCOL_ONLINE
        </div>
      </div>

      {/* Form Column */}
      <div className="flex-1 flex flex-col justify-center items-center p-8 md:p-24 animate-in fade-in slide-in-from-right-4 duration-700">
        <div className="w-full max-w-sm">
          <div className="mb-12">
            <div className="font-display text-[10px] uppercase tracking-[0.3em] font-bold text-[var(--isc-dark-sage)] mb-4">
              PHASE: 02_BOOTSTRAP
            </div>
            <h1 className="text-3xl font-display font-bold text-[var(--isc-dark-sage)]">Initialize Tenant.</h1>
          </div>

          <form onSubmit={handleSubmit} className="space-y-8">
            <div className="space-y-1">
              <label className="font-display text-[10px] uppercase tracking-widest font-bold text-[var(--isc-near-black)]/40 ml-1">
                TENANT_IDENTIFIER
              </label>
              <input
                type="text"
                placeholder="e.g. CORE_OPERATIONS"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                autoFocus
                className="w-full px-4 py-4 bg-white border border-[var(--isc-dark-sage)]/10 focus:border-[var(--isc-sage)] focus:ring-1 focus:ring-[var(--isc-sage)] outline-none transition-all font-display text-lg appearance-none rounded-none tracking-tight"
              />
              <p className="text-[10px] text-[var(--isc-near-black)]/30 font-display mt-2 px-1">
                This will be used to generate your workspace URL.
              </p>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-5 bg-[var(--isc-dark-sage)] text-[var(--isc-sage)] font-display text-xs uppercase tracking-widest font-bold shadow-xl hover:shadow-[var(--isc-sage)]/20 transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed group"
            >
              {loading ? "INITIALIZING_TENANT..." : "CREATE_TENANT_WORKSPACE()"}
            </button>
          </form>

          <p className="mt-12 text-[10px] uppercase tracking-widest font-bold text-[var(--isc-near-black)]/20 text-center">
            Integrated Signal Core © 2026
          </p>
        </div>
      </div>
    </main>
  );
}
