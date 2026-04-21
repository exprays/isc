"use client";

import { useState, useEffect, useRef } from "react";

type Assertion = {
  id: string;
  name: string;
  enabled: boolean;
  auto_mode: boolean;
  auto_interval_sec: number;
  last_run_at: string | null;
  last_status: string | null;
  yaml: string;
};

type Props = { sessionId: string; orgId: string; projectId: string };

const TEMPLATE = `version: sigil/v1
name: my-assertion
description: Validate signal integrity

assertions:
  - id: check_source_exists
    description: Source field must be present
    match:
      source: "*"
    expect:
      - field: source
        op: exists
    on_fail: error

  - id: check_payload_amount
    description: Payment amount must be positive
    match:
      source: stripe.event
      type: payment_intent.succeeded
    expect:
      - field: payload.amount
        op: gt
        value: 0
    on_fail: warn
`;

export function SigilEditor({ sessionId, orgId, projectId }: Props) {
  const [assertions, setAssertions] = useState<Assertion[]>([]);
  const [selected, setSelected] = useState<Assertion | null>(null);
  const [yaml, setYaml] = useState(TEMPLATE);
  const [name, setName] = useState("");
  const [autoMode, setAutoMode] = useState(false);
  const [autoInterval, setAutoInterval] = useState(60);
  const [creating, setCreating] = useState(false);
  const [results, setResults] = useState<any[]>([]);
  const [running, setRunning] = useState(false);
  const autoTimers = useRef<Map<string, ReturnType<typeof setInterval>>>(new Map());

  useEffect(() => {
    loadAssertions();
    return () => { autoTimers.current.forEach(clearInterval); };
  }, [sessionId]);

  useEffect(() => {
    assertions.forEach((a) => {
      if (a.auto_mode && a.enabled && !autoTimers.current.has(a.id)) {
        const timer = setInterval(() => runAssertion(a.id), a.auto_interval_sec * 1000);
        autoTimers.current.set(a.id, timer);
      } else if ((!a.auto_mode || !a.enabled) && autoTimers.current.has(a.id)) {
        clearInterval(autoTimers.current.get(a.id)!);
        autoTimers.current.delete(a.id);
      }
    });
  }, [assertions]);

  async function loadAssertions() {
    const res = await fetch(
      `/api/orgs/${orgId}/projects/${projectId}/lab-sessions/${sessionId}/assertions`
    );
    const d = await res.json();
    setAssertions(d.data ?? []);
  }

  async function create() {
    if (!name || !yaml) return;
    setCreating(true);
    await fetch(
      `/api/orgs/${orgId}/projects/${projectId}/lab-sessions/${sessionId}/assertions`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, yaml, auto_mode: autoMode, auto_interval_sec: autoInterval }),
      }
    );
    setName(""); setCreating(false);
    loadAssertions();
  }

  async function runAssertion(id: string) {
    setRunning(true);
    const res = await fetch(
      `/api/orgs/${orgId}/projects/${projectId}/lab-sessions/${sessionId}/assertions/${id}/run`,
      { method: "POST" }
    );
    const d = await res.json();
    setResults(d.results ?? []);
    setRunning(false);
    loadAssertions();
  }

  const statusColor = (s: string | null) =>
    s === "pass" ? "#B8C97A" : s === "fail" ? "#FF4D1C" : s === "error" ? "#f5a623" : "#999";

  return (
    <div style={{ display: "flex", height: "100%", fontFamily: "var(--font-display)" }}>
      {/* Left: assertion list */}
      <div style={{ width: "220px", borderRight: "1px solid var(--isc-sage)", overflow: "auto" }}>
        <div style={{
          padding: "0.75rem", borderBottom: "1px solid var(--isc-sage)",
          fontSize: "0.65rem", color: "#999", letterSpacing: "0.08em",
        }}>
          SIGIL_ASSERTIONS
        </div>

        {assertions.map((a) => (
          <div
            key={a.id}
            onClick={() => { setSelected(a); setYaml(a.yaml); setName(a.name); }}
            style={{
              padding: "0.6rem 0.75rem",
              borderBottom: "1px solid rgba(184,201,122,0.15)",
              cursor: "pointer",
              background: selected?.id === a.id ? "rgba(184,201,122,0.1)" : "transparent",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: "0.72rem", color: "var(--isc-dark-sage)" }}>{a.name}</span>
              <span style={{ fontSize: "0.6rem", color: statusColor(a.last_status) }}>●</span>
            </div>
            <div style={{ fontSize: "0.6rem", color: "#999", marginTop: "2px" }}>
              {a.auto_mode ? `auto ${a.auto_interval_sec}s` : "manual"}
            </div>
          </div>
        ))}

        <div style={{ padding: "0.75rem" }}>
          <button
            onClick={() => { setSelected(null); setYaml(TEMPLATE); setName(""); }}
            style={{
              width: "100%", padding: "0.4rem",
              background: "var(--isc-canvas)", border: "1px solid var(--isc-sage)",
              fontFamily: "var(--font-display)", fontSize: "0.65rem",
              cursor: "pointer", color: "var(--isc-dark-sage)",
            }}
          >
            + new
          </button>
        </div>
      </div>

      {/* Right: editor */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
        {/* Editor toolbar */}
        <div style={{
          padding: "0.6rem 1rem", borderBottom: "1px solid var(--isc-sage)",
          background: "var(--isc-surface)", display: "flex", gap: "0.75rem",
          alignItems: "center", fontSize: "0.72rem",
        }}>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="assertion name..."
            style={{
              padding: "0.3rem 0.5rem", border: "1px solid var(--isc-sage)",
              background: "var(--isc-canvas)", fontFamily: "var(--font-display)",
              fontSize: "0.72rem", outline: "none", width: "180px",
            }}
          />

          <label style={{ display: "flex", alignItems: "center", gap: "4px", cursor: "pointer" }}>
            <input type="checkbox" checked={autoMode}
              onChange={(e) => setAutoMode(e.target.checked)}
              style={{ accentColor: "var(--isc-sage)" }} />
            <span style={{ color: autoMode ? "#B8C97A" : "#999" }}>auto</span>
          </label>

          {autoMode && (
            <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
              <input
                type="number"
                value={autoInterval}
                onChange={(e) => setAutoInterval(parseInt(e.target.value) || 60)}
                min={10} step={10}
                style={{
                  width: "60px", padding: "0.25rem 0.4rem",
                  border: "1px solid var(--isc-sage)", background: "var(--isc-canvas)",
                  fontFamily: "var(--font-display)", fontSize: "0.68rem", outline: "none",
                }}
              />
              <span style={{ color: "#999" }}>sec</span>
            </div>
          )}

          <div style={{ marginLeft: "auto", display: "flex", gap: "0.5rem" }}>
            {selected && (
              <button onClick={() => runAssertion(selected.id)} disabled={running}
                style={editorBtn("var(--isc-canvas)", "var(--isc-dark-sage)", "1px solid var(--isc-sage)")}>
                {running ? "running..." : "run_now()"}
              </button>
            )}
            <button onClick={create} disabled={creating || !name}
              style={editorBtn("var(--isc-dark-sage)", "var(--isc-sage)", "none")}>
              {creating ? "saving..." : "save_sigil()"}
            </button>
          </div>
        </div>

        {/* YAML editor */}
        <div style={{ flex: 1, display: "flex", overflow: "hidden" }}>
          <textarea
            value={yaml}
            onChange={(e) => setYaml(e.target.value)}
            spellCheck={false}
            style={{
              flex: 1, padding: "1rem", resize: "none",
              fontFamily: "var(--font-display)", fontSize: "0.72rem",
              lineHeight: 1.7, border: "none", outline: "none",
              background: "var(--isc-canvas)", color: "var(--isc-near-black)",
            }}
          />

          {/* Results panel */}
          {results.length > 0 && (
            <div style={{
              width: "260px", borderLeft: "1px solid var(--isc-sage)",
              overflow: "auto", padding: "0.75rem",
              background: "var(--isc-surface)",
            }}>
              <div style={{ fontSize: "0.65rem", color: "#999", letterSpacing: "0.06em", marginBottom: "0.75rem" }}>
                RESULTS
              </div>
              {results.map((res, i) => (
                <div key={i} style={{
                  padding: "0.5rem", marginBottom: "0.5rem",
                  border: `1px solid ${res.status === "pass" ? "rgba(184,201,122,0.3)" : "rgba(255,77,28,0.3)"}`,
                  background: res.status === "pass" ? "rgba(184,201,122,0.06)" : "rgba(255,77,28,0.06)",
                  fontSize: "0.68rem",
                }}>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span style={{ color: statusColor(res.status) }}>● {res.status}</span>
                    <span style={{ color: "#999", fontSize: "0.6rem" }}>
                      {res.signal_id?.slice(-6)}
                    </span>
                  </div>
                  {res.message && (
                    <div style={{ color: "#666", marginTop: "4px", wordBreak: "break-word" }}>
                      {res.message}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

const editorBtn = (bg: string, color: string, border: string): React.CSSProperties => ({
  padding: "0.35rem 0.7rem", background: bg, color,
  fontFamily: "var(--font-display)", fontSize: "0.68rem",
  border, cursor: "pointer", letterSpacing: "0.03em",
});
