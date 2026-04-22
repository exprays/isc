"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import { ReactFlow, Background, Handle, Position, Node, Edge, MarkerType } from 'reactflow';
import { Activity, FileText, Filter, Database, Zap, GitCommit, Webhook, Workflow, ArrowRightToLine, ArrowRightFromLine } from 'lucide-react';
import 'reactflow/dist/style.css';

const initialNodes: Node[] = [
  // Right Stack
  { id: 'r1', type: 'dagNode', position: { x: 980, y: 80 }, data: { title: "Raw Signal Parser", metric: "0.1 ms", inputs: [{ label: "Input", value: "0.5kb JSON" }], outputs: [{ label: "Output", value: "0.5kb Payload" }], opacity: 'opacity-30', handles: ['bottom'], width: 'w-[280px]', icon: 'Activity' } },
  { id: 'r2', type: 'dagNode', position: { x: 980, y: 220 }, data: { title: "Schema Match", metric: "0.4 ms", inputs: [{ label: "Input", value: "0.5kb Payload" }], outputs: [{ label: "Output", value: "0.49kb Valid" }], opacity: 'opacity-50', handles: ['top', 'bottom'], width: 'w-[280px]', icon: 'FileText' } },
  { id: 'r3', type: 'dagNode', position: { x: 980, y: 360 }, data: { title: "PII Stripper", metric: "1.2 ms", inputs: [{ label: "Input", value: "0.49kb Valid" }], outputs: [{ label: "Output", value: "0.48kb Clean" }], opacity: 'opacity-70', handles: ['top', 'bottom'], width: 'w-[280px]', icon: 'Filter' } },
  { id: 'r4', type: 'dagNode', position: { x: 980, y: 500 }, data: { title: "Enrichment", metric: "2.1 ms", inputs: [{ label: "Input", value: "0.48kb Clean" }], outputs: [{ label: "Output", value: "1.2kb Enriched" }], handles: ['top', 'bottom'], width: 'w-[280px]', icon: 'Database' } },

  // Left Row
  { id: 'l1', type: 'dagNode', position: { x: 20, y: 550 }, data: { title: "Stripe_Event", metric: "4.5k req/s", processes: "+ 8 rules", handles: ['bottom'], width: 'w-[260px]', icon: 'Zap' } },
  { id: 'l2', type: 'dagNode', position: { x: 320, y: 550 }, data: { title: "Github_Push", metric: "1.2k req/s", processes: "+ 12 rules", handles: ['bottom'], width: 'w-[260px]', icon: 'GitCommit' } },
  { id: 'l3', type: 'dagNode', position: { x: 620, y: 550 }, data: { title: "Custom_Ingest", metric: "8.5k req/s", processes: "+ 3 rules", handles: ['bottom'], width: 'w-[260px]', icon: 'Webhook' } },

  // Assembly
  { id: 'a1', type: 'dagNode', position: { x: 800, y: 740 }, data: { title: "Action_Router", metric: "3.8 ms", inputs: [{ label: "Sources", value: "3 streams" }, { label: "Rules", value: "23 active" }], outputs: [{ label: "Destinations", value: "4 webhooks" }], handles: ['top'], width: 'w-[320px]', icon: 'Workflow' } },
];

const edgeStyle = { stroke: 'var(--isc-sage)', strokeWidth: 1.5, opacity: 0.8 };

const initialEdges: Edge[] = [
  // Stack edges
  { id: 'e-r1-r2', source: 'r1', target: 'r2', sourceHandle: 'bottom', targetHandle: 'top', type: 'bezier', style: edgeStyle, markerEnd: 'circleMarker' },
  { id: 'e-r2-r3', source: 'r2', target: 'r3', sourceHandle: 'bottom', targetHandle: 'top', type: 'bezier', style: edgeStyle, markerEnd: 'circleMarker' },
  { id: 'e-r3-r4', source: 'r3', target: 'r4', sourceHandle: 'bottom', targetHandle: 'top', type: 'bezier', style: edgeStyle, markerEnd: 'circleMarker' },

  // Row edges to Assembly
  { id: 'e-r4-a1', source: 'r4', target: 'a1', sourceHandle: 'bottom', targetHandle: 'top', type: 'bezier', style: edgeStyle, markerEnd: 'circleMarker' },
  { id: 'e-l1-a1', source: 'l1', target: 'a1', sourceHandle: 'bottom', targetHandle: 'top', type: 'bezier', style: edgeStyle, markerEnd: 'circleMarker' },
  { id: 'e-l2-a1', source: 'l2', target: 'a1', sourceHandle: 'bottom', targetHandle: 'top', type: 'bezier', style: edgeStyle, markerEnd: 'circleMarker' },
  { id: 'e-l3-a1', source: 'l3', target: 'a1', sourceHandle: 'bottom', targetHandle: 'top', type: 'bezier', style: edgeStyle, markerEnd: 'circleMarker' },
];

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
            ISC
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
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[var(--isc-sage)] to-[var(--isc-dark-sage)]">FOR REAL-TIME</span> <br />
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

        {/* Infinite Signal Marquee */}
        <section className="h-32 border-y border-[var(--isc-dark-sage)]/10 bg-white/30 backdrop-blur-sm flex items-center overflow-hidden relative">
          <div className="absolute inset-0 flex items-center justify-around opacity-20 pointer-events-none">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="h-full w-px bg-gradient-to-b from-transparent via-[var(--isc-dark-sage)] to-transparent" />
            ))}
          </div>

          <div className="flex gap-12 items-center animate-marquee whitespace-nowrap min-w-full">
            {[...Array(4)].map((_, groupIndex) => (
              <div key={groupIndex} className="flex gap-12 items-center">
                <SignalBadge type="WEBHOOK" id="SIG_492" color="var(--isc-sage)" />
                <SignalBadge type="RETRY" id="SIG_118" color="#f5a623" />
                <SignalBadge type="ALERT" id="SIG_902" color="var(--isc-alert)" />
                <SignalBadge type="INGEST" id="SIG_551" color="var(--isc-dark-sage)" />
                <SignalBadge type="CAUSAL" id="SIG_332" color="var(--isc-sage)" />
                <SignalBadge type="ACTION" id="SIG_109" color="var(--isc-alert)" />
                <SignalBadge type="SUCCESS" id="SIG_203" color="var(--isc-dark-sage)" />
              </div>
            ))}
          </div>
        </section>

        {/* Problem & Shift Section */}
        <section className="py-32 border-b border-[var(--isc-dark-sage)]/5 bg-white relative overflow-hidden">
          <div className="absolute top-1/2 left-0 w-full h-px bg-gradient-to-r from-transparent via-[var(--isc-dark-sage)]/5 to-transparent pointer-events-none" />

          <div className="max-w-7xl mx-auto px-6">
            <div className="grid md:grid-cols-2 gap-16 items-center">
              <div className="relative">

                <h2 className="font-display text-5xl md:text-7xl font-bold tracking-tighter text-[var(--isc-dark-sage)] leading-[0.85] mb-8 relative z-10">
                  "SYSTEMS EMIT <br />
                  <span className="text-[var(--isc-sage)]">EVENTS</span>, NOT <br />
                  MEANING."
                </h2>
                <p className="text-xl text-[var(--isc-near-black)]/60 leading-relaxed max-w-lg">
                  Observability is stuck in the past. Fragmented silos of data require human intuition to stitch together.
                  <span className="text-[var(--isc-dark-sage)] font-semibold"> We're changing the primitive.</span>
                </p>
              </div>

              <div className="space-y-6 relative">
                {/* Comparison Card: The Past */}
                <div className="group p-8 bg-[var(--isc-canvas)]/30 border border-[var(--isc-dark-sage)]/5 rounded-sm transition-all hover:bg-[var(--isc-canvas)]/50">
                  <div className="flex justify-between items-start mb-6">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-[var(--isc-alert)] rounded-full animate-pulse" />
                      <span className="font-display text-[10px] uppercase tracking-widest font-bold text-[var(--isc-near-black)]/40">The Status Quo</span>
                    </div>
                    <span className="px-2 py-0.5 bg-[var(--isc-alert)]/10 text-[var(--isc-alert)] font-display text-[8px] uppercase tracking-widest font-bold">Fragmented</span>
                  </div>
                  <h3 className="font-display text-2xl font-bold text-[var(--isc-near-black)] mb-3 opacity-60 line-through">Metrics & Logs</h3>
                  <p className="text-sm text-[var(--isc-near-black)]/50 leading-relaxed">
                    Disconnected data points with zero causal links. Expensive to store, painful to query, and silent when you need them most.
                  </p>
                </div>

                {/* Connection Arrow */}
                <div className="flex justify-center -my-3 relative z-20">
                  <div className="w-8 h-8 bg-[var(--isc-sage)] rounded-full flex items-center justify-center shadow-lg border-2 border-white">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M7 13l5 5 5-5M7 6l5 5 5-5" />
                    </svg>
                  </div>
                </div>

                {/* Comparison Card: The Future */}
                <div className="group p-10 bg-[var(--isc-dark-sage)] text-[var(--isc-canvas)] border border-white/5 rounded-sm shadow-[0_32px_64px_-12px_rgba(45,74,16,0.3)] hover:scale-[1.02] transition-all relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-[var(--isc-sage)]/10 blur-3xl rounded-full" />

                  <div className="flex justify-between items-start mb-6 relative z-10">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-[var(--isc-sage)] rounded-full" />
                      <span className="font-display text-[10px] uppercase tracking-widest font-bold text-[var(--isc-sage)]">The ISC Standard</span>
                    </div>
                    <span className="px-2 py-0.5 bg-[var(--isc-sage)]/20 text-[var(--isc-sage)] font-display text-[8px] uppercase tracking-widest font-bold">Actionable</span>
                  </div>
                  <h3 className="font-display text-3xl font-bold text-white mb-4">Integrated Signals</h3>
                  <p className="text-lg text-[var(--isc-canvas)]/60 leading-relaxed">
                    Structured, causal, and actionable. Every signal carries its lineage and intent, turning infrastructure noise into platform intelligence.
                  </p>

                  <div className="mt-8 pt-8 border-t border-white/10 flex gap-4">
                    {["Structured", "Causal", "Actionable"].map((tag) => (
                      <span key={tag} className="font-display text-[9px] uppercase tracking-[0.2em] font-bold text-[var(--isc-sage)]/60">
                        // {tag}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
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

        {/* Visual Orchestration Section */}
        <section className="bg-[var(--isc-canvas)] relative border-b border-[var(--isc-dark-sage)]/5 h-[950px] flex items-start pt-32 overflow-hidden">

          {/* React Flow Background */}
          <div className="absolute inset-0 z-0 flex justify-center pointer-events-none">
            <div className="w-full max-w-[1400px] h-full relative pointer-events-auto">
              <ReactFlow
                nodes={initialNodes}
                edges={initialEdges}
                nodeTypes={nodeTypes}
                fitView={false}
                defaultViewport={{ x: 0, y: 0, zoom: 1 }}
                nodesDraggable={true}
                panOnScroll={false}
                panOnDrag={false}
                zoomOnScroll={false}
                zoomOnDoubleClick={false}
                proOptions={{ hideAttribution: true }}
              >
                <svg>
                  <defs>
                    <marker id="circleMarker" markerWidth="8" markerHeight="8" refX="4" refY="4">
                      <circle cx="4" cy="4" r="3" fill="var(--isc-canvas)" stroke="var(--isc-sage)" strokeWidth="1.5" />
                    </marker>
                  </defs>
                </svg>
                <Background gap={32} size={1.5} color="var(--isc-dark-sage)" className="opacity-10" />
              </ReactFlow>
            </div>
          </div>

          <div className="max-w-[1400px] mx-auto px-6 relative z-10 w-full pointer-events-none">
            {/* Text Block */}
            <div className="w-full lg:w-[45%] pointer-events-auto">
              <div className="font-display text-xs uppercase tracking-[0.3em] font-bold text-[var(--isc-dark-sage)] mb-6">
                02 // UNITS
              </div>
              <h2 className="text-4xl md:text-5xl lg:text-[4rem] font-display font-bold text-[var(--isc-dark-sage)] leading-[1.05] mb-6 tracking-tight">
                Compose your signal fabric.
              </h2>
              <p className="text-base lg:text-lg text-[var(--isc-near-black)]/70 leading-relaxed mb-8 max-w-lg font-medium">
                Platform engineering teams need flexibility. ISC Units is a visual pipeline builder that lets you route, filter, and transform signals at the edge with sub-millisecond latency. Drag, drop, and deploy.
              </p>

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
    <div className="flex items-center gap-3 bg-white/80 backdrop-blur-sm px-4 py-2 border border-[var(--isc-dark-sage)]/10 rounded-sm shadow-sm group hover:border-[var(--isc-dark-sage)]/30 transition-colors">
      <div className="w-1.5 h-1.5 rounded-full" style={{ background: color }} />
      <span className="font-display text-[10px] font-bold text-[var(--isc-near-black)]/40 group-hover:text-[var(--isc-near-black)]/60">{id}</span>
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

const iconsMap: Record<string, any> = {
  Activity, FileText, Filter, Database, Zap, GitCommit, Webhook, Workflow
};

function DAGFlowNode({ data, isConnectable }: any) {
  const { title, metric, inputs, outputs, processes, opacity, handles, width = "w-[240px]", icon } = data;
  const IconComponent = icon ? iconsMap[icon] : Activity;

  return (
    <div className={`bg-white/90 backdrop-blur-md border border-[var(--isc-dark-sage)]/10 rounded-sm shadow-[0_8px_30px_rgb(0,0,0,0.04)] transition-all hover:shadow-[0_8px_30px_rgb(0,0,0,0.08)] hover:border-[var(--isc-sage)] group ${width} ${opacity || 'opacity-100'}`}>

      {handles?.includes('top') && <Handle type="target" position={Position.Top} id="top" className="!w-2.5 !h-2.5 !bg-[var(--isc-canvas)] !border-[var(--isc-sage)] !border-[1.5px]" isConnectable={isConnectable} />}
      {handles?.includes('bottom') && <Handle type="source" position={Position.Bottom} id="bottom" className="!w-2.5 !h-2.5 !bg-[var(--isc-canvas)] !border-[var(--isc-sage)] !border-[1.5px]" isConnectable={isConnectable} />}
      {handles?.includes('left') && <Handle type="target" position={Position.Left} id="left" className="!w-2.5 !h-2.5 !bg-[var(--isc-canvas)] !border-[var(--isc-sage)] !border-[1.5px]" isConnectable={isConnectable} />}
      {handles?.includes('right') && <Handle type="source" position={Position.Right} id="right" className="!w-2.5 !h-2.5 !bg-[var(--isc-canvas)] !border-[var(--isc-sage)] !border-[1.5px]" isConnectable={isConnectable} />}

      <div className="flex justify-between items-center p-3 border-b border-[var(--isc-dark-sage)]/5 bg-[var(--isc-dark-sage)]/5 rounded-t-sm">
        <div className="flex items-center gap-2.5">
          <IconComponent className="w-4 h-4 text-[var(--isc-sage)]" strokeWidth={2.5} />
          <span className="font-display font-bold text-xs text-[var(--isc-dark-sage)] tracking-wide">{title}</span>
        </div>
        {metric && <span className="font-display text-[10px] text-[var(--isc-sage)] font-bold">{metric}</span>}
      </div>

      <div className="p-3">
        {processes ? (
          <div className="bg-[var(--isc-sage)]/10 rounded-sm border border-[var(--isc-sage)]/20 py-2 px-3 text-center text-[10px] font-display font-bold text-[var(--isc-dark-sage)] transition-colors">
            {processes}
          </div>
        ) : (
          <div className="space-y-2 text-[10px] font-display text-[var(--isc-near-black)]/60">
            {inputs && inputs.map((i: any) => (
              <div key={i.label} className="flex justify-between items-center">
                <span className="flex items-center gap-1.5 font-medium">
                  <ArrowRightToLine className="w-3 h-3 text-[var(--isc-sage)]/60" /> {i.label}
                </span>
                <span className="text-right text-[var(--isc-near-black)]/80">{i.value}</span>
              </div>
            ))}
            {outputs && outputs.map((o: any) => (
              <div key={o.label} className="flex justify-between items-center mt-1 pt-1">
                <span className="flex items-center gap-1.5 font-medium">
                  <ArrowRightFromLine className="w-3 h-3 text-[var(--isc-sage)]/60" /> {o.label}
                </span>
                <span className="text-right text-[var(--isc-near-black)]/80 font-bold">{o.value}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

const nodeTypes = {
  dagNode: DAGFlowNode,
};

