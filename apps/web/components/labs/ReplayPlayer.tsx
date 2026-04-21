"use client";

import { useState, useRef, useCallback } from "react";

type Signal = {
  id: string;
  source: string;
  type: string;
  payload: Record<string, unknown>;
  trace_id: string;
  emitted_at: string;
  ingested_at: string;
};

type Props = { sessionId: string; projectId: string; orgId: string };

const SPEEDS = [1, 3, 5, 10] as const;
type Speed = typeof SPEEDS[number];

export function ReplayPlayer({ sessionId, projectId, orgId }: Props) {
  const [playing, setPlaying]     = useState(false);
  const [speed, setSpeed]         = useState<Speed>(1);
  const [signals, setSignals]     = useState<Signal[]>([]);
  const [status, setStatus]       = useState<"idle" | "playing" | "done">("idle");
  const [traceFilter, setTraceFilter] = useState("");
  const [since, setSince]         = useState("24h");
  const esRef                     = useRef<EventSource | null>(null);

  const sinceOptions = [
    { label: "Last 1h",  value: "1h" },
    { label: "Last 6h",  value: "6h" },
    { label: "Last 24h", value: "24h" },
    { label: "Last 7d",  value: "7d" },
  ];

  const sinceToISO = (s: string) => {
    const h = { "1h": 1, "6h": 6, "24h": 24, "7d": 168 }[s] ?? 24;
    return new Date(Date.now() - h * 3600_000).toISOString();
  };

  const start = useCallback(() => {
    esRef.current?.close();
    setSignals([]);
    setPlaying(true);
    setStatus("playing");

    const body = JSON.stringify({
      since:    sinceToISO(since),
      speed,
      trace_id: traceFilter || undefined,
    });

    fetch(`/api/orgs/${orgId}/projects/${projectId}/lab-sessions/${sessionId}/replay`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
    }).then(async (res) => {
      const reader = res.body?.getReader();
      if (!reader) return;

      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n\n");
        buffer = lines.pop() ?? "";

        for (const chunk of lines) {
          const line = chunk.replace(/^data: /, "").trim();
          if (!line) continue;
          try {
            const msg = JSON.parse(line);
            if (msg.type === "replay_end") {
              setPlaying(false);
              setStatus("done");
              return;
            }
            setSignals((prev) => [msg, ...prev].slice(0, 500));
          } catch {}
        }
      }

      setPlaying(false);
      setStatus("done");
    });
  }, [sessionId, projectId, orgId, speed, since, traceFilter]);

  const stop = () => {
    esRef.current?.close();
    setPlaying(false);
    setStatus("idle");
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", fontFamily: "var(--font-display)" }}>
      {/* Controls */}
      <div style={{
        padding: "0.75rem 1rem",
        borderBottom: "1px solid var(--isc-sage)",
        background: "var(--isc-surface)",
        display: "flex", alignItems: "center", gap: "0.75rem",
        fontSize: "0.72rem", flexWrap: "wrap",
      }}>
        <span style={{ color: "var(--isc-dark-sage)", letterSpacing: "0.04em" }}>replay_player</span>

        <select value={since} onChange={(e) => setSince(e.target.value)} style={ctrlSelect}>
          {sinceOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>

        <div style={{ display: "flex", border: "1px solid var(--isc-sage)" }}>
          {SPEEDS.map((s) => (
            <button key={s} onClick={() => setSpeed(s)}
              style={{
                padding: "0.3rem 0.5rem",
                background: speed === s ? "var(--isc-dark-sage)" : "var(--isc-canvas)",
                color: speed === s ? "var(--isc-sage)" : "var(--isc-near-black)",
                border: "none", cursor: "pointer",
                fontFamily: "var(--font-display)", fontSize: "0.68rem",
              }}>
              {s}x
            </button>
          ))}
        </div>

        <input
          value={traceFilter}
          onChange={(e) => setTraceFilter(e.target.value)}
          placeholder="trace_id filter..."
          style={{ ...ctrlSelect, width: "180px" }}
        />

        {!playing ? (
          <button onClick={start} style={playBtn("#B8C97A", "#1A1F0E")}>▶ play()</button>
        ) : (
          <button onClick={stop} style={playBtn("#FF4D1C", "#fff")}>■ stop()</button>
        )}

        <span style={{ color: "#999", marginLeft: "auto" }}>
          {status === "playing" && "● streaming..."}
          {status === "done"    && "✓ replay complete"}
          {status === "idle"    && "ready"}
        </span>

        <span style={{ color: "#aaa" }}>{signals.length} signals</span>
      </div>

      {/* Signal feed */}
      <div style={{ flex: 1, overflow: "auto", background: "var(--isc-canvas)" }}>
        {signals.map((sig, i) => (
          <div key={sig.id + i} style={{
            padding: "0.6rem 1rem",
            borderBottom: "1px solid rgba(184,201,122,0.15)",
            display: "flex", alignItems: "center", gap: "0.75rem",
            animation: "fadeIn 0.2s ease",
          }}>
            <span style={{ fontSize: "0.65rem", color: "#999", minWidth: "75px" }}>
              {new Date(sig.ingested_at).toISOString().split("T")[1]?.slice(0, 8)}
            </span>
            <span style={{
              fontSize: "0.65rem", padding: "2px 5px",
              background: "rgba(184,201,122,0.2)", color: "var(--isc-dark-sage)",
            }}>{sig.source}</span>
            <span style={{
              fontSize: "0.65rem", padding: "2px 5px",
              border: "1px solid var(--isc-sage)",
            }}>{sig.type}</span>
            <span style={{ fontSize: "0.65rem", color: "#999", flex: 1,
              overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {JSON.stringify(sig.payload)}
            </span>
          </div>
        ))}
      </div>

      <style>{`
        @keyframes fadeIn { from { opacity: 0; transform: translateY(-4px); } to { opacity: 1; } }
      `}</style>
    </div>
  );
}

const ctrlSelect: React.CSSProperties = {
  padding: "0.3rem 0.5rem",
  border: "1px solid var(--isc-sage)", background: "var(--isc-canvas)",
  fontFamily: "var(--font-display)", fontSize: "0.68rem", outline: "none",
};

const playBtn = (bg: string, color: string): React.CSSProperties => ({
  padding: "0.35rem 0.75rem", background: bg, color,
  fontFamily: "var(--font-display)", fontSize: "0.7rem",
  border: "none", cursor: "pointer", letterSpacing: "0.03em",
});
