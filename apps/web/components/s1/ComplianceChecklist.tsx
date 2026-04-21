"use client";

import { useState, useEffect } from "react";

type CheckItem = {
  id: string;
  label: string;
  status: "pass" | "fail" | "unknown";
  detail: string;
};

type Props = { orgId: string };

export function ComplianceChecklist({ orgId }: Props) {
  const [checks, setChecks]   = useState<CheckItem[]>([]);
  const [overall, setOverall] = useState<string>("unknown");
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    const res = await fetch(`/api/orgs/${orgId}/s1/compliance`);
    const d = await res.json();
    setChecks(d.checks ?? []);
    setOverall(d.overall ?? "unknown");
    setLoading(false);
  }

  useEffect(() => { load(); }, [orgId]);

  const overallColor = overall === "pass" ? "#B8C97A" : overall === "fail" ? "#FF4D1C" : "#f5a623";
  const statusIcon = (s: string) => s === "pass" ? "✓" : s === "fail" ? "✗" : "?";
  const statusColor = (s: string) =>
    s === "pass" ? "#B8C97A" : s === "fail" ? "#FF4D1C" : "#f5a623";

  return (
    <div style={{ fontFamily: "var(--font-display)" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.25rem" }}>
        <h2 style={{ fontSize: "0.85rem", color: "var(--isc-dark-sage)", letterSpacing: "0.05em" }}>
          compliance_checklist()
        </h2>
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
          <span style={{ fontSize: "0.72rem", color: overallColor, letterSpacing: "0.05em" }}>
            ● {overall.toUpperCase()}
          </span>
          <button onClick={load} style={{
            padding: "0.3rem 0.6rem",
            background: "none", border: "1px solid var(--isc-sage)",
            fontFamily: "var(--font-display)", fontSize: "0.65rem",
            cursor: "pointer", color: "var(--isc-dark-sage)",
          }}>
            refresh
          </button>
        </div>
      </div>

      {loading && <p style={{ fontSize: "0.75rem", color: "#999" }}>running checks...</p>}

      <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
        {checks.map((c) => (
          <div key={c.id} style={{
            padding: "0.85rem 1rem",
            border: `1px solid ${statusColor(c.status)}33`,
            background: `${statusColor(c.status)}06`,
            display: "flex", alignItems: "center", gap: "1rem",
          }}>
            <span style={{ color: statusColor(c.status), fontSize: "1rem", minWidth: "20px" }}>
              {statusIcon(c.status)}
            </span>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: "0.75rem", color: "var(--isc-dark-sage)" }}>{c.label}</div>
              <div style={{ fontSize: "0.65rem", color: "#999", marginTop: "2px" }}>{c.detail}</div>
            </div>
            <span style={{
              fontSize: "0.6rem", padding: "2px 6px",
              border: `1px solid ${statusColor(c.status)}`,
              color: statusColor(c.status), letterSpacing: "0.05em",
            }}>
              {c.status.toUpperCase()}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
