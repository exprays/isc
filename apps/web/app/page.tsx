"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import { ReactFlow, Background, Handle, Position, Node, Edge, MarkerType } from 'reactflow';
import { Activity, FileText, Filter, Database, Zap, GitCommit, Webhook, Workflow, ArrowRightToLine, ArrowRightFromLine, ServerCrash, AlignEndHorizontal, Network, Braces } from 'lucide-react';
import 'reactflow/dist/style.css';

// React flow section for the unit section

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

        {/* The Shift Section - Brutalist Bento Aesthetic */}
        <section className="bg-[var(--isc-dark-sage)] font-display border-y border-[var(--isc-dark-sage)]">
          {/* Top Row: Concept */}
          <div className="bg-[var(--isc-canvas)] text-[var(--isc-dark-sage)] relative border-b border-[var(--isc-dark-sage)]">
            <div className="absolute inset-0 grid grid-cols-4 pointer-events-none">
              <div className="border-r border-[var(--isc-dark-sage)]/10" />
              <div className="border-r border-[var(--isc-dark-sage)]/10" />
              <div className="border-r border-[var(--isc-dark-sage)]/10" />
              <div />
            </div>

            <div className="max-w-[1600px] mx-auto">
              <div className="grid grid-cols-1 md:grid-cols-4">
                <div className="md:col-span-4 p-8 md:p-16">
                  <div className="flex justify-between items-start mb-16 relative z-10">
                    <div className="text-xs font-bold uppercase tracking-widest opacity-60">ISC CORE SHIFT</div>
                    <div className="text-xs font-bold uppercase tracking-widest opacity-60">2026 - NOW</div>
                  </div>

                  <div className="grid md:grid-cols-12 gap-8 items-end relative z-10">
                    <div className="md:col-span-3">
                      <p className="font-bold text-xl leading-tight">Where Signals <br /> Drive Impact</p>
                    </div>
                    <div className="md:col-span-9 overflow-hidden">
                      <h2 className="text-[14vw] md:text-[8rem] lg:text-[10rem] font-bold tracking-tighter leading-[0.8] uppercase whitespace-nowrap">
                        THE SIGNAL <br /> <span className="relative inline-block">CONCEPT<div className="absolute top-1/2 left-[-5%] right-[-5%] h-[4px] md:h-[8px] bg-[var(--isc-dark-sage)] -translate-y-1/2"></div></span>
                      </h2>
                    </div>
                  </div>
                </div>

                {/* Sub items inside the neon box */}
                <div className="md:col-span-4 grid grid-cols-1 md:grid-cols-3 border-t border-[var(--isc-dark-sage)]/20 relative z-10">
                  <div className="p-8 md:p-12 border-b md:border-b-0 md:border-r border-[var(--isc-dark-sage)]/20">
                    <div className="w-12 h-12 rounded-full border border-[var(--isc-dark-sage)] flex items-center justify-center mb-8">
                      <ServerCrash className="w-5 h-5" />
                    </div>
                    <p className="font-medium text-lg md:text-xl leading-snug">We prioritize identifying the chaos of untyped logs and unlinked metrics.</p>
                  </div>
                  <div className="p-8 md:p-12 border-b md:border-b-0 md:border-r border-[var(--isc-dark-sage)]/20">
                    <div className="w-12 h-12 rounded-full border border-[var(--isc-dark-sage)] flex items-center justify-center mb-8">
                      <Braces className="w-5 h-5" />
                    </div>
                    <p className="font-medium text-lg md:text-xl leading-snug">We define explicit signal schemas validated securely at the edge.</p>
                  </div>
                  <div className="p-8 md:p-12">
                    <div className="w-12 h-12 rounded-full bg-[var(--isc-dark-sage)] flex items-center justify-center mb-8 text-[var(--isc-canvas)]">
                      <Workflow className="w-5 h-5" />
                    </div>
                    <p className="font-medium text-lg md:text-xl leading-snug">We route and automatically act on causal intelligence instantly.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Row: Potential */}
          <div className="max-w-[1600px] mx-auto bg-[var(--isc-dark-sage)]">
            <div className="grid grid-cols-1 md:grid-cols-12">

              {/* Left Dark Block */}
              <div className="md:col-span-5 p-12 md:p-16 border-b md:border-b-0 md:border-r border-[var(--isc-canvas)]/10 relative overflow-hidden text-[var(--isc-sage)] flex flex-col justify-between min-h-[500px]">
                {/* Decorative squares pattern */}
                <div className="absolute top-0 right-0 w-64 h-64 opacity-[0.03] flex flex-wrap pointer-events-none">
                  {[...Array(16)].map((_, i) => (
                    <div key={i} className={`w-16 h-16 ${i % 3 === 0 ? 'bg-[var(--isc-sage)]' : 'bg-transparent'}`} />
                  ))}
                </div>

                <div className="flex justify-between items-start mb-16 relative z-10">
                  <div className="font-medium text-[var(--isc-canvas)]/50 text-sm">
                    Presented by <br /> ISC Infrastructure
                  </div>
                  <ArrowRightToLine className="w-8 h-8 opacity-50" />
                </div>

                <h3 className="text-[3.5rem] md:text-[5rem] font-bold tracking-tighter leading-[0.9] uppercase relative z-10 text-[var(--isc-canvas)]">
                  YOUR <br /> <span className="text-[var(--isc-sage)]">PERFORMANCE</span> <br /> WITH US
                </h3>

                <div className="mt-12 flex justify-between items-end text-sm text-[var(--isc-canvas)]/50 relative z-10">
                  <div>
                    Contact<br />
                    <span className="text-[var(--isc-canvas)]">API / Webhooks</span>
                  </div>
                  <div className="text-right">
                    Latency<br />
                    <span className="text-[var(--isc-canvas)]">Edge-optimized</span>
                  </div>
                </div>
              </div>

              {/* Right Chart Block */}
              <div className="md:col-span-7 bg-[var(--isc-canvas)] relative p-12 md:p-16 overflow-hidden flex flex-col justify-between min-h-[500px]">
                <div
                  className="absolute bottom-0 left-0 right-0 h-[300px] pointer-events-none"
                  style={{ WebkitMaskImage: 'linear-gradient(to right, transparent 0%, black 15%, black 85%, transparent 100%)', maskImage: 'linear-gradient(to right, transparent 0%, black 15%, black 85%, transparent 100%)' }}
                >
                  {/* Faux area chart */}
                  <svg viewBox="0 0 1000 300" preserveAspectRatio="xMidYMax slice" className="w-full h-full text-[var(--isc-sage)]">
                    <defs>
                      <linearGradient id="chart-gradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="currentColor" stopOpacity="0.4" />
                        <stop offset="100%" stopColor="currentColor" stopOpacity="0.0" />
                      </linearGradient>
                    </defs>
                    <path d="M-100,300 L-100,240 L200,180 L400,270 L600,60 L800,210 L1100,30 L1100,300 Z" fill="url(#chart-gradient)" />
                    <path d="M-100,240 L200,180 L400,270 L600,60 L800,210 L1100,30" fill="none" stroke="var(--isc-sage)" strokeWidth="3" />
                    {/* Lines down */}
                    <path d="M200,180 L200,300 M400,270 L400,300 M600,60 L600,300 M800,210 L800,300" fill="none" stroke="var(--isc-dark-sage)" strokeWidth="1" strokeDasharray="5,5" className="opacity-20" />
                    {/* Points */}
                    <circle cx="200" cy="180" r="8" fill="var(--isc-dark-sage)" />
                    <circle cx="400" cy="270" r="8" fill="var(--isc-dark-sage)" />

                    {/* Highlight Point */}
                    <circle cx="600" cy="60" r="24" fill="none" stroke="var(--isc-sage)" strokeWidth="2" className="opacity-50" />
                    <circle cx="600" cy="60" r="16" fill="none" stroke="var(--isc-sage)" strokeWidth="3" />
                    <circle cx="600" cy="60" r="8" fill="var(--isc-dark-sage)" />

                    <circle cx="800" cy="210" r="8" fill="var(--isc-dark-sage)" />
                  </svg>
                </div>

                <div className="relative z-10 flex flex-col md:flex-row justify-between items-start gap-8">
                  <div className="max-w-xs">
                    <h4 className="text-2xl font-bold tracking-tight mb-3 text-[var(--isc-dark-sage)] leading-tight">
                      We dive deep into system events and causal traces to craft instant actions.
                    </h4>
                    <div className="flex items-center gap-2 mt-4 text-sm font-bold text-[var(--isc-dark-sage)]">
                      <div className="w-3 h-3 rounded-full bg-[var(--isc-sage)]" />
                      Sub-millisecond
                    </div>
                  </div>

                  <div className="text-[6rem] md:text-[8rem] font-bold tracking-tighter leading-none text-[var(--isc-dark-sage)] whitespace-nowrap">
                    0.4<span className="text-[2rem] md:text-[3rem] align-top text-[var(--isc-sage)] stroke-black" style={{ "WebkitTextStroke": "2px var(--isc-dark-sage)" }}>ms</span>
                  </div>
                </div>
              </div>

            </div>
          </div>
        </section>

        {/* The SIGIL Section - Brutalist Aesthetic */}
        <section className="bg-[var(--isc-dark-sage)] font-display border-b border-[var(--isc-sage)]/20">
          <div className="max-w-[1600px] mx-auto">
            <div className="grid grid-cols-1 md:grid-cols-12">

              {/* Left Code Block */}
              <div className="md:col-span-5 p-12 md:p-16 border-b md:border-b-0 md:border-r border-[var(--isc-canvas)]/10 relative overflow-hidden bg-[var(--isc-dark-sage)] flex flex-col justify-center min-h-[500px]">
                <div className="absolute inset-0 grid grid-cols-4 pointer-events-none opacity-[0.03]">
                  <div className="border-r border-[var(--isc-canvas)]" />
                  <div className="border-r border-[var(--isc-canvas)]" />
                  <div className="border-r border-[var(--isc-canvas)]" />
                  <div />
                </div>

                <div className="font-bold uppercase tracking-widest text-[var(--isc-sage)]/50 mb-12 relative z-10">
                  // THE SIGIL ENGINE
                </div>

                <div className="border border-[var(--isc-sage)]/30 bg-[var(--isc-near-black)]/50 p-8 relative z-10 backdrop-blur-sm">
                  <div className="border-b border-[var(--isc-sage)]/20 pb-4 mb-6 flex justify-between items-center">
                    <span className="text-[var(--isc-sage)] font-bold tracking-widest uppercase text-xs">sigil_assertion.yaml</span>
                    <div className="w-3 h-3 bg-[var(--isc-sage)]" />
                  </div>
                  <pre className="font-mono text-sm leading-relaxed text-[var(--isc-sage)]/90 overflow-x-auto">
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

              {/* Right Typography Block */}
              <div className="md:col-span-7 bg-[var(--isc-canvas)] text-[var(--isc-dark-sage)] p-12 md:p-16 relative overflow-hidden flex flex-col justify-center min-h-[500px]">

                <div className="absolute top-0 right-0 p-8 opacity-10">
                  <FileText className="w-24 h-24 text-[var(--isc-dark-sage)]" />
                </div>

                <h2 className="text-[12vw] md:text-[6rem] lg:text-[7.5rem] font-bold tracking-tighter leading-[0.85] uppercase mb-12 relative z-10 whitespace-nowrap">
                  CODE LESS. <br />
                  <span className="relative inline-block">
                    ASSERT
                    <div className="absolute top-1/2 left-[-5%] right-[-5%] h-[4px] md:h-[8px] bg-[var(--isc-dark-sage)] -translate-y-1/2"></div>
                  </span> <br />
                  MORE.
                </h2>

                <p className="text-xl md:text-2xl font-medium max-w-lg mb-16 text-[var(--isc-dark-sage)]/80 leading-tight relative z-10">
                  SIGIL is our YAML-based CEL writer. Define complex processing logic, validation rules, and routing conditions without writing procedural code.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 border-t border-[var(--isc-dark-sage)]/20 pt-8 relative z-10">
                  <div>
                    <div className="w-4 h-4 bg-[var(--isc-dark-sage)] mb-4" />
                    <p className="font-bold text-sm uppercase tracking-wide">CEL-powered logic</p>
                  </div>
                  <div>
                    <div className="w-4 h-4 bg-[var(--isc-dark-sage)] mb-4" />
                    <p className="font-bold text-sm uppercase tracking-wide">Real-time validation</p>
                  </div>
                  <div>
                    <div className="w-4 h-4 bg-[var(--isc-dark-sage)] mb-4" />
                    <p className="font-bold text-sm uppercase tracking-wide">Immutable config</p>
                  </div>
                </div>

              </div>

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

        {/* Products Bento Grid */}
        <section className="bg-[var(--isc-dark-sage)] font-display">
          {/* Section Header - Brutalist Style */}
          <div className="bg-[var(--isc-canvas)] text-[var(--isc-dark-sage)] border-y border-[var(--isc-dark-sage)]">
            <div className="max-w-[1600px] mx-auto px-6 py-24">
              <div className="flex justify-between items-start mb-16 opacity-60">
                <div className="text-xs font-bold uppercase tracking-widest">04 // THE_PLATFORM</div>
                <div className="text-xs font-bold uppercase tracking-widest">ARCHITECTURE_CORE</div>
              </div>
              <h2 className="text-[10vw] md:text-[8rem] font-bold tracking-tighter leading-[0.8] uppercase mb-8">
                EVERYTHING <br /> YOU NEED
              </h2>
            </div>
          </div>

          <div className="max-w-[1600px] mx-auto grid grid-cols-1 md:grid-cols-3 gap-[2px] bg-[var(--isc-dark-sage)]/20 border-b border-[var(--isc-dark-sage)]">

            {/* SIGNALS - 2x1 */}
            <div className="md:col-span-2 bg-[var(--isc-canvas)] p-12 min-h-[480px] relative overflow-hidden flex flex-col justify-end group">
              <SignalsBackground />
              <div className="relative z-10 max-w-md">
                <div className="w-12 h-12 bg-[var(--isc-dark-sage)] flex items-center justify-center mb-8 text-[var(--isc-sage)]">
                  <Activity size={24} />
                </div>
                <div className="text-[10px] font-bold uppercase tracking-[0.2em] opacity-40 mb-3">PILLAR_01 // INGESTION</div>
                <h3 className="font-bold text-4xl text-[var(--isc-dark-sage)] mb-6 tracking-tighter uppercase">Signals</h3>
                <p className="text-[var(--isc-near-black)]/60 text-lg leading-snug font-medium">
                  Universal capture with live shape inference. Everything is parsed, typed, and instantly legible at the edge.
                </p>
              </div>
            </div>

            {/* INTEGRATIONS - 1x2 */}
            <div className="md:row-span-2 bg-[var(--isc-canvas)] p-12 min-h-[480px] relative overflow-hidden flex flex-col justify-end group border-l border-[var(--isc-dark-sage)]/20">
              <IntegrationsBackground />
              <div className="relative z-10">
                <div className="w-12 h-12 bg-[var(--isc-dark-sage)] flex items-center justify-center mb-8 text-[var(--isc-sage)]">
                  <Network size={24} />
                </div>
                <div className="text-[10px] font-bold uppercase tracking-[0.2em] opacity-40 mb-3">PILLAR_02 // CONNECTIVITY</div>
                <h3 className="font-bold text-4xl text-[var(--isc-dark-sage)] mb-6 tracking-tighter uppercase">Integrations</h3>
                <p className="text-[var(--isc-near-black)]/60 text-lg leading-snug font-medium">
                  Connect to Stripe, GitHub, Slack, AWS and 100+ others instantly. Bi-directional sync for full causal loops.
                </p>
              </div>
            </div>

            {/* UNITS - 1x1 */}
            <div className="bg-[var(--isc-canvas)] p-12 min-h-[480px] relative overflow-hidden flex flex-col justify-end group border-t border-[var(--isc-dark-sage)]/20">
              <UnitsBackground />
              <div className="relative z-10">
                <div className="w-12 h-12 bg-[var(--isc-dark-sage)] flex items-center justify-center mb-8 text-[var(--isc-sage)]">
                  <Workflow size={24} />
                </div>
                <div className="text-[10px] font-bold uppercase tracking-[0.2em] opacity-40 mb-3">PILLAR_03 // PIPELINES</div>
                <h3 className="font-bold text-4xl text-[var(--isc-dark-sage)] mb-6 tracking-tighter uppercase">Units</h3>
                <p className="text-[var(--isc-near-black)]/60 text-lg leading-snug font-medium">
                  DAG pipelines at the edge. Visual builder for complex transformation logic.
                </p>
              </div>
            </div>

            {/* LABS - 1x1 */}
            <div className="bg-[var(--isc-canvas)] p-12 min-h-[480px] relative overflow-hidden flex flex-col justify-end group border-t border-l border-[var(--isc-dark-sage)]/20">
              <LabsBackground />
              <div className="relative z-10">
                <div className="w-12 h-12 bg-[var(--isc-dark-sage)] flex items-center justify-center mb-8 text-[var(--isc-sage)]">
                  <Filter size={24} />
                </div>
                <div className="text-[10px] font-bold uppercase tracking-[0.2em] opacity-40 mb-3">PILLAR_04 // ANALYSIS</div>
                <h3 className="font-bold text-4xl text-[var(--isc-dark-sage)] mb-6 tracking-tighter uppercase">Labs</h3>
                <p className="text-[var(--isc-near-black)]/60 text-lg leading-snug font-medium">
                  Fork and replay causality. Debug complex distributed traces in a safe, isolated environment.
                </p>
              </div>
            </div>

            {/* S1 - Full Width */}
            <div className="md:col-span-3 bg-[var(--isc-dark-sage)] text-[var(--isc-canvas)] p-16 md:p-24 relative overflow-hidden group">
              <S1Background />
              <div className="relative z-10 max-w-4xl">
                <div className="w-16 h-16 bg-[var(--isc-sage)] flex items-center justify-center mb-12 text-[var(--isc-dark-sage)] shadow-[0_0_40px_rgba(183,230,119,0.3)]">
                  <Database size={32} />
                </div>
                <div className="text-[10px] font-bold uppercase tracking-[0.4em] text-[var(--isc-sage)] mb-6">PILLAR_05 // ENTERPRISE_INFRASTRUCTURE</div>
                <h3 className="font-bold text-5xl md:text-7xl mb-8 tracking-tighter uppercase">S1 Enterprise</h3>
                <p className="text-[var(--isc-canvas)]/60 text-xl md:text-2xl leading-tight mb-12 max-w-2xl">
                  The ultimate compliance tier. Bring your own cloud, strict PII governance, and immutable audit trails for mission-critical infrastructure.
                </p>
                <div className="flex flex-wrap gap-4">
                  {['99.99% SLA', 'SOC2 TYPE II', 'BYOC_SUPPORT', 'COMPLIANCE_VAULT'].map((tag) => (
                    <div key={tag} className="px-6 py-2 bg-[var(--isc-sage)]/10 border border-[var(--isc-sage)]/30 text-[10px] font-bold tracking-[0.2em] text-[var(--isc-sage)] uppercase">
                      {tag}
                    </div>
                  ))}
                </div>
              </div>
            </div>

          </div>
        </section>

        {/* How it Works / Lifecycle Section */}
        <section className="bg-[var(--isc-dark-sage)] py-32 border-t border-[var(--isc-sage)]/20 relative overflow-hidden">
          {/* Blueprint Grid Overlay */}
          <div className="absolute inset-0 opacity-[0.03] pointer-events-none">
            <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <pattern id="blueprint" width="100" height="100" patternUnits="userSpaceOnUse">
                  <path d="M 100 0 L 0 0 0 100" fill="none" stroke="var(--isc-sage)" strokeWidth="1" />
                  <circle cx="0" cy="0" r="2" fill="var(--isc-sage)" />
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill="url(#blueprint)" />
            </svg>
          </div>

          <div className="max-w-[1600px] mx-auto px-6 relative z-10">
            <div className="flex justify-between items-start mb-24 font-display text-[var(--isc-sage)]">
              <div className="text-xs font-bold uppercase tracking-widest opacity-60">03 // SYSTEM_LIFECYCLE</div>
              <div className="text-xs font-bold uppercase tracking-widest opacity-60">ISC_INTERNAL_OPS_v2.1</div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
              {/* Slide 1: Ingest - Bright Sage */}
              <div className="md:col-span-4 bg-[var(--isc-sage)] p-12 min-h-[480px] flex flex-col justify-between group shadow-2xl">
                <div>
                  <div className="font-display font-black text-7xl text-[var(--isc-dark-sage)]/20 mb-8">01</div>
                  <h3 className="text-4xl md:text-5xl font-display font-black text-[var(--isc-dark-sage)] uppercase tracking-tighter leading-[0.85] mb-8">
                    UNIVERSAL <br /> CAPTURE_
                  </h3>
                  <p className="text-[var(--isc-dark-sage)]/80 font-medium text-xl leading-tight">
                    Signals enter via Go-powered API. <br /> 
                    <span className="opacity-60">Schema inference identifies shape and origin instantly.</span>
                  </p>
                </div>
                <div className="flex items-center gap-6">
                  <div className="w-14 h-14 bg-[var(--isc-dark-sage)] rounded-sm flex items-center justify-center text-[var(--isc-sage)] shadow-xl group-hover:rotate-12 transition-transform duration-500">
                    <Webhook size={28} />
                  </div>
                  <div>
                    <div className="text-[10px] font-bold font-display uppercase tracking-widest text-[var(--isc-dark-sage)] opacity-40 mb-1">INGEST_CAPACITY</div>
                    <div className="text-lg font-display font-black text-[var(--isc-dark-sage)] tracking-tighter">10,000 REQ/MIN</div>
                  </div>
                </div>
              </div>

              {/* Slide 2: Process - Dark Sage with Visual */}
              <div className="md:col-span-8 bg-[#1a2e0a] p-12 min-h-[480px] relative overflow-hidden flex flex-col justify-between group shadow-2xl border border-[var(--isc-sage)]/10">
                {/* Faux Data Visual (Ref inspired) */}
                <div className="absolute top-0 right-0 w-1/2 h-full opacity-10 pointer-events-none">
                  <svg viewBox="0 0 400 400" className="w-full h-full text-[var(--isc-sage)]">
                    <circle cx="250" cy="200" r="150" fill="none" stroke="currentColor" strokeWidth="0.5" strokeDasharray="10 10" className="animate-[spin_60s_linear_infinite]" />
                    <circle cx="250" cy="200" r="100" fill="none" stroke="currentColor" strokeWidth="0.5" strokeDasharray="5 5" className="animate-[spin_40s_linear_infinite_reverse]" />
                    <path d="M 100 200 Q 250 50 400 200" fill="none" stroke="currentColor" strokeWidth="1" />
                    <circle cx="100" cy="200" r="4" fill="currentColor" />
                    <circle cx="250" cy="125" r="8" fill="currentColor" className="animate-pulse" />
                  </svg>
                </div>

                <div>
                  <div className="font-display font-black text-7xl text-[var(--isc-sage)]/10 mb-8">02</div>
                  <h3 className="text-4xl md:text-5xl font-display font-black text-[var(--isc-sage)] uppercase tracking-tighter leading-[0.85] mb-8">
                    RESOLVE <br /> CAUSALITY <br /> AT SCALE
                  </h3>
                </div>
                
                <div className="grid grid-cols-2 md:grid-cols-3 gap-12 relative z-10">
                  <div>
                    <div className="text-4xl font-display font-black text-[var(--isc-canvas)] mb-2 tracking-tighter">0.8ms</div>
                    <div className="text-[10px] font-bold text-[var(--isc-sage)] uppercase tracking-[0.2em] opacity-60">Latency_P99</div>
                  </div>
                  <div>
                    <div className="text-4xl font-display font-black text-[var(--isc-canvas)] mb-2 tracking-tighter">100%</div>
                    <div className="text-[10px] font-bold text-[var(--isc-sage)] uppercase tracking-[0.2em] opacity-60">Trace_Integrity</div>
                  </div>
                  <div className="hidden md:block">
                    <div className="text-4xl font-display font-black text-[var(--isc-canvas)] mb-2 tracking-tighter">CEL_V2</div>
                    <div className="text-[10px] font-bold text-[var(--isc-sage)] uppercase tracking-[0.2em] opacity-60">Rule_Engine</div>
                  </div>
                </div>
              </div>

              {/* Slide 3: Dispatch - Canvas/Light */}
              <div className="md:col-span-5 bg-[var(--isc-canvas)] p-12 min-h-[480px] flex flex-col justify-between group border border-[var(--isc-dark-sage)]/10 shadow-2xl relative overflow-hidden">
                <div className="absolute -right-16 -top-16 w-64 h-64 bg-[var(--isc-sage)]/5 rounded-full blur-3xl group-hover:bg-[var(--isc-sage)]/10 transition-colors" />
                
                <div>
                  <div className="font-display font-black text-7xl text-[var(--isc-dark-sage)]/10 mb-8">03</div>
                  <h3 className="text-4xl md:text-5xl font-display font-black text-[var(--isc-dark-sage)] uppercase tracking-tighter leading-[0.85] mb-8">
                    ACTIONABLE <br /> DISPATCH_
                  </h3>
                  <p className="text-[var(--isc-dark-sage)]/70 font-medium text-xl leading-tight mb-8">
                    Delivery to 100+ integrations with <br /> 
                    <span className="text-[var(--isc-dark-sage)]">guaranteed at-least-once semantics.</span>
                  </p>
                </div>
                
                <div className="flex gap-3">
                  {[Zap, Activity, Database, GitCommit, Network].map((Icon, i) => (
                    <div key={i} className="w-12 h-12 border border-[var(--isc-dark-sage)]/10 bg-white/50 backdrop-blur-sm flex items-center justify-center text-[var(--isc-dark-sage)] shadow-sm hover:border-[var(--isc-sage)] transition-colors">
                      <Icon size={22} strokeWidth={1.5} />
                    </div>
                  ))}
                </div>
              </div>

              {/* Slide 4: Signal Contract - Code/Dark */}
              <div className="md:col-span-7 bg-[var(--isc-near-black)] p-12 min-h-[480px] flex flex-col justify-center border border-[var(--isc-sage)]/20 relative overflow-hidden shadow-2xl">
                <div className="absolute top-0 right-0 p-8">
                  <div className="text-[10px] font-bold font-display text-[var(--isc-sage)] uppercase tracking-[0.5em] opacity-30 rotate-90 origin-right">
                    PROTOCOL_v1.0
                  </div>
                </div>
                
                <div className="relative z-10">
                  <h4 className="text-[var(--isc-sage)] font-display font-black text-xs uppercase tracking-[0.4em] mb-16 flex items-center gap-4">
                    <span className="w-12 h-[1px] bg-[var(--isc-sage)]/40"></span>
                    THE_ATOMIC_PRIMITIVE
                  </h4>
                  
                  <div className="font-mono text-xl md:text-2xl text-[var(--isc-canvas)]/90 leading-relaxed mb-12">
                    <span className="text-[var(--isc-sage)] font-bold">type</span> Signal <span className="text-[var(--isc-sage)] font-bold">struct</span> {'{'} <br />
                    &nbsp;&nbsp;ID &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<span className="text-[var(--isc-sage)]">ULID</span> <br />
                    &nbsp;&nbsp;Source &nbsp;&nbsp;string <br />
                    &nbsp;&nbsp;Type &nbsp;&nbsp;&nbsp;&nbsp;string <br />
                    &nbsp;&nbsp;TraceID &nbsp;<span className="text-[var(--isc-sage)] opacity-60">string</span> <br />
                    &nbsp;&nbsp;Payload &nbsp;<span className="text-[var(--isc-sage)]">JSON</span> <br />
                    {'}'}
                  </div>
                  
                  <div className="flex items-center gap-6">
                    <div className="px-4 py-1.5 border border-[var(--isc-sage)]/30 text-[var(--isc-sage)] text-[10px] font-bold font-display uppercase tracking-widest">
                      Immutable_Contract
                    </div>
                    <div className="px-4 py-1.5 bg-[var(--isc-sage)]/10 text-[var(--isc-sage)] text-[10px] font-bold font-display uppercase tracking-widest">
                      Thread_Safe
                    </div>
                  </div>
                </div>
                
                {/* Decorative Pattern (Ref inspired) */}
                <div className="absolute bottom-0 right-0 w-48 h-48 opacity-[0.03] pointer-events-none">
                  <div className="grid grid-cols-6 w-full h-full">
                    {[...Array(36)].map((_, i) => (
                      <div key={i} className="border-[0.5px] border-[var(--isc-sage)]" />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
        {/* Pricing Section */}
        <section className="bg-[var(--isc-dark-sage)] font-display">
          {/* Pricing Header */}
          <div className="bg-[var(--isc-canvas)] text-[var(--isc-dark-sage)] border-y border-[var(--isc-dark-sage)]">
            <div className="max-w-[1600px] mx-auto px-6 py-24">
              <div className="flex justify-between items-start mb-16 opacity-60">
                <div className="text-xs font-bold uppercase tracking-widest">05 // PRICING_TIERS</div>
                <div className="text-xs font-bold uppercase tracking-widest">SCALE_YOUR_IMPACT</div>
              </div>
              <h2 className="text-[10vw] md:text-[8rem] font-bold tracking-tighter leading-[0.8] uppercase mb-8">
                SELECT <br /> YOUR SCALE
              </h2>
            </div>
          </div>

          <div className="max-w-[1600px] mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-[2px] bg-[var(--isc-dark-sage)]/20 border-b border-[var(--isc-dark-sage)]">
            {/* FREE Tier */}
            <div className="bg-[var(--isc-canvas)] p-10 min-h-[580px] flex flex-col justify-between group">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-[0.2em] opacity-40 mb-12">TIER_01 // HOBBY</div>
                <h3 className="text-4xl font-black text-[var(--isc-dark-sage)] tracking-tighter uppercase mb-2">₹0</h3>
                <div className="text-sm font-bold text-[var(--isc-dark-sage)] opacity-60 mb-12">FOR SMALL PROJECTS</div>
                
                <ul className="space-y-5">
                  <li className="flex items-center gap-3 text-[11px] font-bold uppercase tracking-wide">
                    <div className="w-1.5 h-1.5 bg-[var(--isc-dark-sage)]" />
                    10,000 Signals / mo
                  </li>
                  <li className="flex items-center gap-3 text-[11px] font-bold uppercase tracking-wide">
                    <div className="w-1.5 h-1.5 bg-[var(--isc-dark-sage)]" />
                    7 Day Retention
                  </li>
                  <li className="flex items-center gap-3 text-[11px] font-bold uppercase tracking-wide">
                    <div className="w-1.5 h-1.5 bg-[var(--isc-dark-sage)]" />
                    Signals Only
                  </li>
                  <li className="flex items-center gap-3 text-[11px] font-bold uppercase tracking-wide">
                    <div className="w-1.5 h-1.5 bg-[var(--isc-dark-sage)]" />
                    Community Support
                  </li>
                </ul>
              </div>
              
              <Link href="/sign-up" className="w-full py-5 border border-[var(--isc-dark-sage)] text-center text-[10px] font-bold uppercase tracking-widest hover:bg-[var(--isc-dark-sage)] hover:text-[var(--isc-sage)] transition-colors">
                Initialize()
              </Link>
            </div>

            {/* BUILDER Tier */}
            <div className="bg-[var(--isc-canvas)] p-10 min-h-[580px] flex flex-col justify-between group border-l border-[var(--isc-dark-sage)]/20">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-[0.2em] opacity-40 mb-12">TIER_02 // BUILDER</div>
                <h3 className="text-4xl font-black text-[var(--isc-dark-sage)] tracking-tighter uppercase mb-2">₹3,999<span className="text-base opacity-40">/MO</span></h3>
                <div className="text-sm font-bold text-[var(--isc-dark-sage)] opacity-60 mb-12">FOR GROWING TEAMS</div>
                
                <ul className="space-y-5">
                  <li className="flex items-center gap-3 text-[11px] font-bold uppercase tracking-wide">
                    <div className="w-1.5 h-1.5 bg-[var(--isc-dark-sage)]" />
                    1,000,000 Signals / mo
                  </li>
                  <li className="flex items-center gap-3 text-[11px] font-bold uppercase tracking-wide">
                    <div className="w-1.5 h-1.5 bg-[var(--isc-dark-sage)]" />
                    30 Day Retention
                  </li>
                  <li className="flex items-center gap-3 text-[11px] font-bold uppercase tracking-wide">
                    <div className="w-1.5 h-1.5 bg-[var(--isc-dark-sage)]" />
                    Signals + Integration
                  </li>
                  <li className="flex items-center gap-3 text-[11px] font-bold uppercase tracking-wide">
                    <div className="w-1.5 h-1.5 bg-[var(--isc-dark-sage)]" />
                    5 Data Sources
                  </li>
                </ul>
              </div>
              
              <Link href="/sign-up" className="w-full py-5 border border-[var(--isc-dark-sage)] text-center text-[10px] font-bold uppercase tracking-widest hover:bg-[var(--isc-dark-sage)] hover:text-[var(--isc-sage)] transition-colors">
                Select_Plan()
              </Link>
            </div>

            {/* SCALE Tier - Featured */}
            <div className="bg-[var(--isc-sage)] p-10 min-h-[580px] flex flex-col justify-between group shadow-2xl relative z-10">
              <div className="absolute top-0 right-0 p-6">
                <div className="text-[9px] font-bold font-display text-[var(--isc-dark-sage)] uppercase tracking-[0.2em] border border-[var(--isc-dark-sage)] px-2 py-1">
                  BEST_VALUE
                </div>
              </div>
              
              <div>
                <div className="text-[10px] font-bold uppercase tracking-[0.2em] opacity-40 mb-12">TIER_03 // SCALE</div>
                <h3 className="text-4xl font-black text-[var(--isc-dark-sage)] tracking-tighter uppercase mb-2">₹14,999<span className="text-base opacity-40">/MO</span></h3>
                <div className="text-sm font-bold text-[var(--isc-dark-sage)] opacity-60 mb-12">FOR FULL PRODUCTS</div>
                
                <ul className="space-y-5 text-[var(--isc-dark-sage)]">
                  <li className="flex items-center gap-3 text-[11px] font-bold uppercase tracking-wide font-black">
                    <div className="w-1.5 h-1.5 bg-[var(--isc-dark-sage)]" />
                    10,000,000 Signals / mo
                  </li>
                  <li className="flex items-center gap-3 text-[11px] font-bold uppercase tracking-wide">
                    <div className="w-1.5 h-1.5 bg-[var(--isc-dark-sage)]" />
                    90 Day Retention
                  </li>
                  <li className="flex items-center gap-3 text-[11px] font-bold uppercase tracking-wide">
                    <div className="w-1.5 h-1.5 bg-[var(--isc-dark-sage)]" />
                    ALL ISC PRODUCTS
                  </li>
                  <li className="flex items-center gap-3 text-[11px] font-bold uppercase tracking-wide">
                    <div className="w-1.5 h-1.5 bg-[var(--isc-dark-sage)]" />
                    Priority Support
                  </li>
                </ul>
              </div>
              
              <Link href="/sign-up" className="w-full py-5 bg-[var(--isc-dark-sage)] text-[var(--isc-sage)] text-center text-[10px] font-bold uppercase tracking-widest hover:scale-105 transition-transform shadow-2xl">
                Scale_System()
              </Link>
            </div>

            {/* S1 Tier */}
            <div className="bg-[var(--isc-dark-sage)] text-[var(--isc-canvas)] p-10 min-h-[580px] flex flex-col justify-between group">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--isc-sage)] opacity-40 mb-12">TIER_04 // S1 ENTERPRISE</div>
                <h3 className="text-4xl font-black tracking-tighter uppercase mb-2">₹74,999<span className="text-base opacity-40">+</span></h3>
                <div className="text-sm font-bold text-[var(--isc-sage)] opacity-60 mb-12">FOR MISSION CRITICAL</div>
                
                <ul className="space-y-5">
                  <li className="flex items-center gap-3 text-[11px] font-bold uppercase tracking-wide">
                    <div className="w-1.5 h-1.5 bg-[var(--isc-sage)]" />
                    UNLIMITED SIGNALS
                  </li>
                  <li className="flex items-center gap-3 text-[11px] font-bold uppercase tracking-wide">
                    <div className="w-1.5 h-1.5 bg-[var(--isc-sage)]" />
                    Up to 7 Years Retention
                  </li>
                  <li className="flex items-center gap-3 text-[11px] font-bold uppercase tracking-wide">
                    <div className="w-1.5 h-1.5 bg-[var(--isc-sage)]" />
                    DEDICATED CLUSTER
                  </li>
                  <li className="flex items-center gap-3 text-[11px] font-bold uppercase tracking-wide">
                    <div className="w-1.5 h-1.5 bg-[var(--isc-sage)]" />
                    Terraform + CLI Support
                  </li>
                </ul>
              </div>
              
              <Link href="/contact" className="w-full py-5 border border-[var(--isc-sage)] text-[var(--isc-sage)] text-center text-[10px] font-bold uppercase tracking-widest hover:bg-[var(--isc-sage)] hover:text-[var(--isc-dark-sage)] transition-colors">
                Contact_S1_Support()
              </Link>
            </div>
          </div>
          
          {/* Billing Note */}
          <div className="bg-[var(--isc-canvas)] px-6 py-8 border-b border-[var(--isc-dark-sage)]/10 text-center">
            <p className="text-[9px] font-bold font-display text-[var(--isc-dark-sage)]/40 uppercase tracking-[0.3em]">
              Razorpay International handles billing for INR and USD. Pricing shown in INR; USD pricing is approximately 12x lower.
            </p>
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
        @keyframes shimmer {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(100%); }
        }
        @keyframes dash {
          to { stroke-dashoffset: -1000; }
        }
        @keyframes scan {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(96px); }
        }
      `}</style>
    </div>
  );
}

function SignalsBackground() {
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      <div
        className="absolute inset-0 z-0 opacity-40 group-hover:opacity-100 transition-opacity duration-700"
        style={{ maskImage: 'radial-gradient(circle at bottom left, transparent 20%, black 60%)', WebkitMaskImage: 'radial-gradient(circle at bottom left, transparent 20%, black 60%)' }}
      >
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full flex items-center justify-center scale-110">
          <div className="relative w-80 h-80">
            <div className="absolute inset-0 border border-[var(--isc-dark-sage)]/5 rounded-full" />
            <div className="absolute inset-12 border border-[var(--isc-dark-sage)]/10 rounded-full" />
            <div className="absolute inset-24 border border-[var(--isc-sage)]/20 rounded-full border-dashed animate-[spin_40s_linear_infinite]" />
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-8 bg-[var(--isc-canvas)] border border-[var(--isc-dark-sage)]/10 rounded shadow-sm flex items-center justify-center transform group-hover:-translate-y-2 transition-transform duration-700">
              <Webhook size={14} className="text-[var(--isc-sage)]" />
            </div>
            <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-8 h-8 bg-[var(--isc-canvas)] border border-[var(--isc-dark-sage)]/10 rounded shadow-sm flex items-center justify-center transform group-hover:translate-y-2 transition-transform duration-700">
              <Zap size={14} className="text-[var(--isc-sage)]" />
            </div>
            <div className="absolute left-0 top-1/2 -translate-y-1/2 w-8 h-8 bg-[var(--isc-canvas)] border border-[var(--isc-dark-sage)]/10 rounded shadow-sm flex items-center justify-center transform group-hover:-translate-x-2 transition-transform duration-700">
              <Braces size={14} className="text-[var(--isc-sage)]" />
            </div>
            <div className="absolute right-0 top-1/2 -translate-y-1/2 w-8 h-8 bg-[var(--isc-canvas)] border border-[var(--isc-dark-sage)]/10 rounded shadow-sm flex items-center justify-center transform group-hover:translate-x-2 transition-transform duration-700">
              <Activity size={14} className="text-[var(--isc-sage)]" />
            </div>
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-16 h-16 bg-[var(--isc-canvas)] border-2 border-[var(--isc-dark-sage)] rounded shadow-2xl flex items-center justify-center z-10 overflow-hidden">
              <div className="font-display font-black text-xs text-[var(--isc-dark-sage)]">SIG_IN</div>
              <div className="absolute bottom-0 left-0 w-full h-1 bg-[var(--isc-sage)] animate-[shimmer_2s_infinite]" />
            </div>
            <svg className="absolute inset-0 w-full h-full opacity-20" viewBox="0 0 320 320">
              <line x1="160" y1="40" x2="160" y2="160" stroke="var(--isc-dark-sage)" strokeWidth="1" />
              <line x1="160" y1="280" x2="160" y2="160" stroke="var(--isc-dark-sage)" strokeWidth="1" />
              <line x1="40" y1="160" x2="160" y2="160" stroke="var(--isc-dark-sage)" strokeWidth="1" />
              <line x1="280" y1="160" x2="160" y2="160" stroke="var(--isc-dark-sage)" strokeWidth="1" />
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}

function IntegrationsBackground() {
  const icons = [Database, Webhook, Zap, GitCommit, Network, Braces, Activity];
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      <div
        className="absolute inset-0 z-0 opacity-40 group-hover:opacity-100 transition-opacity duration-700"
        style={{ maskImage: 'radial-gradient(circle at bottom left, transparent 10%, black 50%)', WebkitMaskImage: 'radial-gradient(circle at bottom left, transparent 10%, black 50%)' }}
      >
        <div className="absolute top-1/3 left-1/2 -translate-x-1/4 w-full h-full">
          <div className="relative">
            {/* Hub */}
            <div className="w-20 h-20 bg-[var(--isc-canvas)] border-2 border-[var(--isc-dark-sage)] rounded-full shadow-2xl flex items-center justify-center z-20 relative group-hover:scale-110 transition-transform duration-500">
              <div className="w-10 h-10 bg-[var(--isc-dark-sage)] rounded-full flex items-center justify-center">
                <Network size={20} className="text-[var(--isc-sage)]" />
              </div>
            </div>

            {/* Spokes and App Icons */}
            <div className="absolute top-0 left-10 w-64 h-80 pointer-events-none">
              {icons.map((Icon, i) => {
                const x = 140;
                const y = (i - 3) * 60;
                return (
                  <div key={i} className="absolute top-10 left-0" style={{ transform: `translate(${x}px, ${y}px)` }}>
                    <div className="w-10 h-10 bg-[var(--isc-canvas)] border border-[var(--isc-dark-sage)]/10 rounded-full shadow-sm flex items-center justify-center transform group-hover:translate-x-2 transition-transform duration-700" style={{ transitionDelay: `${i * 50}ms` }}>
                      <Icon size={16} className="text-[var(--isc-sage)]" />
                    </div>
                    {/* Curved Spoke (SVG) */}
                    <svg className="absolute top-5 right-10 w-[140px] h-[100px] overflow-visible" style={{ transform: 'scaleX(-1)' }}>
                      <path
                        d={`M 0 0 C 60 0, 80 ${-y}, 140 ${-y}`}
                        fill="none"
                        stroke="var(--isc-dark-sage)"
                        strokeWidth="1"
                        className="opacity-10"
                      />
                    </svg>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function UnitsBackground() {
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      <div
        className="absolute inset-0 z-0 opacity-30 group-hover:opacity-80 transition-opacity duration-700"
        style={{ maskImage: 'radial-gradient(circle at bottom left, transparent 20%, black 60%)', WebkitMaskImage: 'radial-gradient(circle at bottom left, transparent 20%, black 60%)' }}
      >
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full flex items-center justify-center">
          <div className="relative w-64 h-64">
            <div className="absolute inset-0 border border-[var(--isc-dark-sage)]/10 rounded-full" />
            <div className="absolute inset-10 border border-[var(--isc-sage)]/20 rounded-full animate-[spin_20s_linear_infinite]" />
            <div className="absolute inset-20 border border-[var(--isc-dark-sage)]/20 rounded-full" />
            <div className="absolute top-1/2 -left-2 -translate-y-1/2 w-6 h-6 bg-[var(--isc-canvas)] border border-[var(--isc-dark-sage)]/10 rounded-full shadow flex items-center justify-center">
              <div className="w-1.5 h-1.5 bg-[var(--isc-sage)] rounded-full animate-pulse" />
            </div>
            <div className="absolute top-1/2 -right-2 -translate-y-1/2 w-6 h-6 bg-[var(--isc-canvas)] border border-[var(--isc-dark-sage)]/10 rounded-full shadow flex items-center justify-center">
              <div className="w-1.5 h-1.5 bg-[var(--isc-dark-sage)] rounded-full" />
            </div>
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-14 h-14 bg-[var(--isc-canvas)] border border-[var(--isc-dark-sage)]/20 rounded-xl shadow-xl flex items-center justify-center">
              <Workflow size={20} className="text-[var(--isc-dark-sage)]" />
            </div>
            <svg className="absolute inset-0 w-full h-full opacity-5" viewBox="0 0 256 256">
              {[...Array(8)].map((_, i) => (
                <line key={i} x1="128" y1="128" x2={128 + 100 * Math.cos(i * Math.PI / 4)} y2={128 + 100 * Math.sin(i * Math.PI / 4)} stroke="currentColor" strokeWidth="1" />
              ))}
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}

function LabsBackground() {
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      <div
        className="absolute inset-0 z-0 opacity-20 group-hover:opacity-60 transition-opacity duration-700"
        style={{ maskImage: 'radial-gradient(circle at bottom left, transparent 20%, black 60%)', WebkitMaskImage: 'radial-gradient(circle at bottom left, transparent 20%, black 60%)' }}
      >
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full flex items-center justify-center">
          <div className="relative w-64 h-64">
            <div className="absolute inset-0 border border-[var(--isc-dark-sage)]/20 rounded-full border-dashed animate-[spin_60s_linear_infinite]" />
            <div className="absolute inset-6 border border-[var(--isc-sage)]/30 rounded-full border-dashed animate-[spin_40s_linear_infinite_reverse]" />
            <div className="absolute inset-12 border border-[var(--isc-dark-sage)]/20 rounded-full border-dashed" />
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-16 h-16 bg-[var(--isc-canvas)] border-2 border-[var(--isc-dark-sage)] rounded shadow-2xl flex items-center justify-center">
              <div className="font-display font-bold text-lg text-[var(--isc-dark-sage)]">LAB</div>
            </div>
            <div className="absolute top-4 left-4 w-8 h-8 bg-[var(--isc-canvas)] border border-[var(--isc-dark-sage)]/10 rounded flex items-center justify-center shadow-sm">
              <Activity size={14} className="text-[var(--isc-sage)]" />
            </div>
            <div className="absolute bottom-4 right-4 w-8 h-8 bg-[var(--isc-canvas)] border border-[var(--isc-dark-sage)]/10 rounded flex items-center justify-center shadow-sm">
              <Zap size={14} className="text-[var(--isc-sage)]" />
            </div>
            <div className="absolute top-4 right-4 w-8 h-8 bg-[var(--isc-canvas)] border border-[var(--isc-dark-sage)]/10 rounded flex items-center justify-center shadow-sm">
              <Filter size={14} className="text-[var(--isc-sage)]" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function S1Background() {
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      <div
        className="absolute inset-0 z-0 opacity-10 group-hover:opacity-40 transition-opacity duration-1000"
        style={{ maskImage: 'radial-gradient(circle at bottom left, transparent 20%, black 60%)', WebkitMaskImage: 'radial-gradient(circle at bottom left, transparent 20%, black 60%)' }}
      >
        <div className="absolute top-1/2 right-[10%] -translate-y-1/2 scale-125">
          <div className="relative w-96 h-96">
            <div className="absolute inset-0 border-2 border-[var(--isc-sage)]/20 rounded-full animate-[spin_40s_linear_infinite]" />
            <div className="absolute inset-12 border border-[var(--isc-sage)]/30 rounded-full border-dashed animate-[spin_30s_linear_infinite_reverse]" />
            <div className="absolute inset-24 border-2 border-[var(--isc-sage)]/40 rounded-full" />
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-32 h-32 bg-[var(--isc-dark-sage)] border border-[var(--isc-sage)] rounded-2xl shadow-[0_0_80px_rgba(183,230,119,0.2)] flex items-center justify-center">
              <div className="relative">
                <div className="font-display font-black text-6xl text-[var(--isc-sage)]">S1</div>
                <div className="absolute -top-12 -right-10 w-8 h-8 bg-[var(--isc-sage)] rounded-full flex items-center justify-center shadow-xl">
                  <Zap size={16} className="text-[var(--isc-dark-sage)]" />
                </div>
              </div>
            </div>
            <div className="absolute top-0 right-0 w-24 h-24 border border-[var(--isc-sage)]/20 rounded-xl flex items-center justify-center bg-[var(--isc-dark-sage)]/50 backdrop-blur-sm group-hover:translate-x-4 transition-transform duration-1000">
              <div className="text-[10px] font-mono text-[var(--isc-sage)] font-bold text-center leading-tight">ISO<br />27001</div>
            </div>
            <div className="absolute bottom-0 left-0 w-24 h-24 border border-[var(--isc-sage)]/20 rounded-xl flex items-center justify-center bg-[var(--isc-dark-sage)]/50 backdrop-blur-sm group-hover:-translate-x-4 transition-transform duration-1000">
              <div className="text-[10px] font-mono text-[var(--isc-sage)] font-bold text-center leading-tight">SOC2<br />TYPE II</div>
            </div>
          </div>
        </div>
      </div>
      <div className="absolute inset-0" style={{ backgroundImage: 'radial-gradient(circle at 2px 2px, var(--isc-sage) 0.5px, transparent 0)', backgroundSize: '48px 48px', opacity: 0.05 }} />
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

