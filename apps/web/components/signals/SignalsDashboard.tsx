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
            <BreadcrumbLink>
              <Link href="/dashboard" className="text-[10px] uppercase tracking-widest font-bold">Dashboard</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbLink>
              <Link href={`/dashboard/${orgSlug}`} className="text-[10px] uppercase tracking-widest font-bold">{orgSlug}</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbLink>
              <Link href={`/dashboard/${orgSlug}/${projectId}`} className="text-[10px] uppercase tracking-widest font-bold">{projectName}</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage className="text-[10px] uppercase tracking-widest font-bold text-[var(--isc-dark-sage)]">Signals</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      {/* Page Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <Zap className="size-5 text-[var(--isc-dark-sage)]" />
            <h1 className="text-3xl font-display font-bold text-[var(--isc-dark-sage)] tracking-tighter">
              Signal_Control_Plane
            </h1>
          </div>
          <p className="text-[var(--isc-dark-sage)]/50 font-body text-xs max-w-xl uppercase tracking-widest font-bold">
            Ingest, observe, configure, and govern your signal pipeline.
          </p>
        </div>

        <div className="flex items-center gap-4">
          <div className="hidden lg:flex items-center gap-6 mr-4">
            <QuickStat icon={<Box className="size-3" />} label="Signals" value={totalSignals.toLocaleString()} />
            <QuickStat icon={<Database className="size-3" />} label="Schemas" value={schemaCount.toString()} />
            <QuickStat icon={<ShieldCheck className="size-3" />} label="Rules" value={ruleCount.toString()} />
          </div>

          <div className="flex items-center gap-2">
            <div className="bg-white border border-[var(--isc-dark-sage)]/20 px-3 py-1.5 rounded-sm flex items-center gap-3 shadow-sm group">
              <span className="text-[9px] text-[var(--isc-dark-sage)]/30 font-display font-bold tracking-[0.2em] uppercase">Key</span>
              <code className="text-[11px] font-mono font-bold text-[var(--isc-dark-sage)]">{ingestKey.slice(0, 8)}••••</code>
              <Button
                variant="ghost"
                size="icon"
                onClick={copyKey}
                className="size-6 text-[var(--isc-dark-sage)]/40 hover:text-[var(--isc-dark-sage)] hover:bg-[var(--isc-canvas)] rounded-none transition-colors"
              >
                {copied ? <Check className="size-3 text-green-600" /> : <Copy className="size-3" />}
              </Button>
            </div>

            <Button
              variant="outline"
              size="icon"
              onClick={() => setShowCurl(!showCurl)}
              className={cn(
                "size-10 rounded-sm border-[var(--isc-dark-sage)]/20 transition-all shadow-sm",
                showCurl ? "bg-[var(--isc-dark-sage)] text-[var(--isc-sage)] border-transparent" : "bg-white text-[var(--isc-dark-sage)] hover:bg-[var(--isc-canvas)]"
              )}
            >
              <Terminal className="size-4" />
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
      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as Tab)} className="w-full flex-1 flex flex-col overflow-hidden bg-isc-sage">
        <TabsList className="bg-[var(--isc-canvas)]/50 h-auto p-1 flex gap-1 border border-[var(--isc-dark-sage)]/10 w-full justify-start rounded-none mb-6 shrink-0">
          {visibleTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <TabsTrigger
                key={tab.id}
                value={tab.id}
                className={cn(
                  "flex items-center gap-2.5 px-6 py-2.5 text-[10px] font-display font-bold uppercase tracking-[0.2em] transition-all relative rounded-none border-none shadow-none",
                  "data-[state=active]:bg-[var(--isc-sage)] data-[state=active]:text-[var(--isc-dark-sage)] data-[state=active]:shadow-sm",
                  "text-[var(--isc-dark-sage)]/50 hover:text-[var(--isc-dark-sage)]"
                )}
              >
                <Icon className={cn("size-3.5", isActive ? "text-[var(--isc-dark-sage)]" : "text-current")} />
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
    <div className="flex items-center gap-2.5">
      <div className="text-[var(--isc-dark-sage)]/20">
        {icon}
      </div>
      <div>
        <div className="text-[13px] font-display font-bold text-[var(--isc-dark-sage)] tracking-tight leading-none mb-1">{value}</div>
        <div className="text-[8px] font-display font-bold text-[var(--isc-dark-sage)]/30 uppercase tracking-[0.2em]">{label}</div>
      </div>
    </div>
  );
}
