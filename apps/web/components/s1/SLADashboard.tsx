"use client";

import { useState, useEffect } from "react";

type SLARecord = {
  metric: string;
  value: number;
  threshold: number;
  breached: boolean;
  measured_at: string;
};

type Props = { orgId: string };

const metricLabels: Record<string, { label: string; unit: string; better: "lower" | "higher" }> = {
  ingest_p99_ms: { label: "Ingest P99 Latency", unit: "ms", better: "lower" },
  delivery_success_rate: { label: "Delivery Success Rate", unit: "%", better: "higher" },
  uptime_pct: { label: "Uptime", unit: "%", better: "higher" },
};

export function SLADashboard({ orgId }: Props) {
  const [records, setRecords] = useState<SLARecord[]>([]);
  const [thresholds, setThresholds] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/orgs/${orgId}/s1/sla`)
      .then((r) => r.json())
      .then((d) => {
        setRecords(d.data ?? []);
        setThresholds(d.thresholds ?? {});
        setLoading(false);
      });
  }, [orgId]);

  // Latest per metric
  const latest: Record<string, SLARecord> = {};
  records.forEach((r) => {
    const current = latest[r.metric];
    if (!current || new Date(r.measured_at) > new Date(current.measured_at)) {
      latest[r.metric] = r;
    }
  });

  return (
    <div style={{ fontFamily: "var(--font-display)" }}>
      <h2 style={{ fontSize: "0.85rem", color: "var(--isc-dark-sage)", letterSpacing: "0.05em", marginBottom: "1.5rem" }}>
        sla_dashboard()
      </h2>

      {loading && <p style={{ fontSize: "0.75rem", color: "#999" }}>loading...</p>}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "1rem", marginBottom: "2rem" }}>
        {Object.entries(metricLabels).map(([metric, meta]) => {
          const rec = latest[metric];
          const threshold = thresholds[metric];
          const value = rec?.value;
          const breached = rec?.breached ?? false;
          const color = breached ? "#FF4D1C" : "#B8C97A";

          return (
            <div key={metric} style={{
              border: `1px solid ${color}33`,
              padding: "1.25rem",
              background: `${color}06`,
            }}>
              <div style={{ fontSize: "0.65rem", color: "#999", letterSpacing: "0.06em", marginBottom: "0.5rem" }}>
                {meta.label.toUpperCase()}
              </div>
              <div style={{ fontSize: "1.75rem", color, fontWeight: 700, letterSpacing: "-0.02em" }}>
                {value !== undefined ? value.toFixed(2) : "—"}
                <span style={{ fontSize: "0.8rem", marginLeft: "4px" }}>{meta.unit}</span>
              </div>
              <div style={{ fontSize: "0.65rem", color: "#999", marginTop: "0.5rem" }}>
                threshold: {threshold}{meta.unit}
              </div>
              {breached && (
                <div style={{ fontSize: "0.65rem", color: "#FF4D1C", marginTop: "4px" }}>
                  ⚠ SLA breach
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* History */}
      {records.length > 0 && (
        <div>
          <div style={{ fontSize: "0.65rem", color: "#999", letterSpacing: "0.06em", marginBottom: "0.5rem" }}>
            RECENT MEASUREMENTS
          </div>
          {records.slice(0, 15).map((r, i) => (
            <div key={i} style={{
              display: "flex", gap: "1rem", padding: "0.4rem 0",
              borderBottom: "1px solid rgba(184,201,122,0.1)",
              fontSize: "0.68rem",
            }}>
              <span style={{ color: "#999", minWidth: "130px" }}>
                {new Date(r.measured_at).toLocaleString()}
              </span>
              <span style={{ color: "var(--isc-dark-sage)", minWidth: "180px" }}>{r.metric}</span>
              <span style={{ color: r.breached ? "#FF4D1C" : "#B8C97A", minWidth: "80px" }}>
                {r.value.toFixed(2)}
              </span>
              <span style={{ color: r.breached ? "#FF4D1C" : "#999" }}>
                {r.breached ? "BREACHED" : "ok"}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
