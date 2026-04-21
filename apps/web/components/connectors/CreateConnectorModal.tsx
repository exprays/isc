"use client";

import { useState, useEffect } from "react";

type SchemaField = {
  name: string;
  type: string;
  label: string;
  required: boolean;
  placeholder?: string;
  description?: string;
  options?: string[];
  secret?: boolean;
};

type Props = {
  projectId: string;
  orgId: string;
  onCreated: () => void;
  onClose: () => void;
};

const CONNECTOR_TYPES = [
  { type: "github", label: "GitHub", kind: "SOURCE" },
  { type: "stripe", label: "Stripe", kind: "SOURCE" },
  { type: "http",   label: "Generic HTTP", kind: "SOURCE" },
  { type: "slack",  label: "Slack", kind: "DESTINATION" },
];

export function CreateConnectorModal({ projectId, orgId, onCreated, onClose }: Props) {
  const [step, setStep]         = useState<"pick" | "configure">("pick");
  const [selected, setSelected] = useState<typeof CONNECTOR_TYPES[0] | null>(null);
  const [schema, setSchema]     = useState<SchemaField[]>([]);
  const [form, setForm]         = useState<Record<string, string>>({});
  const [name, setName]         = useState("");
  const [loading, setLoading]   = useState(false);
  const [result, setResult]     = useState<{ webhookUrl?: string; webhookSecret?: string } | null>(null);
  const [error, setError]       = useState<string | null>(null);

  useEffect(() => {
    if (!selected) return;
    fetch(`/api/v1/connectors/schema/${selected.type}`)
      .then((r) => r.json())
      .then((data) => {
        // Schema comes from plugin; for now use hardcoded map
        // In production, connector-worker exposes a schema endpoint
        const schemas: Record<string, SchemaField[]> = {
          github: [
            { name: "events", type: "select", label: "Events", required: true,
              options: ["push", "pull_request", "issues", "release", "*"] },
          ],
          stripe: [
            { name: "events", type: "select", label: "Event filter", required: false,
              options: ["payment_intent.*", "charge.*", "customer.*", "*"] },
          ],
          http: [
            { name: "mode", type: "select", label: "Mode", required: true, options: ["push", "pull"] },
            { name: "poll_url", type: "string", label: "Poll URL", required: false, placeholder: "https://..." },
            { name: "signal_type", type: "string", label: "Signal Type", required: true, placeholder: "http.event" },
          ],
          slack: [
            { name: "bot_token", type: "string", label: "Bot Token", required: true, secret: true, placeholder: "xoxb-..." },
            { name: "channel_id", type: "string", label: "Channel ID", required: true, placeholder: "C0123456789" },
          ],
        };
        setSchema(schemas[selected.type] ?? []);
      });
  }, [selected]);

  async function handleCreate() {
    if (!selected || !name) return;
    setLoading(true);
    setError(null);

    const res = await fetch(`/api/v1/orgs/${orgId}/projects/${projectId}/connectors`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        kind:          selected.kind,
        type:          selected.type,
        config:        form,
        plugin_binary: `connector-${selected.type}`,
      }),
    });

    const data = await res.json();
    setLoading(false);

    if (!res.ok || !data.ok) {
      setError(data.error ?? "creation failed");
      return;
    }

    setResult({ webhookUrl: data.data.webhook_url, webhookSecret: data.data.webhook_secret });
  }

  const modalStyle: React.CSSProperties = {
    position: "fixed", inset: 0, background: "rgba(26,31,14,0.6)",
    display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100,
  };

  const boxStyle: React.CSSProperties = {
    background: "var(--isc-surface)",
    border: "1px solid var(--isc-sage)",
    width: "480px",
    maxHeight: "80vh",
    overflow: "auto",
    padding: "1.5rem",
    fontFamily: "var(--font-display)",
  };

  return (
    <div style={modalStyle} onClick={onClose}>
      <div style={boxStyle} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "1.25rem" }}>
          <span style={{ fontSize: "0.85rem", color: "var(--isc-dark-sage)", letterSpacing: "0.04em" }}>
            new_connector()
          </span>
          <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: "#999" }}>✕</button>
        </div>

        {/* Result screen — webhook credentials */}
        {result && (
          <div>
            <p style={{ color: "#2D4A10", fontSize: "0.8rem", marginBottom: "1rem" }}>
              ✓ connector created
            </p>
            {result.webhookUrl && (
              <>
                <Label>Webhook URL</Label>
                <CodeBlock>{result.webhookUrl}</CodeBlock>
                <Label>Webhook Secret</Label>
                <CodeBlock>{result.webhookSecret ?? ""}</CodeBlock>
                <p style={{ fontSize: "0.7rem", color: "#999", marginTop: "0.75rem" }}>
                  Paste these into your source system. The secret is shown once only.
                </p>
              </>
            )}
            <button onClick={() => { onCreated(); onClose(); }} style={btnStyle}>
              done
            </button>
          </div>
        )}

        {/* Step 1 — pick connector type */}
        {!result && step === "pick" && (
          <div>
            <p style={{ fontSize: "0.75rem", color: "#999", marginBottom: "1rem" }}>
              Select connector type
            </p>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.5rem" }}>
              {CONNECTOR_TYPES.map((ct) => (
                <button
                  key={ct.type}
                  onClick={() => { setSelected(ct); setStep("configure"); }}
                  style={{
                    padding: "0.75rem",
                    border: "1px solid var(--isc-sage)",
                    background: "var(--isc-canvas)",
                    cursor: "pointer",
                    textAlign: "left",
                    fontFamily: "var(--font-display)",
                    fontSize: "0.75rem",
                  }}
                >
                  <div style={{ color: "var(--isc-dark-sage)" }}>{ct.label}</div>
                  <div style={{ color: "#999", fontSize: "0.65rem" }}>{ct.kind}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Step 2 — configure */}
        {!result && step === "configure" && selected && (
          <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
            <button
              onClick={() => setStep("pick")}
              style={{ background: "none", border: "none", cursor: "pointer", color: "#999", fontSize: "0.7rem", textAlign: "left", padding: 0 }}
            >
              ← back
            </button>

            <div>
              <Label>Connector Name</Label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={`my-${selected.type}-connector`}
                style={inputStyle}
              />
            </div>

            {schema.map((field) => (
              <div key={field.name}>
                <Label>{field.label}{field.required ? " *" : ""}</Label>
                {field.description && (
                  <p style={{ fontSize: "0.65rem", color: "#999", marginBottom: "4px" }}>{field.description}</p>
                )}
                {field.type === "select" ? (
                  <select
                    value={form[field.name] ?? ""}
                    onChange={(e) => setForm((f) => ({ ...f, [field.name]: e.target.value }))}
                    style={inputStyle}
                  >
                    <option value="">select...</option>
                    {field.options?.map((o) => <option key={o} value={o}>{o}</option>)}
                  </select>
                ) : (
                  <input
                    type={field.secret ? "password" : "text"}
                    value={form[field.name] ?? ""}
                    onChange={(e) => setForm((f) => ({ ...f, [field.name]: e.target.value }))}
                    placeholder={field.placeholder}
                    style={inputStyle}
                  />
                )}
              </div>
            ))}

            {error && <p style={{ color: "var(--isc-alert)", fontSize: "0.75rem" }}>{error}</p>}

            <button onClick={handleCreate} disabled={loading} style={btnStyle}>
              {loading ? "creating..." : "create_connector()"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function Label({ children }: { children: React.ReactNode }) {
  return <div style={{ fontSize: "0.7rem", color: "#777", marginBottom: "4px", letterSpacing: "0.03em" }}>{children}</div>;
}

function CodeBlock({ children }: { children: string }) {
  return (
    <pre style={{
      background: "var(--isc-canvas)", border: "1px solid rgba(184,201,122,0.4)",
      padding: "0.5rem", fontSize: "0.7rem", marginBottom: "0.75rem",
      wordBreak: "break-all", whiteSpace: "pre-wrap",
    }}>{children}</pre>
  );
}

const inputStyle: React.CSSProperties = {
  width: "100%", padding: "0.5rem 0.6rem",
  border: "1px solid var(--isc-sage)", background: "var(--isc-canvas)",
  fontFamily: "var(--font-display)", fontSize: "0.75rem", outline: "none",
};

const btnStyle: React.CSSProperties = {
  padding: "0.65rem", background: "var(--isc-dark-sage)", color: "var(--isc-sage)",
  fontFamily: "var(--font-display)", fontSize: "0.75rem", border: "none",
  cursor: "pointer", letterSpacing: "0.04em", width: "100%",
};
