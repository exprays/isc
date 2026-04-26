"use client";

import { useState } from "react";
import {
  Activity,
  Settings,
  GitBranch,
  Filter,
  BarChart3,
  Copy,
  Check,
  Terminal,
  Box,
  Database,
  ShieldCheck,
  Zap,
  X
} from "lucide-react";
import { SignalStreamView } from "./SignalStream";
import { SignalConfigPanel } from "./SignalConfigPanel";
import { SignalSchemasPanel } from "./SignalSchemasPanel";
import { SignalRulesPanel } from "./SignalRulesPanel";
import { SignalMetrics } from "./SignalMetrics";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator
} from "@/components/ui/breadcrumb";
import Link from "next/link";
import { cn } from "@/lib/utils";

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

const TABS: { id: Tab; label: string; icon: any; adminOnly?: boolean }[] = [
  { id: "stream", label: "Live_Stream", icon: Activity },
  { id: "metrics", label: "Metrics", icon: BarChart3 },
  { id: "schemas", label: "Schemas", icon: GitBranch },
  { id: "rules", label: "Rules", icon: Filter },
  { id: "config", label: "Config", icon: Settings, adminOnly: true },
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
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in duration-500 px-4 md:px-0">
      {/* Breadcrumbs */}
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink render={<Link href="/dashboard" className="text-[10px] uppercase tracking-widest font-bold" />}>
              Dashboard
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbLink render={<Link href={`/dashboard/${orgSlug}`} className="text-[10px] uppercase tracking-widest font-bold" />}>
              {orgSlug}
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbLink render={<Link href={`/dashboard/${orgSlug}/${projectId}`} className="text-[10px] uppercase tracking-widest font-bold" />}>
              {projectName}
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage className="text-[10px] uppercase tracking-widest font-bold text-[var(--isc-dark-sage)]">Signals</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      {/* Page Header */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-end gap-6 border-b-2 border-[var(--isc-dark-sage)]/10 pb-8 relative mt-4">
        <div className="absolute -top-12 -right-4 text-[80px] md:text-[120px] font-display font-black text-[var(--isc-dark-sage)]/[0.03] select-none pointer-events-none">
          SIG_CTRL
        </div>
        
        <div className="space-y-4 relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-[var(--isc-dark-sage)] text-[var(--isc-sage)] text-[9px] font-bold font-display uppercase tracking-[0.3em] shadow-sm">
            <div className="w-1.5 h-1.5 rounded-full bg-[var(--isc-sage)] animate-pulse" />
            LIVE_MONITOR // {orgSlug.toUpperCase()}
          </div>
          <h1 className="text-4xl md:text-6xl font-display font-black text-[var(--isc-dark-sage)] tracking-tighter uppercase leading-none">
            Signals_
          </h1>
          <p className="text-[var(--isc-dark-sage)]/60 font-medium text-sm md:text-base max-w-xl leading-relaxed">
            Ingest, observe, configure, and govern your signal pipeline with zero-latency streaming.
          </p>
        </div>

        <div className="flex flex-col items-end gap-4 relative z-10 w-full lg:w-auto">
          {/* Stats Bar */}
          <div className="flex items-center gap-6 bg-white border-2 border-[var(--isc-dark-sage)]/10 p-3 shadow-sm w-full lg:w-auto justify-between lg:justify-end">
            <QuickStat icon={<Box className="size-4" />} label="Signals" value={totalSignals.toLocaleString()} />
            <div className="w-px h-8 bg-[var(--isc-dark-sage)]/10" />
            <QuickStat icon={<Database className="size-4" />} label="Schemas" value={schemaCount.toString()} />
            <div className="w-px h-8 bg-[var(--isc-dark-sage)]/10" />
            <QuickStat icon={<ShieldCheck className="size-4" />} label="Rules" value={ruleCount.toString()} />
          </div>

          <div className="flex items-center gap-2 w-full lg:w-auto">
            <div className="flex-1 lg:flex-none bg-white border-2 border-[var(--isc-dark-sage)]/10 px-4 py-2 flex items-center justify-between gap-4 shadow-sm group">
              <span className="text-[10px] text-[var(--isc-dark-sage)]/40 font-display font-bold tracking-[0.2em] uppercase">Ingest_Key</span>
              <code className="text-[13px] font-mono font-bold text-[var(--isc-dark-sage)] tracking-tight">{ingestKey.slice(0, 8)}••••</code>
              <Button
                variant="ghost"
                size="icon"
                onClick={copyKey}
                className="size-7 bg-[var(--isc-canvas)] text-[var(--isc-dark-sage)]/60 hover:text-[var(--isc-sage)] hover:bg-[var(--isc-dark-sage)] rounded-none transition-colors border border-[var(--isc-dark-sage)]/10"
              >
                {copied ? <Check className="size-3.5 text-green-400" /> : <Copy className="size-3.5" />}
              </Button>
            </div>

            <Button
              variant="outline"
              size="icon"
              onClick={() => setShowCurl(!showCurl)}
              className={cn(
                "size-12 rounded-none border-2 transition-all shadow-sm shrink-0",
                showCurl ? "bg-[var(--isc-dark-sage)] text-[var(--isc-sage)] border-[var(--isc-dark-sage)]" : "bg-white border-[var(--isc-dark-sage)]/10 text-[var(--isc-dark-sage)] hover:border-[var(--isc-dark-sage)]"
              )}
            >
              <Terminal className="size-5" />
            </Button>
          </div>
        </div>
      </div>

      {/* cURL Guide Dropdown */}
      {showCurl && (
        <Card className="bg-[var(--isc-dark-sage)] border-none shadow-xl rounded-sm overflow-hidden animate-in slide-in-from-top-2 duration-200">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <Terminal className="size-4 text-[var(--isc-sage)]" />
                <span className="text-[10px] font-display font-bold text-[var(--isc-sage)] uppercase tracking-[0.3em]">Quick_Start / HTTP_INGEST</span>
              </div>
              <Button variant="ghost" size="icon" onClick={() => setShowCurl(false)} className="text-[var(--isc-sage)]/40 hover:text-[var(--isc-sage)] hover:bg-white/5 rounded-none size-6">
                <X className="size-4" />
              </Button>
            </div>
            <div className="bg-black/20 p-4 relative group border border-white/5">
              <pre className="text-[11px] font-mono text-[var(--isc-sage)] leading-relaxed overflow-x-auto selection:bg-[var(--isc-sage)]/30">
                {`curl -X POST https://api.isc.ai/v1/signals \\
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
          </CardContent>
        </Card>
      )}

      {/* Main Content Tabs */}
      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as Tab)} className="w-full flex-1 flex flex-col overflow-hidden bg-transparent mt-4">
        <TabsList className="bg-transparent h-auto p-0 flex gap-2 w-full justify-start rounded-none mb-6 shrink-0 overflow-x-auto border-b-2 border-[var(--isc-dark-sage)]/10">
          {visibleTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <TabsTrigger
                key={tab.id}
                value={tab.id}
                className={cn(
                  "flex items-center gap-3 px-6 py-4 text-[11px] font-display font-black uppercase tracking-[0.2em] transition-all relative rounded-none border-b-2 border-transparent shadow-none min-w-max",
                  "data-[state=active]:bg-[var(--isc-dark-sage)] data-[state=active]:text-[var(--isc-sage)] data-[state=active]:border-[var(--isc-dark-sage)]",
                  "text-[var(--isc-dark-sage)]/50 hover:text-[var(--isc-dark-sage)] hover:bg-[var(--isc-dark-sage)]/5"
                )}
              >
                <Icon className={cn("size-4", isActive ? "text-[var(--isc-sage)]" : "text-current")} />
                {tab.label}
              </TabsTrigger>
            );
          })}
        </TabsList>

        <div className="flex-1 animate-in fade-in slide-in-from-bottom-1 duration-300 min-h-0">
          <TabsContent value="stream" className="m-0 focus-visible:ring-0 h-full">
            <Card className="border border-[var(--isc-dark-sage)]/10 bg-white shadow-sm rounded-none overflow-hidden h-[calc(100vh-280px)]">
              <SignalStreamView projectId={projectId} orgId={orgId} />
            </Card>
          </TabsContent>

          <TabsContent value="metrics" className="m-0 focus-visible:ring-0">
            <SignalMetrics projectId={projectId} />
          </TabsContent>

          <TabsContent value="schemas" className="m-0 focus-visible:ring-0">
            <SignalSchemasPanel projectId={projectId} />
          </TabsContent>

          <TabsContent value="rules" className="m-0 focus-visible:ring-0">
            <SignalRulesPanel projectId={projectId} />
          </TabsContent>

          <TabsContent value="config" className="m-0 focus-visible:ring-0">
            <SignalConfigPanel
              projectId={projectId}
              onClose={() => setActiveTab("stream")}
            />
          </TabsContent>
        </div>
      </Tabs>
    </div>
  );
}

function QuickStat({ icon, label, value }: { icon: any; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3">
      <div className="w-8 h-8 bg-[var(--isc-canvas)] border border-[var(--isc-dark-sage)]/10 flex items-center justify-center text-[var(--isc-dark-sage)]/50">
        {icon}
      </div>
      <div>
        <div className="text-sm font-display font-black text-[var(--isc-dark-sage)] tracking-tighter leading-none mb-1">{value}</div>
        <div className="text-[9px] font-display font-bold text-[var(--isc-dark-sage)]/40 uppercase tracking-[0.2em]">{label}</div>
      </div>
    </div>
  );
}
