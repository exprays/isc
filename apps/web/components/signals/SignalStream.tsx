"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { SignalStream } from "@/lib/ws";
import { SignalInspector } from "./SignalInspector";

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
  const [signals, setSignals]     = useState<Signal[]>([]);
  const [selected, setSelected]   = useState<Signal | null>(null);
  const [status, setStatus]       = useState<string>("connecting");
  const [filter, setFilter]       = useState({ source: "", type: "" });
  const parentRef                  = useRef<HTMLDivElement>(null);
  const streamRef                  = useRef<SignalStream | null>(null);

  const getToken = useCallback(async () => {
    const res = await fetch(`/api/ws-token?projectId=${projectId}`);
    if (!res.ok) {
      throw new Error(`ws-token request failed: ${res.status}`);
    }
    const data = await res.json();
    if (!data.token) {
      throw new Error("ws-token response missing token");
    }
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
    (!filter.source || s.source.includes(filter.source)) &&
    (!filter.type   || s.type.includes(filter.type))
  );

  const virtualizer = useVirtualizer({
    count: filtered.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 56,
    overscan: 10,
  });

  const statusColor = {
    connected:    "#B8C97A",
    connecting:   "#aaa",
    reconnecting: "#f5a623",
    disconnected: "#FF4D1C",
  }[status] as string ?? "#aaa";

  return (
    <div style={{ display: "flex", height: "100%", fontFamily: "var(--font-display)" }}>
      {/* Stream Panel */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
        {/* Toolbar */}
        <div style={{
          padding: "0.75rem 1rem",
          borderBottom: "1px solid var(--isc-sage)",
          display: "flex",
          alignItems: "center",
          gap: "1rem",
          background: "var(--isc-surface)",
        }}>
          <span style={{ fontSize: "0.75rem", color: statusColor, letterSpacing: "0.05em" }}>
            ● {status}
          </span>
          <input
            placeholder="filter source..."
            value={filter.source}
            onChange={(e) => setFilter((f) => ({ ...f, source: e.target.value }))}
            style={inputStyle}
          />
          <input
            placeholder="filter type..."
            value={filter.type}
            onChange={(e) => setFilter((f) => ({ ...f, type: e.target.value }))}
            style={inputStyle}
          />
          <span style={{ fontSize: "0.75rem", color: "#999", marginLeft: "auto" }}>
            {filtered.length} signal{filtered.length !== 1 ? "s" : ""}
          </span>
        </div>

        {/* Virtualized list */}
        <div
          ref={parentRef}
          style={{ flex: 1, overflow: "auto", background: "var(--isc-canvas)" }}
        >
          <div style={{ height: virtualizer.getTotalSize(), position: "relative" }}>
            {virtualizer.getVirtualItems().map((item) => {
              const sig = filtered[item.index]!;
              const isSelected = selected?.id === sig.id;
              return (
                <div
                  key={sig.id}
                  data-index={item.index}
                  ref={virtualizer.measureElement}
                  onClick={() => setSelected(isSelected ? null : sig)}
                  style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    width: "100%",
                    transform: `translateY(${item.start}px)`,
                    padding: "0.75rem 1rem",
                    borderBottom: "1px solid rgba(184,201,122,0.2)",
                    display: "flex",
                    alignItems: "center",
                    gap: "0.75rem",
                    cursor: "pointer",
                    background: isSelected ? "rgba(184,201,122,0.12)" : "transparent",
                  }}
                >
                  <span style={{ fontSize: "0.7rem", color: "#999", minWidth: "80px" }}>
                    {new Date(sig.ingestedAt).toISOString().split("T")[1]?.slice(0, 8)}
                  </span>
                  <span style={{
                    fontSize: "0.7rem",
                    padding: "2px 6px",
                    background: "rgba(184,201,122,0.2)",
                    color: "var(--isc-dark-sage)",
                    borderRadius: "2px",
                  }}>
                    {sig.source}
                  </span>
                  <span style={{
                    fontSize: "0.7rem",
                    padding: "2px 6px",
                    border: "1px solid var(--isc-sage)",
                    color: "var(--isc-near-black)",
                    borderRadius: "2px",
                  }}>
                    {sig.type}
                  </span>
                  <span style={{ fontSize: "0.7rem", color: "#999", flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {JSON.stringify(sig.payload)}
                  </span>
                </div>
              );
            })}
          </div>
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

const inputStyle: React.CSSProperties = {
  padding: "0.35rem 0.6rem",
  border: "1px solid var(--isc-sage)",
  background: "var(--isc-canvas)",
  fontFamily: "var(--font-display)",
  fontSize: "0.75rem",
  outline: "none",
  width: "160px",
};
