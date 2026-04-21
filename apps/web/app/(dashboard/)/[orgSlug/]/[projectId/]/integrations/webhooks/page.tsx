"use client";

import { useState, useEffect, use } from "react";

type Connector = {
  id: string;
  name: string;
  type: string;
  kind: string;
  health_status: string;
  circuit_state: string;
};

type WebhookInfo = {
  connectorId: string;
  webhookUrl: string;
  secret: string;
};

type Props = {
  params: Promise<{ orgSlug: string; projectId: string }>;
};

export default function WebhooksPage({ params }: Props) {
  const { orgSlug, projectId } = use(params);
  const [connectors, setConnectors] = useState<Connector[]>([]);
  const [selected, setSelected]     = useState<Connector | null>(null);
  const [info, setInfo]             = useState<WebhookInfo | null>(null);
  const [creating, setCreating]     = useState(false);
  const [newName, setNewName]       = useState("");
  const [newType, setNewType]       = useState("github");
  const [loading, setLoading]       = useState(true);
  const [copied, setCopied]         = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/orgs/${orgSlug}/projects/${projectId}/connectors`)
      .then((r) => r.json())
      .then((d) => {
        setConnectors((d.data ?? []).filter((c: Connector) => c.kind === "SOURCE"));
        setLoading(false);
      });
  }, [orgSlug, projectId]);

  async function createWebhook() {
    setCreating(true);
    const res = await fetch(`/api/orgs/${orgSlug}/projects/${projectId}/connectors`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newName || `${newType}-webhook`,
        kind: "SOURCE",
        type: newType,
        config: {},
        plugin_binary: `connector-${newType}`,
      }),
    });
    const data = await res.json();
    setCreating(false);
    if (data.ok) {
      setInfo({
        connectorId: data.data.id,
        webhookUrl:  data.data.webhook_url,
        secret:      data.data.webhook_secret,
      });
      const res2 = await fetch(`/api/orgs/${orgSlug}/projects/${projectId}/connectors`);
      const d2 = await res2.json();
      setConnectors((d2.data ?? []).filter((c: Connector) => c.kind === "SOURCE"));
    }
  }

  function copy(text: string, key: string) {
    navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(null), 2000);
  }

  const WEBHOOK_SOURCES = ["github", "stripe", "http"];

  return (
    <div style={{ padding: "2rem", maxWidth: "860px", fontFamily: "var(--font-display)" }}>
      <div style={{ marginBottom: "2rem" }}>
        <h1 style={{ fontSize: "1rem", color: "var(--isc-dark-sage)", letterSpacing: "0.04em", marginBottom: "0.5rem" }}>
          webhook_endpoints
        </h1>
        <p style={{ fontSize: "0.75rem", color: "#999" }}>
          ISC generates a unique URL and HMAC secret for each source connector.
          Paste the URL and secret into your source system.
        </p>
      </div>

      {/* Create new webhook */}
      <div style={{
        border: "1px solid var(--isc-sage)",
        padding: "1.25rem",
        marginBottom: "2rem",
        background: "var(--isc-surface)",
      }}>
        <div style={{ fontSize: "0.75rem", color: "var(--isc-dark-sage)", marginBottom: "1rem", letterSpacing: "0.04em" }}>
          new_webhook()
        </div>
        <div style={{ display: "flex", gap: "0.75rem", alignItems: "flex-end" }}>
          <div style={{ flex: 1 }}>
            <FieldLabel>Name</FieldLabel>
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="my-github-webhook"
              style={inputStyle}
            />
          </div>
          <div style={{ width: "160px" }}>
            <FieldLabel>Source Type</FieldLabel>
            <select
              value={newType}
              onChange={(e) => setNewType(e.target.value)}
              style={inputStyle}
            >
              {WEBHOOK_SOURCES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <button
            onClick={createWebhook}
            disabled={creating}
            style={{
              padding: "0.5rem 1rem",
              background: "var(--isc-dark-sage)",
              color: "var(--isc-sage)",
              fontFamily: "var(--font-display)",
              fontSize: "0.72rem",
              border: "none",
              cursor: creating ? "not-allowed" : "pointer",
              letterSpacing: "0.04em",
              height: "34px",
            }}
          >
            {creating ? "creating..." : "generate()"}
          </button>
        </div>
      </div>

      {/* Webhook credentials display */}
      {info && (
        <div style={{
          border: "1px solid #B8C97A",
          padding: "1.25rem",
          marginBottom: "2rem",
          background: "rgba(184,201,122,0.06)",
        }}>
          <div style={{ fontSize: "0.75rem", color: "var(--isc-dark-sage)", marginBottom: "1rem", letterSpacing: "0.04em" }}>
            ✓ webhook created — copy these now
          </div>

          <CredentialRow
            label="Webhook URL"
            value={info.webhookUrl}
            onCopy={() => copy(info.webhookUrl, "url")}
            copied={copied === "url"}
          />
          <CredentialRow
            label="HMAC Secret"
            value={info.secret}
            masked
            onCopy={() => copy(info.secret, "secret")}
            copied={copied === "secret"}
          />

          <div style={{
            marginTop: "1rem",
            padding: "0.75rem",
            background: "rgba(255,77,28,0.08)",
            border: "1px solid rgba(255,77,28,0.2)",
            fontSize: "0.68rem",
            color: "#FF4D1C",
          }}>
            ⚠ The secret is shown once only. Store it securely before leaving this page.
          </div>

          <SetupInstructions type={newType} url={info.webhookUrl} />
        </div>
      )}

      {/* Existing source connectors */}
      <div>
        <div style={{ fontSize: "0.72rem", color: "#999", letterSpacing: "0.06em", marginBottom: "1rem" }}>
          ACTIVE WEBHOOKS
        </div>

        {loading && <p style={{ fontSize: "0.75rem", color: "#999" }}>loading...</p>}
        {!loading && connectors.length === 0 && (
          <p style={{ fontSize: "0.75rem", color: "#999" }}>no webhook connectors yet</p>
        )}

        {connectors.map((c) => (
          <div
            key={c.id}
            onClick={() => setSelected(selected?.id === c.id ? null : c)}
            style={{
              padding: "0.85rem 1rem",
              borderBottom: "1px solid rgba(184,201,122,0.2)",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "1rem",
              background: selected?.id === c.id ? "rgba(184,201,122,0.08)" : "transparent",
            }}
          >
            <StatusDot status={c.health_status} />
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: "0.75rem", color: "var(--isc-dark-sage)" }}>{c.name}</div>
              <div style={{ fontSize: "0.65rem", color: "#999" }}>{c.type}</div>
            </div>
            <CircuitBadge state={c.circuit_state} />
            <span style={{ fontSize: "0.65rem", color: "#ccc" }}>{c.id.slice(-8)}</span>
          </div>
        ))}
      </div>

      {/* Selected connector detail */}
      {selected && (
        <div style={{
          marginTop: "1rem",
          border: "1px solid var(--isc-sage)",
          padding: "1.25rem",
          background: "var(--isc-surface)",
          fontSize: "0.72rem",
        }}>
          <div style={{ color: "var(--isc-dark-sage)", marginBottom: "0.75rem" }}>{selected.name}</div>
          <InfoRow label="connector id" value={selected.id} />
          <InfoRow label="type"         value={selected.type} />
          <InfoRow label="health"       value={selected.health_status} />
          <InfoRow label="circuit"      value={selected.circuit_state} />
          <div style={{ marginTop: "0.75rem" }}>
            <FieldLabel>Webhook URL</FieldLabel>
            <div style={{
              padding: "0.5rem",
              background: "var(--isc-canvas)",
              border: "1px solid rgba(184,201,122,0.3)",
              fontSize: "0.68rem",
              wordBreak: "break-all",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "0.5rem",
            }}>
              <span>{`https://connectors.isc.dev/webhooks/${selected.id}`}</span>
              <button
                onClick={() => copy(`https://connectors.isc.dev/webhooks/${selected.id}`, selected.id)}
                style={{ background: "none", border: "none", cursor: "pointer", color: "#B8C97A", fontSize: "0.65rem" }}
              >
                {copied === selected.id ? "✓ copied" : "copy"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function SetupInstructions({ type, url }: { type: string; url: string }) {
  const instructions: Record<string, { steps: string[]; header?: string }> = {
    github: {
      header: "GitHub Setup",
      steps: [
        "Go to your repository → Settings → Webhooks → Add webhook",
        `Set Payload URL to: ${url}`,
        "Set Content type to: application/json",
        "Paste the HMAC Secret into the Secret field",
        "Choose events to send (or select 'Send me everything')",
        "Click Add webhook",
      ],
    },
    stripe: {
      header: "Stripe Setup",
      steps: [
        "Go to Stripe Dashboard → Developers → Webhooks → Add endpoint",
        `Set Endpoint URL to: ${url}`,
        "Select events to listen to",
        "After creating, go to the endpoint → Signing secret → Reveal",
        "This should match your ISC webhook secret",
      ],
    },
    http: {
      header: "Generic HTTP Setup",
      steps: [
        `Configure your source system to POST to: ${url}`,
        "Set Content-Type: application/json",
        "Include X-ISC-Signature header with HMAC-SHA256 of body using the secret",
        "ISC will verify the signature and ingest the payload as a signal",
      ],
    },
  };

  const inst = instructions[type];
  if (!inst) return null;

  return (
    <div style={{ marginTop: "1rem" }}>
      <div style={{ fontSize: "0.68rem", color: "#777", marginBottom: "0.5rem", letterSpacing: "0.04em" }}>
        {inst.header}
      </div>
      <ol style={{ margin: 0, paddingLeft: "1.2rem" }}>
        {inst.steps.map((step, i) => (
          <li key={i} style={{ fontSize: "0.68rem", color: "#555", marginBottom: "4px", lineHeight: 1.5 }}>
            {step}
          </li>
        ))}
      </ol>
    </div>
  );
}

function CredentialRow({ label, value, masked, onCopy, copied }: {
  label: string; value: string; masked?: boolean;
  onCopy: () => void; copied: boolean;
}) {
  const [revealed, setRevealed] = useState(!masked);

  return (
    <div style={{ marginBottom: "0.75rem" }}>
      <FieldLabel>{label}</FieldLabel>
      <div style={{
        display: "flex", alignItems: "center", gap: "0.5rem",
        padding: "0.5rem 0.6rem",
        background: "var(--isc-canvas)",
        border: "1px solid rgba(184,201,122,0.4)",
        fontSize: "0.7rem",
        fontFamily: "var(--font-display)",
      }}>
        <span style={{ flex: 1, wordBreak: "break-all" }}>
          {revealed ? value : "•".repeat(Math.min(value.length, 40))}
        </span>
        {masked && (
          <button onClick={() => setRevealed((r) => !r)}
            style={{ background: "none", border: "none", cursor: "pointer", color: "#999", fontSize: "0.65rem" }}>
            {revealed ? "hide" : "reveal"}
          </button>
        )}
        <button onClick={onCopy}
          style={{ background: "none", border: "none", cursor: "pointer", color: "#B8C97A", fontSize: "0.65rem" }}>
          {copied ? "✓ copied" : "copy"}
        </button>
      </div>
    </div>
  );
}

function StatusDot({ status }: { status: string }) {
  const color = status === "HEALTHY" ? "#B8C97A" : status === "DEGRADED" ? "#f5a623" : "#FF4D1C";
  return <div style={{ width: 8, height: 8, borderRadius: "50%", background: color, flexShrink: 0 }} />;
}

function CircuitBadge({ state }: { state: string }) {
  const color = state === "CLOSED" ? "#B8C97A" : state === "HALF_OPEN" ? "#f5a623" : "#FF4D1C";
  return (
    <span style={{
      fontSize: "0.6rem", padding: "2px 5px",
      border: `1px solid ${color}`, color,
      letterSpacing: "0.04em",
    }}>
      {state}
    </span>
  );
}

function FieldLabel({ children }: { children: React.ReactNode }) {
  return <div style={{ fontSize: "0.65rem", color: "#777", marginBottom: "3px", letterSpacing: "0.03em" }}>{children}</div>;
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ display: "flex", gap: "0.5rem", marginBottom: "0.3rem" }}>
      <span style={{ color: "#999", minWidth: "80px" }}>{label}</span>
      <span style={{ color: "var(--isc-near-black)" }}>{value}</span>
    </div>
  );
}

const inputStyle: React.CSSProperties = {
  width: "100%", padding: "0.45rem 0.6rem",
  border: "1px solid var(--isc-sage)", background: "var(--isc-canvas)",
  fontFamily: "var(--font-display)", fontSize: "0.75rem", outline: "none",
};
