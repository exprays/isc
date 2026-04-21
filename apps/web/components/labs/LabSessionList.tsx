"use client";

import { useState, useEffect } from "react";

type Session = {
  id: string;
  name: string;
  status: string;
  pipeline_id: string | null;
  created_at: string;
  share_token: string | null;
};

type Props = { orgId: string; projectId: string; onSelect: (s: Session) => void };

export function LabSessionList({ orgId, projectId, onSelect }: Props) {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName]   = useState("");
  const [loading, setLoading]   = useState(true);

  async function load() {
    const res = await fetch(`/api/orgs/${orgId}/projects/${projectId}/lab-sessions`);
    const d = await res.json();
    setSessions(d.data ?? []);
    setLoading(false);
  }

  useEffect(() => { load(); }, [orgId, projectId]);

  async function create() {
    if (!newName) return;
    setCreating(true);
    await fetch(`/api/orgs/${orgId}/projects/${projectId}/lab-sessions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newName }),
    });
    setNewName("");
    setCreating(false);
    load();
  }

  return (
    <div style={{ fontFamily: "var(--font-display)", padding: "1.5rem", maxWidth: "700px" }}>
      <div style={{ marginBottom: "1.5rem" }}>
        <h2 style={{ fontSize: "0.9rem", color: "var(--isc-dark-sage)", letterSpacing: "0.05em", marginBottom: "1rem" }}>
          lab_sessions
        </h2>
        <div style={{ display: "flex", gap: "0.5rem" }}>
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="session name..."
            style={{
              flex: 1, padding: "0.5rem 0.6rem",
              border: "1px solid var(--isc-sage)", background: "var(--isc-canvas)",
              fontFamily: "var(--font-display)", fontSize: "0.75rem", outline: "none",
            }}
            onKeyDown={(e) => e.key === "Enter" && create()}
          />
          <button
            onClick={create} disabled={creating || !newName}
            style={{
              padding: "0.5rem 1rem",
              background: "var(--isc-dark-sage)", color: "var(--isc-sage)",
              fontFamily: "var(--font-display)", fontSize: "0.72rem",
              border: "none", cursor: "pointer",
            }}
          >
            {creating ? "creating..." : "new_session()"}
          </button>
        </div>
      </div>

      {loading && <p style={{ fontSize: "0.75rem", color: "#999" }}>loading...</p>}
      {!loading && sessions.length === 0 && (
        <p style={{ fontSize: "0.75rem", color: "#999" }}>no sessions yet</p>
      )}

      {sessions.map((s) => (
        <div
          key={s.id}
          onClick={() => onSelect(s)}
          style={{
            padding: "0.85rem 1rem",
            borderBottom: "1px solid rgba(184,201,122,0.2)",
            cursor: "pointer",
            display: "flex", alignItems: "center", gap: "1rem",
          }}
          onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(184,201,122,0.06)")}
          onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
        >
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: "0.78rem", color: "var(--isc-dark-sage)" }}>{s.name}</div>
            <div style={{ fontSize: "0.65rem", color: "#999" }}>
              {new Date(s.created_at).toLocaleString()}
            </div>
          </div>
          <StatusBadge status={s.status} />
          {s.share_token && (
            <span style={{ fontSize: "0.6rem", color: "#B8C97A", letterSpacing: "0.04em" }}>SHARED</span>
          )}
        </div>
      ))}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const color = status === "active" ? "#B8C97A" : "#999";
  return (
    <span style={{ fontSize: "0.6rem", padding: "2px 6px", border: `1px solid ${color}`, color, letterSpacing: "0.05em" }}>
      {status.toUpperCase()}
    </span>
  );
}
