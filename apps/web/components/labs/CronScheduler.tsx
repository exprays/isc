"use client";

import { useState, useEffect } from "react";

type CronJob = {
  id: string;
  name: string;
  pattern: string;
  target_type: string;
  target_id: string;
  enabled: boolean;
  last_run_at: string | null;
  next_run_at: string | null;
  last_status: string | null;
};

type Props = { projectId: string; orgId: string };

const PRESETS = [
  { label: "Every hour",   pattern: "0 * * * *" },
  { label: "Every 6h",     pattern: "0 */6 * * *" },
  { label: "Daily at 2am", pattern: "0 2 * * *" },
  { label: "Weekly",       pattern: "0 2 * * 1" },
];

export function CronScheduler({ projectId, orgId }: Props) {
  const [jobs, setJobs]         = useState<CronJob[]>([]);
  const [loading, setLoading]   = useState(true);
  const [name, setName]         = useState("");
  const [pattern, setPattern]   = useState("0 */6 * * *");
  const [targetId, setTargetId] = useState("");
  const [range, setRange]       = useState("24h");
  const [valid, setValid]       = useState<{ valid: boolean; next_runs?: string[]; error?: string } | null>(null);
  const [creating, setCreating] = useState(false);

  useEffect(() => { load(); }, [projectId]);

  useEffect(() => {
    if (!pattern) return;
    const t = setTimeout(() => validate(), 500);
    return () => clearTimeout(t);
  }, [pattern]);

  async function load() {
    const res = await fetch(`${cronURL()}/v1/cron-jobs?project_id=${projectId}`);
    const d = await res.json();
    setJobs(d.data ?? []);
    setLoading(false);
  }

  async function validate() {
    const res = await fetch(`${cronURL()}/v1/cron-jobs/validate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pattern }),
    });
    const d = await res.json();
    setValid(d);
  }

  async function create() {
    if (!name || !pattern || !targetId) return;
    setCreating(true);
    await fetch(`${cronURL()}/v1/cron-jobs`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name, pattern,
        target_type: "snapshot",
        target_id:   targetId,
        project_id:  projectId,
        org_id:      orgId,
        range,
      }),
    });
    setName(""); setTargetId("");
    setCreating(false);
    load();
  }

  async function toggle(id: string) {
    await fetch(`${cronURL()}/v1/cron-jobs/${id}/toggle`, { method: "PUT" });
    load();
  }

  async function del(id: string) {
    await fetch(`${cronURL()}/v1/cron-jobs/${id}`, { method: "DELETE" });
    load();
  }

  async function runNow(id: string) {
    await fetch(`${cronURL()}/v1/cron-jobs/${id}/run-now`, { method: "POST" });
    load();
  }

  function cronURL() {
    return process.env.NEXT_PUBLIC_CRON_URL ?? "http://localhost:8085";
  }

  const statusColor = (s: string | null) =>
    s === "success" ? "#B8C97A" : s === "failed" ? "#FF4D1C" : "#999";

  return (
    <div style={{ padding: "1.5rem", fontFamily: "var(--font-display)", maxWidth: "780px" }}>
      <h2 style={{ fontSize: "0.85rem", color: "var(--isc-dark-sage)", letterSpacing: "0.05em", marginBottom: "1.5rem" }}>
        cron_scheduler
      </h2>

      {/* Create form */}
      <div style={{
        border: "1px solid var(--isc-sage)", padding: "1.25rem",
        background: "var(--isc-surface)", marginBottom: "2rem",
      }}>
        <div style={{ fontSize: "0.72rem", color: "var(--isc-dark-sage)", letterSpacing: "0.04em", marginBottom: "1rem" }}>
          new_cron_job()
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem", marginBottom: "0.75rem" }}>
          <div>
            <FieldLabel>Job Name</FieldLabel>
            <input value={name} onChange={(e) => setName(e.target.value)}
              placeholder="daily-snapshot" style={inputStyle} />
          </div>
          <div>
            <FieldLabel>Pipeline ID</FieldLabel>
            <input value={targetId} onChange={(e) => setTargetId(e.target.value)}
              placeholder="pipeline cuid..." style={inputStyle} />
          </div>
        </div>

        <div style={{ marginBottom: "0.75rem" }}>
          <FieldLabel>Cron Pattern</FieldLabel>
          <div style={{ display: "flex", gap: "0.5rem", marginBottom: "0.5rem", flexWrap: "wrap" }}>
            {PRESETS.map((p) => (
              <button key={p.pattern} onClick={() => setPattern(p.pattern)}
                style={{
                  padding: "0.25rem 0.5rem", fontSize: "0.65rem",
                  border: `1px solid ${pattern === p.pattern ? "var(--isc-sage)" : "rgba(184,201,122,0.3)"}`,
                  background: pattern === p.pattern ? "rgba(184,201,122,0.15)" : "transparent",
                  cursor: "pointer", fontFamily: "var(--font-display)",
                  color: "var(--isc-dark-sage)",
                }}
              >
                {p.label}
              </button>
            ))}
          </div>
          <input value={pattern} onChange={(e) => setPattern(e.target.value)}
            placeholder="0 */6 * * *" style={{ ...inputStyle, fontFamily: "var(--font-display)" }} />

          {valid && (
            <div style={{ marginTop: "4px", fontSize: "0.65rem" }}>
              {valid.valid ? (
                <span style={{ color: "#B8C97A" }}>
                  ✓ valid — next: {valid.next_runs?.slice(0, 2).map(
                    (t) => new Date(t).toLocaleString()
                  ).join(" · ")}
                </span>
              ) : (
                <span style={{ color: "#FF4D1C" }}>✗ {valid.error}</span>
              )}
            </div>
          )}
        </div>

        <div style={{ display: "flex", gap: "0.75rem", alignItems: "flex-end" }}>
          <div>
            <FieldLabel>Snapshot Range</FieldLabel>
            <select value={range} onChange={(e) => setRange(e.target.value)} style={inputStyle}>
              <option value="24h">Last 24h</option>
              <option value="7d">Last 7 days</option>
            </select>
          </div>
          <button
            onClick={create}
            disabled={creating || !name || !targetId || !valid?.valid}
            style={{
              padding: "0.5rem 1rem",
              background: "var(--isc-dark-sage)", color: "var(--isc-sage)",
              fontFamily: "var(--font-display)", fontSize: "0.72rem",
              border: "none", cursor: "pointer", height: "34px",
            }}
          >
            {creating ? "creating..." : "schedule()"}
          </button>
        </div>
      </div>

      {/* Job list */}
      <div style={{ fontSize: "0.65rem", color: "#999", letterSpacing: "0.06em", marginBottom: "0.75rem" }}>
        SCHEDULED JOBS
      </div>

      {loading && <p style={{ fontSize: "0.75rem", color: "#999" }}>loading...</p>}

      {jobs.map((job) => (
        <div key={job.id} style={{
          padding: "0.85rem 1rem",
          border: "1px solid rgba(184,201,122,0.2)",
          marginBottom: "0.5rem",
          display: "flex", alignItems: "center", gap: "1rem",
          background: "var(--isc-surface)",
        }}>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: "0.75rem", color: "var(--isc-dark-sage)" }}>{job.name}</div>
            <div style={{ fontSize: "0.65rem", color: "#999", marginTop: "2px" }}>
              <code style={{ background: "var(--isc-canvas)", padding: "1px 4px" }}>{job.pattern}</code>
              {job.next_run_at && (
                <span style={{ marginLeft: "8px" }}>
                  next: {new Date(job.next_run_at).toLocaleString()}
                </span>
              )}
            </div>
          </div>

          {job.last_status && (
            <span style={{ fontSize: "0.65rem", color: statusColor(job.last_status) }}>
              ● {job.last_status}
            </span>
          )}

          <div style={{ display: "flex", gap: "0.4rem" }}>
            <JobBtn onClick={() => runNow(job.id)} label="run" />
            <JobBtn
              onClick={() => toggle(job.id)}
              label={job.enabled ? "disable" : "enable"}
              color={job.enabled ? "#f5a623" : "#B8C97A"}
            />
            <JobBtn onClick={() => del(job.id)} label="delete" color="#FF4D1C" />
          </div>
        </div>
      ))}
    </div>
  );
}

function JobBtn({ onClick, label, color = "#999" }: { onClick: () => void; label: string; color?: string }) {
  return (
    <button onClick={onClick} style={{
      padding: "0.25rem 0.5rem", background: "none",
      border: `1px solid ${color}33`, color,
      fontFamily: "var(--font-display)", fontSize: "0.62rem",
      cursor: "pointer", letterSpacing: "0.03em",
    }}>
      {label}
    </button>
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
