"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { SignalStream } from "@/lib/ws";
import { SignalInspector } from "./SignalInspector";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Search, Clock, Database, Hash } from "lucide-react";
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

type Props = {
  projectId: string;
  orgId: string;
};

const MAX_SIGNALS = 1000;

export function SignalStreamView({ projectId, orgId }: Props) {
  const [signals, setSignals] = useState<Signal[]>([]);
  const [selected, setSelected] = useState<Signal | null>(null);
  const [status, setStatus] = useState<string>("connecting");
  const [filter, setFilter] = useState({ source: "", type: "" });
  const parentRef = useRef<HTMLDivElement>(null);
  const streamRef = useRef<SignalStream | null>(null);

  const getToken = useCallback(async () => {
    const res = await fetch(`/api/ws-token?projectId=${projectId}`);
    if (!res.ok) throw new Error(`ws-token request failed: ${res.status}`);
    const data = await res.json();
    return data.token as string;
  }, [projectId]);

  useEffect(() => {
    const stream = new SignalStream({
      projectId,
      getToken,
      onSignal: (sig) => {
        setSignals((prev) => {
          const next = [sig, ...prev];
          return next.length > MAX_SIGNALS ? next.slice(0, MAX_SIGNALS) : next;
        });
      },
      onStatus: (s) => setStatus(s),
    });

    stream.start();
    streamRef.current = stream;
    return () => stream.stop();
  }, [projectId, getToken]);

  const filtered = signals.filter((s) =>
    (!filter.source || s.source.toLowerCase().includes(filter.source.toLowerCase())) &&
    (!filter.type || s.type.toLowerCase().includes(filter.type.toLowerCase()))
  );

  const virtualizer = useVirtualizer({
    count: filtered.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 40,
    overscan: 15,
  });

  return (
    <div className="flex h-full font-display bg-white">
      {/* Stream Panel */}
      <div className="flex-1 flex flex-col min-w-0 border-r border-[var(--isc-dark-sage)]/5">
        {/* Toolbar */}
        <div className="h-12 px-4 border-b border-[var(--isc-dark-sage)]/10 flex items-center gap-4 bg-white sticky top-0 z-20">
          <div className="flex items-center gap-2">
            <div className={cn(
              "w-2 h-2 rounded-none",
              status === "connected" ? "bg-green-500 shadow-[0_0_4px_rgba(34,197,94,0.4)]" :
                status === "connecting" ? "bg-amber-400" : "bg-red-500"
            )} />
            <span className="text-[9px] font-bold uppercase tracking-widest text-[var(--isc-dark-sage)]/60">
              {status}
            </span>
          </div>

          <div className="h-4 w-px bg-[var(--isc-dark-sage)]/10" />

          <div className="flex items-center gap-2 flex-1 max-w-xl">
            <div className="relative flex-1 group">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3 text-[var(--isc-dark-sage)]/30 transition-colors" />
              <Input
                placeholder="Filter source..."
                value={filter.source}
                onChange={(e) => setFilter(f => ({ ...f, source: e.target.value }))}
                className="pl-8 h-8 bg-[var(--isc-canvas)]/50 border-none text-[10px] font-bold tracking-tight focus-visible:ring-1 focus-visible:ring-[var(--isc-sage)] rounded-none placeholder:text-[var(--isc-dark-sage)]/20"
              />
            </div>
            <div className="relative flex-1 group">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3 text-[var(--isc-dark-sage)]/30 transition-colors" />
              <Input
                placeholder="Filter type..."
                value={filter.type}
                onChange={(e) => setFilter(f => ({ ...f, type: e.target.value }))}
                className="pl-8 h-8 bg-[var(--isc-canvas)]/50 border-none text-[10px] font-bold tracking-tight focus-visible:ring-1 focus-visible:ring-[var(--isc-sage)] rounded-none placeholder:text-[var(--isc-dark-sage)]/20"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 ml-auto">
            <Badge variant="outline" className="h-6 border-[var(--isc-dark-sage)]/10 text-[var(--isc-dark-sage)]/40 font-mono text-[8px] px-1.5 rounded-none uppercase">
              {filtered.length} SIGS
            </Badge>
          </div>
        </div>

        {/* Virtualized list or Empty State */}
        <div
          ref={parentRef}
          className="flex-1 overflow-auto bg-[var(--isc-canvas)]/10"
        >
          {filtered.length === 0 ? (
            <div className="h-full w-full flex flex-col items-center justify-center animate-in fade-in duration-700">
              <div className="flex flex-col items-center gap-6 max-w-sm text-center">
                <div className="relative">
                  <div className="size-16 border border-[var(--isc-dark-sage)]/10 flex items-center justify-center">
                    <Database className="size-6 text-[var(--isc-dark-sage)]/20" />
                  </div>
                  <div className="absolute -bottom-2 -right-2 size-6 bg-[var(--isc-sage)] flex items-center justify-center">
                    <div className="size-1.5 bg-[var(--isc-dark-sage)] animate-pulse" />
                  </div>
                </div>
                <div className="space-y-2">
                  <h3 className="text-[11px] font-display font-bold uppercase tracking-[0.3em] text-[var(--isc-dark-sage)]/40">
                    Waiting_For_Ingestion...
                  </h3>
                  <p className="text-[10px] font-body font-bold text-[var(--isc-dark-sage)]/20 uppercase tracking-widest leading-relaxed">
                    No signals matching your filters have been received on this channel yet.
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="relative w-full" style={{ height: virtualizer.getTotalSize() }}>
              {virtualizer.getVirtualItems().map((item) => {
                const sig = filtered[item.index]!;
                const isSelected = selected?.id === sig.id;
                return (
                  <div
                    key={sig.id}
                    data-index={item.index}
                    ref={virtualizer.measureElement}
                    onClick={() => setSelected(isSelected ? null : sig)}
                    className={cn(
                      "absolute top-0 left-0 w-full flex items-center gap-4 px-4 py-2 border-b border-[var(--isc-dark-sage)]/5 cursor-pointer transition-all hover:bg-white/80",
                      isSelected ? "bg-white border-l-2 border-l-[var(--isc-sage)]" : "bg-transparent"
                    )}
                    style={{ transform: `translateY(${item.start}px)` }}
                  >
                    <div className="flex items-center gap-1.5 w-20 shrink-0">
                      <span className="text-[9px] font-mono font-bold text-[var(--isc-dark-sage)]/40">
                        {new Date(sig.ingestedAt).toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 min-w-[200px]">
                      <div className="flex items-center gap-1.5 px-1.5 py-0.5 bg-[var(--isc-sage)]/10 rounded-none border border-[var(--isc-sage)]/10">
                        <span className="text-[9px] font-bold text-[var(--isc-dark-sage)] uppercase tracking-tight">{sig.source}</span>
                      </div>
                      <div className="flex items-center gap-1.5 px-1.5 py-0.5 border border-[var(--isc-dark-sage)]/10 rounded-none bg-white">
                        <span className="text-[9px] font-bold text-[var(--isc-dark-sage)]/80 uppercase tracking-tight">{sig.type}</span>
                      </div>
                    </div>

                    <div className="flex-1 min-w-0 flex items-center gap-3">
                      <p className="text-[9px] font-mono text-[var(--isc-dark-sage)]/30 truncate flex-1">
                        {JSON.stringify(sig.payload)}
                      </p>
                    </div>

                    <div className="text-[8px] font-mono text-[var(--isc-dark-sage)]/10">
                      {sig.id.slice(-6)}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

      </div>

      {/* Inspector slide-in */}
      {selected && (
        <SignalInspector
          signal={selected}
          projectId={projectId}
          orgId={orgId}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  );
}


