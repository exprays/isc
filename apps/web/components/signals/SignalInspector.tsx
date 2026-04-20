"use client";

import { useEffect, useState } from "react";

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
  const [tab, setTab]     = useState<"payload" | "trace">("payload");
  const [trace, setTrace] = useState<TraceNode | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (tab !== "trace") return;
    setLoading(true);
    fetch(`/api/orgs/${orgId}/projects/${projectId}/signals/${signal.id}/trace`)
      .then((r) => r.json())
      .then((d) => setTrace(d.data))
      .finally(() => setLoading(false));
  }, [tab, signal.id, orgId, projectId]);

  return (
    <div style={{
      width: "420px",
      borderLeft: "1px solid var(--isc-sage)",
      background: "var(--isc-surface)",
      display: "flex",
      flexDirection: "column",
      fontFamily: "var(--font-display)",
      overflow: "hidden",
    }}>
      {/* Header */}
      <div style={{
        padding: "0.75rem 1rem",
        borderBottom: "1px solid var(--isc-sage)",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
      }}>
        <span style={{ fontSize: "0.75rem", color: "var(--isc-dark-sage)", letterSpacing: "0.05em" }}>
          signal_inspector
        </span>
        <button
          onClick={onClose}
          style={{ background: "none", border: "none", cursor: "pointer", color: "#999", fontSize: "1rem" }}
        >
          ✕
        </button>
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", borderBottom: "1px solid var(--isc-sage)" }}>
        {(["payload", "trace"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            style={{
              flex: 1,
              padding: "0.5rem",
              fontSize: "0.7rem",
              letterSpacing: "0.05em",
              background: tab === t ? "rgba(184,201,122,0.15)" : "none",
              border: "none",
              borderBottom: tab === t ? "2px solid var(--isc-sage)" : "2px solid transparent",
              cursor: "pointer",
              color: tab === t ? "var(--isc-dark-sage)" : "#999",
              fontFamily: "var(--font-display)",
            }}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Content */}
      <div style={{ flex: 1, overflow: "auto", padding: "1rem" }}>
        {tab === "payload" && (
          <>
            <MetaRow label="id"         value={signal.id} />
            <MetaRow label="source"     value={signal.source} />
            <MetaRow label="type"       value={signal.type} />
            <MetaRow label="trace_id"   value={signal.traceId} />
            {signal.parentId && <MetaRow label="parent_id" value={signal.parentId} />}
            <MetaRow label="emitted_at" value={new Date(signal.emittedAt).toISOString()} />
            <MetaRow label="ingested_at" value={new Date(signal.ingestedAt).toISOString()} />
            {signal.tags.length > 0 && (
              <MetaRow label="tags" value={signal.tags.join(", ")} />
            )}
            <div style={{ marginTop: "1rem" }}>
              <span style={{ fontSize: "0.65rem", color: "#999", letterSpacing: "0.05em" }}>PAYLOAD</span>
              <pre style={{
                marginTop: "0.5rem",
                padding: "0.75rem",
                background: "var(--isc-canvas)",
                fontSize: "0.72rem",
                lineHeight: 1.6,
                overflow: "auto",
                border: "1px solid rgba(184,201,122,0.3)",
                whiteSpace: "pre-wrap",
                wordBreak: "break-all",
              }}>
                {JSON.stringify(signal.payload, null, 2)}
              </pre>
            </div>
          </>
        )}

        {tab === "trace" && (
          <div>
            {loading && <span style={{ fontSize: "0.75rem", color: "#999" }}>loading trace...</span>}
            {!loading && trace && <TraceTree node={trace} />}
          </div>
        )}
      </div>
    </div>
  );
}

function MetaRow({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ display: "flex", gap: "0.5rem", marginBottom: "0.4rem", fontSize: "0.72rem" }}>
      <span style={{ color: "#999", minWidth: "90px" }}>{label}</span>
      <span style={{ color: "var(--isc-near-black)", wordBreak: "break-all" }}>{value}</span>
    </div>
  );
}

function TraceTree({ node, depth = 0 }: { node: TraceNode; depth?: number }) {
  return (
    <div style={{ marginLeft: depth * 16 }}>
      <div style={{
        padding: "0.4rem 0.6rem",
        marginBottom: "0.25rem",
        background: depth === 0 ? "rgba(184,201,122,0.15)" : "var(--isc-canvas)",
        border: "1px solid rgba(184,201,122,0.3)",
        fontSize: "0.7rem",
      }}>
        <span style={{ color: "var(--isc-dark-sage)" }}>{node.signal.source}</span>
        <span style={{ color: "#999", margin: "0 4px" }}>→</span>
        <span style={{ color: "var(--isc-near-black)" }}>{node.signal.type}</span>
        <span style={{ color: "#ccc", marginLeft: "8px" }}>{node.signal.id.slice(-8)}</span>
      </div>
      {node.children.map((child) => (
        <TraceTree key={child.signal.id} node={child} depth={depth + 1} />
      ))}
    </div>
  );
}
