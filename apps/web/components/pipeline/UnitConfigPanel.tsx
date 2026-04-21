"use client";

import { useState, useEffect } from "react";

const UNIT_SCHEMAS: Record<string, Array<{
  name: string; label: string; type: string;
  placeholder?: string; description?: string; options?: string[];
}>> = {
  filter: [
    { name: "expression", label: "CEL Expression", type: "code",
      placeholder: `signal.source == "github.webhook"`,
      description: "Boolean CEL expression. signal is the current signal object." },
    { name: "timeout_ms", label: "Timeout (ms)", type: "number", placeholder: "5000" },
  ],
  transform: [
    { name: "expression", label: "JSONata Expression", type: "code",
      placeholder: `{ "id": id, "data": payload }`,
      description: "JSONata transformation applied to the signal." },
    { name: "timeout_ms", label: "Timeout (ms)", type: "number", placeholder: "5000" },
  ],
  branch: [
    { name: "condition", label: "Condition (CEL)", type: "code",
      placeholder: `signal.type == "push"`,
      description: "true → true handle, false → false handle." },
  ],
  enrich: [
    { name: "url", label: "Lookup URL", type: "string", placeholder: "https://api.example.com/lookup" },
    { name: "method", label: "Method", type: "select", options: ["GET", "POST"] },
    { name: "merge_key", label: "Merge Key", type: "string", placeholder: "enrichment" },
    { name: "timeout_ms", label: "Timeout (ms)", type: "number", placeholder: "3000" },
  ],
  aggregate: [
    { name: "window_type", label: "Window Type", type: "select", options: ["tumbling", "sliding"] },
    { name: "window_seconds", label: "Window (s)", type: "number", placeholder: "60" },
    { name: "group_by", label: "Group By Field", type: "string", placeholder: "source" },
    { name: "accumulate", label: "Accumulate", type: "select", options: ["count", "sum", "collect"] },
    { name: "sum_field", label: "Sum Field", type: "string", placeholder: "payload.amount" },
  ],
  dedupe: [
    { name: "key", label: "Dedupe Key Field", type: "string", placeholder: "id" },
    { name: "window_seconds", label: "Window (s)", type: "number", placeholder: "300" },
  ],
  delay: [
    { name: "delay_ms", label: "Delay (ms)", type: "number", placeholder: "1000" },
  ],
  rate_limit: [
    { name: "max_per_window", label: "Max per Window", type: "number", placeholder: "100" },
    { name: "window_seconds", label: "Window (s)", type: "number", placeholder: "60" },
    { name: "key", label: "Group By Field", type: "string", placeholder: "source" },
  ],
  log: [
    { name: "level", label: "Log Level", type: "select", options: ["info", "warn", "error"] },
    { name: "message", label: "Message Prefix", type: "string", placeholder: "pipeline log" },
  ],
};

type Props = {
  node: { id: string; type: string; data: Record<string, unknown> } | null;
  onChange: (nodeId: string, data: Record<string, unknown>) => void;
  onClose: () => void;
};

export function UnitConfigPanel({ node, onChange, onClose }: Props) {
  const [config, setConfig] = useState<Record<string, string>>({});
  const [label, setLabel]   = useState("");

  useEffect(() => {
    if (!node) return;
    setConfig((node.data.config as Record<string, string>) ?? {});
    setLabel((node.data.label as string) ?? "");
  }, [node?.id]);

  if (!node) return null;

  const schema = UNIT_SCHEMAS[node.type] ?? [];

  function save() {
    onChange(node!.id, { ...node!.data, config, label });
  }

  return (
    <div style={{
      width: "260px",
      borderLeft: "1px solid var(--isc-sage)",
      background: "var(--isc-surface)",
      display: "flex",
      flexDirection: "column",
      fontFamily: "var(--font-display)",
      fontSize: "0.72rem",
    }}>
      <div style={{
        padding: "0.75rem",
        borderBottom: "1px solid var(--isc-sage)",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
      }}>
        <span style={{ color: "var(--isc-dark-sage)", letterSpacing: "0.04em" }}>
          {node.type}_config
        </span>
        <button onClick={onClose}
          style={{ background: "none", border: "none", cursor: "pointer", color: "#999" }}>✕</button>
      </div>

      <div style={{ flex: 1, overflow: "auto", padding: "0.75rem", display: "flex", flexDirection: "column", gap: "0.75rem" }}>
        <div>
          <FieldLabel>Label</FieldLabel>
          <input
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="node label"
            style={inputStyle}
          />
        </div>

        {schema.map((field) => (
          <div key={field.name}>
            <FieldLabel>{field.label}</FieldLabel>
            {field.description && (
              <p style={{ fontSize: "0.6rem", color: "#999", marginBottom: "3px" }}>{field.description}</p>
            )}
            {field.type === "select" ? (
              <select
                value={config[field.name] ?? ""}
                onChange={(e) => setConfig((c) => ({ ...c, [field.name]: e.target.value }))}
                style={inputStyle}
              >
                <option value="">select...</option>
                {field.options?.map((o) => <option key={o} value={o}>{o}</option>)}
              </select>
            ) : field.type === "code" ? (
              <textarea
                value={config[field.name] ?? ""}
                onChange={(e) => setConfig((c) => ({ ...c, [field.name]: e.target.value }))}
                placeholder={field.placeholder}
                rows={4}
                style={{
                  ...inputStyle,
                  resize: "vertical",
                  fontFamily: "var(--font-display)",
                  fontSize: "0.68rem",
                  lineHeight: 1.5,
                }}
              />
            ) : (
              <input
                type={field.type === "number" ? "number" : "text"}
                value={config[field.name] ?? ""}
                onChange={(e) => setConfig((c) => ({ ...c, [field.name]: e.target.value }))}
                placeholder={field.placeholder}
                style={inputStyle}
              />
            )}
          </div>
        ))}
      </div>

      <div style={{ padding: "0.75rem", borderTop: "1px solid var(--isc-sage)" }}>
        <button onClick={save} style={btnStyle}>apply_config()</button>
      </div>
    </div>
  );
}

function FieldLabel({ children }: { children: React.ReactNode }) {
  return <div style={{ fontSize: "0.65rem", color: "#777", marginBottom: "3px", letterSpacing: "0.03em" }}>{children}</div>;
}

const inputStyle: React.CSSProperties = {
  width: "100%", padding: "0.4rem 0.5rem",
  border: "1px solid var(--isc-sage)", background: "var(--isc-canvas)",
  fontFamily: "var(--font-display)", fontSize: "0.72rem", outline: "none",
};

const btnStyle: React.CSSProperties = {
  width: "100%", padding: "0.5rem",
  background: "var(--isc-dark-sage)", color: "var(--isc-sage)",
  fontFamily: "var(--font-display)", fontSize: "0.72rem",
  border: "none", cursor: "pointer", letterSpacing: "0.04em",
};
