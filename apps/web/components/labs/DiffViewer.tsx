"use client";

import { useState } from "react";

type NodeDiff = {
  node_id: string;
  change: "added" | "removed" | "modified";
  base_config?: Record<string, unknown>;
  head_config?: Record<string, unknown>;
};

type Props = { sessionId: string; projectId: string; orgId: string; pipelineId: string };

export function DiffViewer({ sessionId, projectId, orgId, pipelineId }: Props) {
  const [baseV, setBaseV]     = useState(1);
  const [headV, setHeadV]     = useState(2);
  const [diffs, setDiffs]     = useState<NodeDiff[]>([]);
  const [loading, setLoading] = useState(false);
  const [computed, setComputed] = useState(false);

  async function compute() {
    setLoading(true);
    const res = await fetch(
      `/api/orgs/${orgId}/projects/${projectId}/lab-sessions/${sessionId}/diff`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          base_version: baseV,
          head_version: headV,
          pipeline_id:  pipelineId,
        }),
      }
    );
    const d = await res.json();
    setDiffs(d.data?.node_diffs ?? []);
    setLoading(false);
    setComputed(true);
  }

  const changeColor = (c: string) =>
    c === "added" ? "#B8C97A" : c === "removed" ? "#FF4D1C" : "#f5a623";

  const changePrefix = (c: string) =>
    c === "added" ? "+" : c === "removed" ? "−" : "~";

  return (
    <div style={{ padding: "1.5rem", fontFamily: "var(--font-display)", maxWidth: "860px" }}>
      <h2 style={{ fontSize: "0.85rem", color: "var(--isc-dark-sage)", letterSpacing: "0.05em", marginBottom: "1.25rem" }}>
        pipeline_diff
      </h2>

      {/* Version selector */}
      <div style={{ display: "flex", alignItems: "center", gap: "1rem", marginBottom: "1.5rem" }}>
        <div>
          <Label>Base Version</Label>
          <input
            type="number" min={1} value={baseV}
            onChange={(e) => setBaseV(parseInt(e.target.value) || 1)}
            style={numInput}
          />
        </div>
        <span style={{ fontSize: "1rem", color: "#999", marginTop: "18px" }}>→</span>
        <div>
          <Label>Head Version</Label>
          <input
            type="number" min={1} value={headV}
            onChange={(e) => setHeadV(parseInt(e.target.value) || 2)}
            style={numInput}
          />
        </div>
        <button
          onClick={compute} disabled={loading}
          style={{
            padding: "0.5rem 1rem", marginTop: "18px",
            background: "var(--isc-dark-sage)", color: "var(--isc-sage)",
            fontFamily: "var(--font-display)", fontSize: "0.72rem",
            border: "none", cursor: "pointer",
          }}
        >
          {loading ? "computing..." : "compute_diff()"}
        </button>
      </div>

      {/* Diff results */}
      {computed && diffs.length === 0 && (
        <div style={{
          padding: "1rem", border: "1px solid rgba(184,201,122,0.3)",
          background: "rgba(184,201,122,0.06)", fontSize: "0.75rem", color: "var(--isc-dark-sage)",
        }}>
          ✓ No changes between v{baseV} and v{headV}
        </div>
      )}

      {diffs.map((diff) => (
        <div key={diff.node_id} style={{
          border: `1px solid ${changeColor(diff.change)}33`,
          marginBottom: "0.75rem",
          overflow: "hidden",
        }}>
          {/* Node header */}
          <div style={{
            padding: "0.6rem 0.85rem",
            background: `${changeColor(diff.change)}11`,
            borderBottom: `1px solid ${changeColor(diff.change)}33`,
            display: "flex", alignItems: "center", gap: "0.75rem",
            fontSize: "0.72rem",
          }}>
            <span style={{
              color: changeColor(diff.change),
              fontSize: "0.85rem", fontWeight: 700, minWidth: "16px",
            }}>
              {changePrefix(diff.change)}
            </span>
            <span style={{ color: "var(--isc-dark-sage)" }}>node: {diff.node_id}</span>
            <span style={{
              fontSize: "0.6rem", padding: "2px 6px",
              border: `1px solid ${changeColor(diff.change)}`,
              color: changeColor(diff.change),
              letterSpacing: "0.05em",
            }}>
              {diff.change.toUpperCase()}
            </span>
          </div>

          {/* Side-by-side config diff */}
          {diff.change === "modified" && (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr" }}>
              <div style={{ padding: "0.75rem", borderRight: "1px solid rgba(255,77,28,0.2)" }}>
                <div style={{ fontSize: "0.6rem", color: "#FF4D1C", marginBottom: "0.5rem", letterSpacing: "0.05em" }}>
                  BASE v{baseV}
                </div>
                <pre style={{
                  margin: 0, fontSize: "0.68rem", lineHeight: 1.6,
                  color: "#666", whiteSpace: "pre-wrap", wordBreak: "break-all",
                }}>
                  {JSON.stringify(diff.base_config, null, 2)}
                </pre>
              </div>
              <div style={{ padding: "0.75rem" }}>
                <div style={{ fontSize: "0.6rem", color: "#B8C97A", marginBottom: "0.5rem", letterSpacing: "0.05em" }}>
                  HEAD v{headV}
                </div>
                <pre style={{
                  margin: 0, fontSize: "0.68rem", lineHeight: 1.6,
                  color: "var(--isc-near-black)", whiteSpace: "pre-wrap", wordBreak: "break-all",
                }}>
                  {JSON.stringify(diff.head_config, null, 2)}
                </pre>
              </div>
            </div>
          )}

          {diff.change === "added" && (
            <div style={{ padding: "0.75rem" }}>
              <pre style={{ margin: 0, fontSize: "0.68rem", lineHeight: 1.6, color: "#B8C97A" }}>
                {JSON.stringify(diff.head_config, null, 2)}
              </pre>
            </div>
          )}

          {diff.change === "removed" && (
            <div style={{ padding: "0.75rem" }}>
              <pre style={{ margin: 0, fontSize: "0.68rem", lineHeight: 1.6, color: "#FF4D1C", textDecoration: "line-through" }}>
                {JSON.stringify(diff.base_config, null, 2)}
              </pre>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

function Label({ children }: { children: React.ReactNode }) {
  return <div style={{ fontSize: "0.65rem", color: "#777", marginBottom: "3px" }}>{children}</div>;
}

const numInput: React.CSSProperties = {
  width: "80px", padding: "0.4rem 0.5rem",
  border: "1px solid var(--isc-sage)", background: "var(--isc-canvas)",
  fontFamily: "var(--font-display)", fontSize: "0.75rem", outline: "none",
};
