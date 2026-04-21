"use client";

import { useState, useEffect } from "react";

type Rule = {
  id: string;
  field: string;
  action: string;
  pattern: string | null;
  enabled: boolean;
};

type Props = { orgId: string };

const ACTIONS = ["redact", "hash", "drop"];

export function PiiRulesManager({ orgId }: Props) {
  const [rules, setRules]     = useState<Rule[]>([]);
  const [field, setField]     = useState("");
  const [action, setAction]   = useState("redact");
  const [pattern, setPattern] = useState("");
  const [creating, setCreating] = useState(false);

  async function load() {
    const res = await fetch(`/api/orgs/${orgId}/s1/pii-rules`);
    const d = await res.json();
    setRules(d.data ?? []);
  }

  useEffect(() => { load(); }, [orgId]);

  async function create() {
    if (!field) return;
    setCreating(true);
    await fetch(`/api/orgs/${orgId}/s1/pii-rules`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ field, action, pattern: pattern || null }),
    });
    setField(""); setPattern(""); setCreating(false);
    load();
  }

  async function del(id: string) {
    await fetch(`/api/orgs/${orgId}/s1/pii-rules/${id}`, { method: "DELETE" });
    load();
  }

  const actionColor = (a: string) =>
    a === "drop" ? "#FF4D1C" : a === "hash" ? "#f5a623" : "#B8C97A";

  return (
    <div style={{ fontFamily: "var(--font-display)" }}>
      <h2 style={{ fontSize: "0.85rem", color: "var(--isc-dark-sage)", letterSpacing: "0.05em", marginBottom: "1.25rem" }}>
        pii_rules()
      </h2>

      {/* Create form */}
      <div style={{
        display: "grid", gridTemplateColumns: "1fr 120px 1fr auto",
        gap: "0.5rem", marginBottom: "1.5rem", alignItems: "end",
      }}>
        <div>
          <FieldLabel>Field Path</FieldLabel>
          <input value={field} onChange={(e) => setField(e.target.value)}
            placeholder="payload.email" style={inputStyle} />
        </div>
        <div>
          <FieldLabel>Action</FieldLabel>
          <select value={action} onChange={(e) => setAction(e.target.value)} style={inputStyle}>
            {ACTIONS.map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
        </div>
        <div>
          <FieldLabel>Pattern (optional regex)</FieldLabel>
          <input value={pattern} onChange={(e) => setPattern(e.target.value)}
            placeholder="\\d{16}" style={inputStyle} />
        </div>
        <button onClick={create} disabled={creating || !field} style={{
          padding: "0.45rem 0.85rem",
          background: "var(--isc-dark-sage)", color: "var(--isc-sage)",
          fontFamily: "var(--font-display)", fontSize: "0.72rem",
          border: "none", cursor: "pointer",
        }}>
          {creating ? "adding..." : "add_rule()"}
        </button>
      </div>

      {/* Rules list */}
      {rules.length === 0 && (
        <p style={{ fontSize: "0.75rem", color: "#999" }}>no PII rules configured</p>
      )}
      {rules.map((r) => (
        <div key={r.id} style={{
          padding: "0.7rem 1rem",
          borderBottom: "1px solid rgba(184,201,122,0.15)",
          display: "flex", alignItems: "center", gap: "1rem",
          fontSize: "0.72rem",
        }}>
          <code style={{ flex: 1, background: "var(--isc-canvas)", padding: "2px 6px" }}>
            {r.field}
          </code>
          <span style={{
            padding: "2px 6px",
            border: `1px solid ${actionColor(r.action)}`,
            color: actionColor(r.action), fontSize: "0.65rem",
          }}>
            {r.action}
          </span>
          {r.pattern && (
            <code style={{ color: "#999", fontSize: "0.65rem" }}>{r.pattern}</code>
          )}
          <button onClick={() => del(r.id)} style={{
            background: "none", border: "1px solid rgba(255,77,28,0.3)",
            color: "#FF4D1C", cursor: "pointer",
            fontFamily: "var(--font-display)", fontSize: "0.62rem",
            padding: "2px 6px",
          }}>
            remove
          </button>
        </div>
      ))}
    </div>
  );
}

function FieldLabel({ children }: { children: React.ReactNode }) {
  return <div style={{ fontSize: "0.65rem", color: "#777", marginBottom: "3px" }}>{children}</div>;
}

const inputStyle: React.CSSProperties = {
  width: "100%", padding: "0.45rem 0.5rem",
  border: "1px solid var(--isc-sage)", background: "var(--isc-canvas)",
  fontFamily: "var(--font-display)", fontSize: "0.72rem", outline: "none",
};
