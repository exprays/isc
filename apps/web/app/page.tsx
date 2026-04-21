"use client";

import Link from "next/link";
import { useState, useEffect } from "react";

export default function LandingPage() {
  const [activeSignal, setActiveSignal] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveSignal((prev) => (prev + 1) % 3);
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen bg-[var(--isc-canvas)] text-[var(--isc-near-black)] selection:bg-[var(--isc-sage)] selection:text-[var(--isc-dark-sage)]">
      {/* Dynamic Background Pattern */}
      <div className="fixed inset-0 pointer-events-none opacity-20 z-0">
        <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M 40 0 L 0 0 0 40" fill="none" stroke="var(--isc-dark-sage)" strokeWidth="0.5" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#grid)" />
        </svg>
      </div>

      {/* Navigation */}
      <nav className="relative z-50 flex justify-between items-center px-6 py-4 border-b border-[var(--isc-dark-sage)]/10 backdrop-blur-md bg-[var(--isc-canvas)]/80 sticky top-0">
        <div className="flex items-center gap-2 group cursor-pointer">
          <div className="w-8 h-8 bg-[var(--isc-dark-sage)] flex items-center justify-center text-[var(--isc-sage)] font-bold text-lg rounded-sm transform transition-transform group-hover:rotate-90">
            I
          </div>
          <span className="font-display font-bold text-xl tracking-tighter text-[var(--isc-dark-sage)]">
            ISC_CORE
          </span>
        </div>
        
        <div className="hidden md:flex items-center gap-8 font-display text-xs uppercase tracking-widest font-semibold">
          <Link href="/signals" className="hover:text-[var(--isc-sage)] transition-colors">Signals</Link>
          <Link href="/pipelines" className="hover:text-[var(--isc-sage)] transition-colors">Pipelines</Link>
          <Link href="/docs" className="hover:text-[var(--isc-sage)] transition-colors">Documentation</Link>
          <Link href="/pricing" className="hover:text-[var(--isc-sage)] transition-colors">Pricing</Link>
        </div>

        <div className="flex items-center gap-4">
          <Link href="/sign-in" className="font-display text-xs uppercase tracking-widest font-bold px-4 py-2 hover:bg-[var(--isc-dark-sage)]/5 transition-colors">
            Login
          </Link>
          <Link href="/sign-up" className="bg-[var(--isc-dark-sage)] text-[var(--isc-sage)] font-display text-xs uppercase tracking-widest font-bold px-6 py-2.5 rounded-sm shadow-xl hover:shadow-[var(--isc-sage)]/20 transition-all hover:-translate-y-0.5 active:translate-y-0">
            Initialize()
          </Link>
        </div>
      </nav>

      <main className="relative z-10">
        {/* Hero Section */}
        <section className="max-w-7xl mx-auto px-6 pt-24 pb-32 flex flex-col items-center text-center">
          <div className="inline-flex items-center gap-3 px-3 py-1 rounded-full border border-[var(--isc-sage)] bg-white/50 backdrop-blur-sm mb-8 animate-fade-in">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--isc-dark-sage)] opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-[var(--isc-dark-sage)]"></span>
            </span>
            <span className="font-display text-[10px] uppercase tracking-[0.2em] font-bold text-[var(--isc-dark-sage)]">
              System_Status: Operational_v0.4.0
            </span>
          </div>

          <h1 className="font-display text-6xl md:text-8xl font-bold tracking-tighter leading-[0.85] text-[var(--isc-dark-sage)] mb-8">
            INFRASTRUCTURE <br />
            <span className="text-[var(--isc-sage)]">FOR REAL-TIME</span> <br />
            SIGNAL INTEL
          </h1>

          <p className="max-w-2xl text-xl text-[var(--isc-near-black)]/70 mb-12 leading-relaxed">
            ISC is the infrastructure layer that makes every signal your system emits legible, routable, and actionable. 
            <span className="text-[var(--isc-dark-sage)] font-semibold"> Turn raw events into intelligence.</span>
          </p>

          <div className="flex flex-col sm:flex-row gap-4 items-center">
            <Link href="/sign-up" className="w-full sm:w-auto bg-[var(--isc-dark-sage)] text-[var(--isc-sage)] font-display text-sm uppercase tracking-widest font-bold px-10 py-5 rounded-sm shadow-2xl hover:scale-105 transition-all">
              Start_Building_Session
            </Link>
            <div className="font-display text-[10px] uppercase tracking-widest text-[var(--isc-near-black)]/40 font-bold px-4">
              // NO CREDIT CARD REQUIRED
            </div>
          </div>
        </section>

        {/* Signal Flow Visualizer (CSS only) */}
        <section className="h-48 border-y border-[var(--isc-dark-sage)]/10 bg-white/30 backdrop-blur-sm flex items-center justify-center overflow-hidden relative">
          <div className="absolute inset-0 flex items-center justify-around opacity-20 pointer-events-none">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-full w-px bg-gradient-to-b from-transparent via-[var(--isc-dark-sage)] to-transparent" />
            ))}
          </div>
          
          <div className="flex gap-12 items-center animate-marquee whitespace-nowrap">
            <SignalBadge type="WEBHOOK" id="SIG_492" color="var(--isc-sage)" />
            <SignalBadge type="RETRY" id="SIG_118" color="#f5a623" />
            <SignalBadge type="ALERT" id="SIG_902" color="var(--isc-alert)" />
            <SignalBadge type="INGEST" id="SIG_551" color="var(--isc-dark-sage)" />
            <SignalBadge type="WEBHOOK" id="SIG_882" color="var(--isc-sage)" />
            <SignalBadge type="SUCCESS" id="SIG_203" color="var(--isc-dark-sage)" />
          </div>
        </section>

        {/* The SIGIL Section */}
        <section className="py-32 bg-[var(--isc-dark-sage)] text-[var(--isc-canvas)] relative overflow-hidden">
          <div className="absolute top-0 right-0 w-1/2 h-full opacity-5 pointer-events-none font-display text-[15rem] leading-none select-none break-all -rotate-12 translate-x-24">
            SIGIL_ENGINE_CORE_ASSERT_VALIDATE_FLOW
          </div>

          <div className="max-w-7xl mx-auto px-6 grid md:grid-cols-2 gap-16 items-center">
            <div className="order-2 md:order-1">
              <div className="bg-black/40 backdrop-blur-xl border border-white/10 rounded-lg p-1 overflow-hidden shadow-2xl">
                <div className="bg-black/20 px-4 py-2 border-b border-white/5 flex items-center justify-between">
                  <span className="font-display text-[10px] uppercase tracking-widest text-white/40">sigil_assertion.yaml</span>
                  <div className="flex gap-1.5">
                    <div className="w-2 h-2 rounded-full bg-white/10" />
                    <div className="w-2 h-2 rounded-full bg-white/10" />
                    <div className="w-2 h-2 rounded-full bg-white/10" />
                  </div>
                </div>
                <pre className="p-6 font-display text-xs md:text-sm leading-relaxed overflow-x-auto text-[var(--isc-sage)]">
                  <code>{`version: sigil/v1
name: payment-integrity
assertions:
  - id: check_stripe_amount
    match:
      source: stripe.event
      type: payment_intent.succeeded
    expect:
      - field: payload.amount
        op: gt
        value: 0
    on_fail: alert(high_pri)`}</code>
                </pre>
              </div>
            </div>

            <div className="order-1 md:order-2">
              <div className="font-display text-xs uppercase tracking-[0.3em] font-bold text-[var(--isc-sage)] mb-4">
                01 // THE_SIGIL_ENGINE
              </div>
              <h2 className="text-4xl md:text-5xl font-display font-bold leading-tight mb-6">
                CODE_LESS. <br />
                ASSERT_MORE.
              </h2>
              <p className="text-xl text-[var(--isc-canvas)]/60 leading-relaxed mb-8">
                SIGIL is our YAML-based CEL writer. Define complex processing logic, 
                validation rules, and routing conditions without writing a single line of procedural code.
              </p>
              <ul className="space-y-4">
                <li className="flex items-start gap-4">
                  <div className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[var(--isc-sage)]" />
                  <span className="text-sm">CEL-powered expression engine for sub-millisecond evaluation.</span>
                </li>
                <li className="flex items-start gap-4">
                  <div className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[var(--isc-sage)]" />
                  <span className="text-sm">Real-time drift detection and schema validation.</span>
                </li>
                <li className="flex items-start gap-4">
                  <div className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[var(--isc-sage)]" />
                  <span className="text-sm">Immutable versioning for sensitive production flows.</span>
                </li>
              </ul>
            </div>
          </div>
        </section>

        {/* Product Grid */}
        <section className="py-32 max-w-7xl mx-auto px-6">
          <div className="grid md:grid-cols-3 gap-8">
            <ProductCard 
              num="01"
              title="SIGNALS"
              subtitle="Ingestion_&_Stream"
              desc="Universal capture with live shape inference. See your system breathe in real-time."
              features={["Virtualized Stream", "Causal Tracing", "D3 Lineage"]}
            />
            <ProductCard 
              num="02"
              title="INTEGRATION"
              subtitle="Connectivity_Fabric"
              desc="Two-way connectors for Stripe, GitHub, Slack, and more. With adaptive retry intelligence."
              features={["At-least-once", "Health Mapping", "Credential Vault"]}
            />
            <ProductCard 
              num="03"
              title="UNITS"
              subtitle="Processing_Primitives"
              desc="Visual DAG builder for complex signal pipelines. Drag, drop, and deploy."
              features={["Visual Flow Canvas", "Logic Units", "One-click Deploy"]}
            />
          </div>
        </section>

        {/* Lab Section CTA */}
        <section className="px-6 pb-32">
          <div className="max-w-7xl mx-auto bg-white border border-[var(--isc-dark-sage)]/10 rounded-2xl p-12 md:p-24 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-96 h-96 bg-[var(--isc-sage)]/10 blur-[120px] -translate-y-1/2 translate-x-1/2" />
            
            <div className="relative z-10 max-w-2xl">
              <div className="font-display text-xs uppercase tracking-[0.3em] font-bold text-[var(--isc-dark-sage)] mb-6 opacity-40">
                LABS // THE_TIME_MACHINE
              </div>
              <h2 className="text-5xl md:text-6xl font-display font-bold text-[var(--isc-dark-sage)] leading-[0.9] mb-8">
                REPLAY CAUSALITY. <br />
                FIX THE FUTURE.
              </h2>
              <p className="text-xl text-[var(--isc-near-black)]/60 leading-relaxed mb-12">
                Fork your production traffic into isolated Lab sessions. 
                Replay signals through different pipeline versions and visualize the impact before it hits users.
              </p>
              <Link href="/labs" className="inline-flex items-center gap-4 bg-[var(--isc-dark-sage)] text-[var(--isc-sage)] font-display text-xs uppercase tracking-widest font-bold px-8 py-4 rounded-sm hover:-translate-y-1 transition-all group">
                Enter_Sandbox_Mode
                <span className="group-hover:translate-x-1 transition-transform">→</span>
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-[var(--isc-dark-sage)]/10 bg-white py-24">
        <div className="max-w-7xl mx-auto px-6 grid md:grid-cols-4 gap-12">
          <div className="col-span-2">
            <div className="font-display font-bold text-2xl tracking-tighter text-[var(--isc-dark-sage)] mb-6">
              ISC_
            </div>
            <p className="text-[var(--isc-near-black)]/40 max-w-sm text-sm leading-relaxed">
              Built for platform teams that demand total observability and control over their distributed signal fabric. 
              Integrated Signal Core is a product of ISC Infrastructure Group.
            </p>
          </div>
          <div>
            <h4 className="font-display text-[10px] uppercase tracking-widest font-bold text-[var(--isc-near-black)] mb-6">Resources</h4>
            <ul className="space-y-4 text-sm text-[var(--isc-near-black)]/60">
              <li><Link href="/docs" className="hover:text-[var(--isc-dark-sage)]">Documentation</Link></li>
              <li><Link href="/api-reference" className="hover:text-[var(--isc-dark-sage)]">API Reference</Link></li>
              <li><Link href="/sdk" className="hover:text-[var(--isc-dark-sage)]">SDKs</Link></li>
              <li><Link href="/status" className="hover:text-[var(--isc-dark-sage)]">Network Status</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="font-display text-[10px] uppercase tracking-widest font-bold text-[var(--isc-near-black)] mb-6">Connect</h4>
            <ul className="space-y-4 text-sm text-[var(--isc-near-black)]/60">
              <li><Link href="https://github.com/isc" className="hover:text-[var(--isc-dark-sage)]">GitHub</Link></li>
              <li><Link href="https://twitter.com/isc" className="hover:text-[var(--isc-dark-sage)]">Twitter / X</Link></li>
              <li><Link href="mailto:hello@isc.dev" className="hover:text-[var(--isc-dark-sage)]">Contact Sales</Link></li>
            </ul>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-6 mt-24 pt-12 border-t border-[var(--isc-dark-sage)]/5 flex justify-between items-center text-[10px] font-display font-bold text-[var(--isc-near-black)]/30 uppercase tracking-[0.2em]">
          <div>© 2024 ISC_CORE // ALL RIGHTS RESERVED</div>
          <div>EST_2026 // SYSTEM_STABLE</div>
        </div>
      </footer>

      <style jsx global>{`
        @keyframes marquee {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
        .animate-marquee {
          animation: marquee 20s linear infinite;
        }
        .animate-fade-in {
          animation: fadeIn 0.8s ease-out forwards;
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}

function SignalBadge({ type, id, color }: { type: string; id: string; color: string }) {
  return (
    <div className="flex items-center gap-3 bg-white px-4 py-2 border border-[var(--isc-dark-sage)]/10 rounded-sm shadow-sm">
      <div className="w-1.5 h-1.5 rounded-full" style={{ background: color }} />
      <span className="font-display text-[10px] font-bold text-[var(--isc-near-black)]/40">{id}</span>
      <span className="font-display text-[10px] font-bold tracking-widest">{type}</span>
    </div>
  );
}

function ProductCard({ num, title, subtitle, desc, features }: { num: string; title: string; subtitle: string; desc: string; features: string[] }) {
  return (
    <div className="group p-8 border border-[var(--isc-dark-sage)]/10 hover:border-[var(--isc-sage)] transition-all bg-white hover:shadow-2xl hover:-translate-y-1 relative">
      <div className="font-display text-[4rem] font-bold text-[var(--isc-dark-sage)]/5 absolute top-0 right-4 leading-none select-none">
        {num}
      </div>
      <div className="font-display text-[10px] font-bold text-[var(--isc-sage)] mb-2 tracking-[0.3em]">
        {subtitle}
      </div>
      <h3 className="font-display text-2xl font-bold text-[var(--isc-dark-sage)] mb-4">{title}</h3>
      <p className="text-sm text-[var(--isc-near-black)]/60 leading-relaxed mb-8">
        {desc}
      </p>
      <ul className="space-y-2">
        {features.map((f, i) => (
          <li key={i} className="font-display text-[9px] uppercase tracking-widest font-bold text-[var(--isc-near-black)]/30 group-hover:text-[var(--isc-dark-sage)] transition-colors">
            - {f}
          </li>
        ))}
      </ul>
    </div>
  );
}
