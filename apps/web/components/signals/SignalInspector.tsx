"use client";

import { useEffect, useState } from "react";
import { 
  X, 
  Terminal, 
  Activity, 
  Search,
  GitBranch,
  Copy,
  Check
} from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

type Signal = {
  id: string;
  source: string;
  type: string;
  payload: Record<string, unknown>;
  traceId: string;
  parentId?: string;
  tags: string[];
  emittedAt: string;
  ingestedAt: string;
};

type TraceNode = {
  signal: Signal;
  children: TraceNode[];
  depth: number;
};

type Props = {
  signal: Signal;
  projectId: string;
  orgId: string;
  onClose: () => void;
};

export function SignalInspector({ signal, projectId, orgId, onClose }: Props) {
  const [activeTab, setActiveTab] = useState<"payload" | "trace">("payload");
  const [trace, setTrace] = useState<TraceNode | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (activeTab !== "trace") return;
    setLoading(true);
    fetch(`/api/orgs/${orgId}/projects/${projectId}/signals/${signal.id}/trace`)
      .then((r) => r.json())
      .then((d) => setTrace(d.data))
      .finally(() => setLoading(false));
  }, [activeTab, signal.id, orgId, projectId]);

  const copyPayload = () => {
    navigator.clipboard.writeText(JSON.stringify(signal.payload, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="w-[420px] border-l border-[var(--isc-dark-sage)]/20 bg-white flex flex-col shadow-xl animate-in slide-in-from-right duration-200 z-30">
      {/* Header */}
      <div className="h-12 px-4 border-b border-[var(--isc-dark-sage)]/10 flex items-center justify-between bg-white shrink-0">
        <div className="flex items-center gap-2">
          <Search className="size-3.5 text-[var(--isc-dark-sage)]/40" />
          <span className="text-[10px] font-display font-bold uppercase tracking-[0.2em] text-[var(--isc-dark-sage)]">
            Signal_Inspector
          </span>
        </div>
        <Button variant="ghost" size="icon" onClick={onClose} className="size-7 text-[var(--isc-dark-sage)]/30 hover:text-[var(--isc-dark-sage)] hover:bg-[var(--isc-canvas)] rounded-none">
          <X className="size-4" />
        </Button>
      </div>

      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)} className="flex-1 flex flex-col min-h-0">
        {/* Tab Headers */}
        <TabsList className="bg-[var(--isc-canvas)]/50 h-auto p-1 flex border-b border-[var(--isc-dark-sage)]/10 rounded-none shrink-0 gap-1">
          <TabsTrigger 
            value="payload" 
            className="flex-1 py-2 text-[9px] font-display font-bold uppercase tracking-widest rounded-none data-[state=active]:bg-[var(--isc-sage)] data-[state=active]:text-[var(--isc-dark-sage)] data-[state=active]:shadow-sm"
          >
            Payload
          </TabsTrigger>
          <TabsTrigger 
            value="trace" 
            className="flex-1 py-2 text-[9px] font-display font-bold uppercase tracking-widest rounded-none data-[state=active]:bg-[var(--isc-sage)] data-[state=active]:text-[var(--isc-dark-sage)] data-[state=active]:shadow-sm"
          >
            Trace
          </TabsTrigger>
        </TabsList>

        {/* Content Area */}
        <div className="flex-1 overflow-auto bg-white">
          <TabsContent value="payload" className="m-0 p-6 space-y-6 focus-visible:ring-0">
            {/* Meta Data Section */}
            <div className="space-y-3">
              <div className="flex items-center gap-2 mb-2">
                <h3 className="text-[9px] font-display font-bold uppercase tracking-widest text-[var(--isc-dark-sage)]/40">Metadata</h3>
              </div>
              <div className="space-y-2">
                <MetaItem label="ID" value={signal.id} isMono />
                <MetaItem label="SOURCE" value={signal.source} isBadge />
                <MetaItem label="TYPE" value={signal.type} isBadge outline />
                <MetaItem label="TRACE" value={signal.traceId} isMono />
                <MetaItem label="TIME" value={new Date(signal.ingestedAt).toLocaleString()} />
              </div>
            </div>

            <Separator className="bg-[var(--isc-dark-sage)]/5" />

            {/* Payload Section */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Terminal className="size-3 text-[var(--isc-dark-sage)]/40" />
                  <h3 className="text-[9px] font-display font-bold uppercase tracking-widest text-[var(--isc-dark-sage)]/40">Payload</h3>
                </div>
                <Button variant="ghost" size="sm" onClick={copyPayload} className="h-6 px-2 text-[8px] font-bold uppercase tracking-widest text-[var(--isc-dark-sage)]/40 hover:text-[var(--isc-dark-sage)]">
                  {copied ? <Check className="size-3 mr-1" /> : <Copy className="size-3 mr-1" />}
                  {copied ? "Copied" : "Copy"}
                </Button>
              </div>
              <div className="bg-[var(--isc-canvas)]/50 p-4 border border-[var(--isc-dark-sage)]/10 rounded-none relative overflow-hidden group">
                <pre className="text-[11px] font-mono leading-relaxed text-[var(--isc-dark-sage)] overflow-auto max-h-[350px]">
                  {JSON.stringify(signal.payload, null, 2)}
                </pre>
              </div>
            </div>

            {/* Tags */}
            {signal.tags.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-[9px] font-display font-bold uppercase tracking-widest text-[var(--isc-dark-sage)]/40">Labels</h3>
                <div className="flex flex-wrap gap-1.5">
                  {signal.tags.map(tag => (
                    <span key={tag} className="bg-[var(--isc-canvas)] text-[var(--isc-dark-sage)]/60 border border-[var(--isc-dark-sage)]/10 px-1.5 py-0.5 text-[8px] font-mono uppercase font-bold">
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </TabsContent>

          <TabsContent value="trace" className="m-0 p-6 focus-visible:ring-0">
            {loading ? (
              <div className="flex flex-col items-center justify-center py-20 space-y-4">
                <Activity className="size-5 text-[var(--isc-sage)] animate-spin" />
                <p className="text-[9px] font-display font-bold uppercase tracking-widest text-[var(--isc-dark-sage)]/30">Syncing Trace...</p>
              </div>
            ) : trace ? (
              <div className="space-y-4">
                <div className="flex items-center gap-2 mb-2">
                  <GitBranch className="size-3 text-[var(--isc-dark-sage)]/40" />
                  <h3 className="text-[9px] font-display font-bold uppercase tracking-widest text-[var(--isc-dark-sage)]/40">Flow_Trace</h3>
                </div>
                <div className="relative pl-2 border-l border-[var(--isc-dark-sage)]/10">
                  <TraceTree node={trace} />
                </div>
              </div>
            ) : (
              <div className="text-center py-20 border border-dashed border-[var(--isc-dark-sage)]/10">
                <p className="text-[9px] text-[var(--isc-dark-sage)]/30 font-display uppercase tracking-widest font-bold">No trace available</p>
              </div>
            )}
          </TabsContent>
        </div>
      </Tabs>
    </div>
  );
}

function MetaItem({ label, value, isMono, isBadge, outline }: { label: string; value: string; isMono?: boolean; isBadge?: boolean; outline?: boolean }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-[8px] font-display font-bold text-[var(--isc-dark-sage)]/30 uppercase tracking-[0.15em]">{label}</span>
      {isBadge ? (
        <Badge 
          variant={outline ? "outline" : "secondary"} 
          className={cn(
            "text-[9px] font-bold px-1.5 py-0 rounded-none tracking-tight shadow-none",
            outline ? "border-[var(--isc-dark-sage)]/10 text-[var(--isc-dark-sage)]" : "bg-[var(--isc-sage)]/20 text-[var(--isc-dark-sage)] border-none"
          )}
        >
          {value}
        </Badge>
      ) : (
        <span className={cn(
          "text-[10px] font-bold text-[var(--isc-dark-sage)]",
          isMono ? "font-mono" : "font-body"
        )}>
          {value}
        </span>
      )}
    </div>
  );
}

function TraceTree({ node, depth = 0 }: { node: TraceNode; depth?: number }) {
  return (
    <div className="space-y-2 mb-2">
      <div className={cn(
        "flex items-center gap-2 p-2 border transition-all rounded-none",
        depth === 0 
          ? "bg-[var(--isc-sage)]/10 border-[var(--isc-sage)]/20" 
          : "bg-white border-[var(--isc-dark-sage)]/5"
      )}>
        <div className="flex flex-1 min-w-0 items-center gap-2">
          <span className="text-[9px] font-bold text-[var(--isc-dark-sage)] uppercase bg-[var(--isc-canvas)] px-1 border border-[var(--isc-dark-sage)]/10 shrink-0">{node.signal.source}</span>
          <span className="text-[10px] font-bold text-[var(--isc-dark-sage)] truncate">{node.signal.type}</span>
        </div>
        <span className="text-[8px] font-mono text-[var(--isc-dark-sage)]/20">{node.signal.id.slice(-4)}</span>
      </div>
      {node.children.length > 0 && (
        <div className="pl-4 space-y-2">
          {node.children.map((child) => (
            <TraceTree key={child.signal.id} node={child} depth={depth + 1} />
          ))}
        </div>
      )}
    </div>
  );
}


