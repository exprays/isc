"use client";

import { useState, useRef, useEffect } from "react";

type LogEntry = {
  level: string;
  msg: string;
  ts: string;
  step?: string;
};

type Props = { orgId: string };

export function ProvisioningViewer({ orgId }: Props) {
  const [logs, setLogs]         = useState<LogEntry[]>([]);
  const [running, setRunning]   = useState(false);
  const [done, setDone]         = useState(false);
  const [status, setStatus]     = useState<"idle" | "running" | "success" | "failed">("idle");
  const bottomRef               = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [logs]);

  async function provision() {
    setLogs([]);
    setRunning(true);
    setStatus("running");
    setDone(false);

    const token = document.cookie.match(/sb-access-token=([^;]+)/)?.[1] ?? "";

    const res = await fetch(`/api/orgs/${orgId}/s1/provision`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!res.body) return;

    const reader  = res.body.getReader();
    const decoder = new TextDecoder();
    let   buffer  = "";

    while (true) {
      const { done: streamDone, value } = await reader.read();
      if (streamDone) break;
      buffer += decoder.decode(value, { stream: true });
      const chunks = buffer.split("\n\n");
      buffer = chunks.pop() ?? "";

      for (const chunk of chunks) {
        const line = chunk.replace(/^data: /, "").trim();
        if (!line) continue;
        try {
          const entry: LogEntry = JSON.parse(line);
          setLogs((l) => [...l, entry]);
          if (entry.level === "success" && entry.msg.includes("provisioned successfully")) {
            setStatus("success");
          }
          if (entry.level === "fatal" || entry.level === "error" && entry.msg.includes("failed")) {
            setStatus("failed");
          }
        } catch {}
      }
    }

    setRunning(false);
    setDone(true);
  }

  const levelColor = (level: string) => {
    const map: Record<string, string> = {
      info:    "#B8C97A",
      success: "#7AC9A8",
      warn:    "#f5a623",
      error:   "#FF4D1C",
      fatal:   "#FF4D1C",
    };
    return map[level] ?? "#999";
  };

  return (
    <div style={{ fontFamily: "var(--font-display)" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
        <h2 style={{ fontSize: "0.85rem", color: "var(--isc-dark-sage)", letterSpacing: "0.05em" }}>
          provision_cluster()
        </h2>
        <button
          onClick={provision}
          disabled={running}
          style={{
            padding: "0.5rem 1rem",
            background: running ? "#ccc" : "var(--isc-dark-sage)",
            color: "var(--isc-sage)",
            fontFamily: "var(--font-display)", fontSize: "0.72rem",
            border: "none", cursor: running ? "not-allowed" : "pointer",
          }}
        >
          {running ? "provisioning..." : done ? "re-provision()" : "provision()"}
        </button>
      </div>

      {status !== "idle" && (
        <div style={{
          marginBottom: "0.75rem",
          padding: "0.5rem 0.75rem",
          fontSize: "0.72rem",
          border: `1px solid ${status === "success" ? "#B8C97A" : status === "failed" ? "#FF4D1C" : "#f5a623"}`,
          color:  status === "success" ? "#B8C97A" : status === "failed" ? "#FF4D1C" : "#f5a623",
          background: status === "success" ? "rgba(184,201,122,0.06)"
                    : status === "failed"   ? "rgba(255,77,28,0.06)"
                    : "rgba(245,166,35,0.06)",
        }}>
          {status === "running"  && "● Provisioning in progress..."}
          {status === "success"  && "✓ Cluster provisioned successfully"}
          {status === "failed"   && "✗ Provisioning failed"}
        </div>
      )}

      {/* JSON log viewer */}
      {logs.length > 0 && (
        <div style={{
          background: "#0e1208",
          border: "1px solid rgba(184,201,122,0.2)",
          padding: "1rem",
          maxHeight: "500px",
          overflow: "auto",
          fontSize: "0.68rem",
          lineHeight: 1.6,
        }}>
          {logs.map((entry, i) => {
            const color = levelColor(entry.level);
            const ts    = entry.ts?.split("T")[1]?.slice(0, 8) ?? "";
            return (
              <div key={i} style={{
                display: "flex", gap: "0.75rem", marginBottom: "2px",
                fontFamily: "var(--font-display)",
              }}>
                <span style={{ color: "#444", minWidth: "60px" }}>{ts}</span>
                <span style={{ color, minWidth: "60px" }}>{entry.level}</span>
                {entry.step && (
                  <span style={{ color: "#555", minWidth: "120px" }}>
                    [{entry.step.replace("terraform ", "")}]
                  </span>
                )}
                <span style={{ color: "#e0e0e0", flex: 1, wordBreak: "break-all" }}>
                  {entry.msg}
                </span>
              </div>
            );
          })}
          <div ref={bottomRef} />
        </div>
      )}
    </div>
  );
}
