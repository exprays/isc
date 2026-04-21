"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import {
  Waves, Gear, TreeStructure, Funnel, ChartLine,
  Copy, CheckCircle, Eye, Pause, Play, ArrowsClockwise,
  CaretDown, Terminal
} from "@phosphor-icons/react";
import { SignalStreamView } from "./SignalStream";
import { SignalConfigPanel } from "./SignalConfigPanel";
import { SignalSchemasPanel } from "./SignalSchemasPanel";
import { SignalRulesPanel } from "./SignalRulesPanel";
import { SignalMetrics } from "./SignalMetrics";

type Signal = {
  id: string;
  source: string;
  type: string;
  schemaV: string;
  payload: Record<string, unknown>;
  traceId: string;
  parentId?: string;
  tags: string[];
  emittedAt: string;
  ingestedAt: string;
};

type Tab = "stream" | "metrics" | "schemas" | "rules" | "config";

type Props = {
  projectId: string;
  orgSlug: string;
  orgId: string;
  projectName: string;
  ingestKey: string;
  memberRole: string;
  initialSignals: Signal[];
  hasConfig: boolean;
  schemaCount: number;
  ruleCount: number;
  totalSignals: number;
};

const TABS: { id: Tab; label: string; icon: typeof Waves; adminOnly?: boolean }[] = [
  { id: "stream",  label: "Live_Stream", icon: Waves },
  { id: "metrics", label: "Metrics",     icon: ChartLine },
  { id: "schemas", label: "Schemas",     icon: TreeStructure },
  { id: "rules",   label: "Rules",       icon: Funnel },
  { id: "config",  label: "Config",      icon: Gear, adminOnly: true },
];

export function SignalsDashboard({
  projectId, orgSlug, orgId, projectName, ingestKey, memberRole,
  initialSignals, hasConfig, schemaCount, ruleCount, totalSignals,
}: Props) {
  const [activeTab, setActiveTab] = useState<Tab>("stream");
  const [copied, setCopied] = useState(false);
  const [showCurl, setShowCurl] = useState(false);

  const isAdmin = memberRole === "OWNER" || memberRole === "ADMIN";

  function copyKey() {
    navigator.clipboard.writeText(ingestKey);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const visibleTabs = TABS.filter(t => !t.adminOnly || isAdmin);

  return (
    <div className="space-y-0 animate-in fade-in duration-400 -m-8">
      {/* Page Header */}
      <div className="bg-white border-b border-[var(--isc-dark-sage)]/5 px-8 pt-8 pb-0">
        <div className="flex items-start justify-between mb-6">
          <div>
            <div className="text-[10px] font-bold text-[var(--isc-dark-sage)]/30 uppercase tracking-[0.3em] mb-2 font-display">
              {projectName} / Signals
            </div>
            <h1 className="text-3xl font-display font-bold text-[var(--isc-dark-sage)] tracking-tight">
              Signal_Control_Plane
            </h1>
            <p className="text-sm text-[var(--isc-dark-sage)]/50 mt-2 font-display">
              Ingest, observe, configure, and govern your signal pipeline.
            </p>
          </div>

          <div className="flex items-center gap-3">
            {/* Quick Stats */}
            <div className="flex items-center gap-4 mr-4">
              <QuickStat label="Signals" value={totalSignals.toLocaleString()} />
              <QuickStat label="Schemas" value={schemaCount.toString()} />
              <QuickStat label="Rules" value={ruleCount.toString()} />
            </div>

            {/* Ingest Key */}
            <div className="bg-[var(--isc-canvas)] border border-[var(--isc-dark-sage)]/10 px-3 py-2 rounded flex items-center gap-2 relative">
              <span className="text-[9px] text-[var(--isc-dark-sage)]/30 font-display font-bold tracking-widest">KEY:</span>
              <code className="text-[11px] font-mono text-[var(--isc-dark-sage)]">{ingestKey.slice(0, 12)}...</code>
              <button onClick={copyKey} className="text-[var(--isc-sage)] hover:text-[var(--isc-dark-sage)] transition-colors p-0.5" title="Copy ingest key">
                {copied ? <CheckCircle size={14} weight="fill" /> : <Copy size={14} />}
              </button>
            </div>

            {/* cURL Guide */}
            <button
              onClick={() => setShowCurl(!showCurl)}
              className="p-2.5 bg-[var(--isc-dark-sage)] text-[var(--isc-sage)] rounded-lg hover:opacity-90 transition-all"
              title="Quick start guide"
            >
              <Terminal size={16} weight="bold" />
            </button>
          </div>
        </div>

        {/* Quick Start Dropdown */}
        {showCurl && (
          <div className="mb-6 bg-[var(--isc-dark-sage)] rounded-lg p-5 animate-in slide-in-from-top-2 duration-200">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[10px] font-display font-bold text-[var(--isc-sage)]/60 uppercase tracking-widest">Quick_Start / cURL</span>
              <button onClick={() => setShowCurl(false)} className="text-[var(--isc-sage)]/40 hover:text-[var(--isc-sage)] transition-colors text-sm">✕</button>
            </div>
            <pre className="text-[11px] font-mono text-[var(--isc-sage)] leading-relaxed overflow-x-auto">
{`curl -X POST http://localhost:8081/v1/signals \\
  -H "X-ISC-Project-Key: ${ingestKey}" \\
  -H "Content-Type: application/json" \\
  -d '{
    "id": "01HXXXX...",
    "source": "my.service",
    "type": "event.created",
    "trace_id": "trace-001",
    "payload": { "key": "value" },
    "emitted_at": "${new Date().toISOString()}"
  }'`}
            </pre>
          </div>
        )}

        {/* Tab Navigation */}
        <div className="flex gap-0 border-b-0">
          {visibleTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-5 py-3 text-[11px] font-display font-bold uppercase tracking-widest transition-all relative ${
                  isActive
                    ? "text-[var(--isc-dark-sage)] bg-[var(--isc-canvas)]"
                    : "text-[var(--isc-dark-sage)]/40 hover:text-[var(--isc-dark-sage)]/70 hover:bg-[var(--isc-canvas)]/50"
                }`}
              >
                <Icon size={15} weight={isActive ? "fill" : "regular"} />
                {tab.label}
                {isActive && (
                  <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-[var(--isc-sage)]" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab Content */}
      <div className="p-8 min-h-[600px]">
        {activeTab === "stream" && (
          <div className="bg-white border border-[var(--isc-dark-sage)]/5 rounded-lg overflow-hidden" style={{ height: "calc(100vh - 320px)" }}>
            <SignalStreamView projectId={projectId} orgId={orgId} />
          </div>
        )}
        {activeTab === "metrics" && (
          <SignalMetrics projectId={projectId} />
        )}
        {activeTab === "schemas" && (
          <SignalSchemasPanel projectId={projectId} />
        )}
        {activeTab === "rules" && (
          <SignalRulesPanel projectId={projectId} />
        )}
        {activeTab === "config" && (
          <SignalConfigPanel
            projectId={projectId}
            onClose={() => setActiveTab("stream")}
          />
        )}
      </div>
    </div>
  );
}

function QuickStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="text-right">
      <div className="text-sm font-display font-bold text-[var(--isc-dark-sage)] tracking-tight">{value}</div>
      <div className="text-[8px] font-display font-bold text-[var(--isc-dark-sage)]/30 uppercase tracking-widest">{label}</div>
    </div>
  );
}
