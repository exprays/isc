"use client";

import { useState } from "react";

type VerifyResult = {
  entry_id: string;
  action: string;
  stored_hash: string;
  computed_hash: string;
  valid: boolean;
  created_at: string;
};

type Props = { orgId: string };

export function AuditChainViewer({ orgId }: Props) {
  const [results, setResults]   = useState<VerifyResult[]>([]);
  const [valid, setValid]       = useState<boolean | null>(null);
  const [total, setTotal]       = useState(0);
  const [verifying, setVerifying] = useState(false);
  const [entries, setEntries]   = useState<any[]>([]);
  const [loadingEntries, setLoadingEntries] = useState(false);

  async function loadEntries() {
    setLoadingEntries(true);
    const res = await fetch(`/api/orgs/${orgId}/s1/audit`);
    const d = await res.json();
    setEntries(d.data ?? []);
    setLoadingEntries(false);
  }

  async function verify() {
    setVerifying(true);
    const res = await fetch(`/api/orgs/${orgId}/s1/audit/verify`, { method: "POST" });
    const d = await res.json();
    setValid(d.valid);
    setTotal(d.entries ?? 0);
    setResults(d.results ?? []);
    setVerifying(false);
  }

  const failures = results.filter((r) => !r.valid);

  return (
    <div style={{ fontFamily: "var(--font-display)" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.25rem" }}>
        <h2 style={{ fontSize: "0.85rem", color: "var(--isc-dark-sage)", letterSpacing: "0.05em" }}>
          audit_chain()
        </h2>
        <div style={{ display: "flex", gap: "0.5rem" }}>
          <button onClick={loadEntries} disabled={loadingEntries} style={outlineBtn}>
            {loadingEntries ? "loading..." : "view_log()"}
          </button>
          <button onClick={verify} disabled={verifying} style={solidBtn}>
            {verifying ? "verifying..." : "verify_chain()"}
          </button>
        </div>
      </div>

      {/* Verification result */}
      {valid !== null && (
        <div style={{
          padding: "0.85rem 1rem", marginBottom: "1.25rem",
          border: `1px solid ${valid ? "#B8C97A" : "#FF4D1C"}`,
          background: valid ? "rgba(184,201,122,0.06)" : "rgba(255,77,28,0.06)",
          fontSize: "0.75rem",
          color: valid ? "#B8C97A" : "#FF4D1C",
        }}>
          {valid
            ? `✓ Chain valid — ${total} entries verified`
            : `✗ Chain integrity failure — ${failures.length} tampered entries detected`}
        </div>
      )}

      {/* Failures */}
      {failures.length > 0 && (
        <div style={{ marginBottom: "1.25rem" }}>
          <div style={{ fontSize: "0.65rem", color: "#FF4D1C", letterSpacing: "0.06em", marginBottom: "0.5rem" }}>
            TAMPERED ENTRIES
          </div>
          {failures.map((r) => (
            <div key={r.entry_id} style={{
              padding: "0.6rem 0.85rem", marginBottom: "0.3rem",
              border: "1px solid rgba(255,77,28,0.3)", fontSize: "0.68rem",
            }}>
              <div style={{ color: "#FF4D1C" }}>{r.entry_id} — {r.action}</div>
              <div style={{ color: "#999", marginTop: "2px" }}>
                stored:   {r.stored_hash.slice(0, 20)}...
              </div>
              <div style={{ color: "#999" }}>
                computed: {r.computed_hash.slice(0, 20)}...
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Audit log entries */}
      {entries.length > 0 && (
        <div>
          <div style={{ fontSize: "0.65rem", color: "#999", letterSpacing: "0.06em", marginBottom: "0.5rem" }}>
            RECENT AUDIT ENTRIES
          </div>
          {entries.map((e) => (
            <div key={e.id} style={{
              padding: "0.6rem 0", borderBottom: "1px solid rgba(184,201,122,0.1)",
              display: "flex", gap: "1rem", fontSize: "0.68rem", alignItems: "center",
            }}>
              <span style={{ color: "#999", minWidth: "130px" }}>
                {new Date(e.created_at).toLocaleString()}
              </span>
              <span style={{ color: "var(--isc-dark-sage)", minWidth: "140px" }}>{e.action}</span>
              <span style={{ color: "#777", flex: 1 }}>{e.resource}</span>
              <code style={{
                color: "#555", fontSize: "0.6rem",
                background: "var(--isc-canvas)", padding: "1px 4px",
              }}>
                {e.hash.slice(0, 16)}...
              </code>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const outlineBtn: React.CSSProperties = {
  padding: "0.35rem 0.75rem",
  background: "none", border: "1px solid var(--isc-sage)",
  fontFamily: "var(--font-display)", fontSize: "0.68rem",
  cursor: "pointer", color: "var(--isc-dark-sage)",
};

const solidBtn: React.CSSProperties = {
  padding: "0.35rem 0.75rem",
  background: "var(--isc-dark-sage)", color: "var(--isc-sage)",
  border: "none", fontFamily: "var(--font-display)", fontSize: "0.68rem",
  cursor: "pointer",
};
