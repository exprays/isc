"use client";

import { useState, useEffect } from "react";

type ChaosConfig = {
  drop_rate: number;
  delay_ms: number;
  corrupt_rate: number;
  enabled: boolean;
};

type Props = { sessionId: string; orgId: string; projectId: string };

export function ChaosPanel({ sessionId, orgId, projectId }: Props) {
  const [config, setConfig] = useState<ChaosConfig>({
    drop_rate: 0, delay_ms: 0, corrupt_rate: 0, enabled: false,
  });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved]   = useState(false);

  useEffect(() => {
    fetch(`/api/orgs/${orgId}/projects/${projectId}/lab-sessions/${sessionId}/chaos`)
      .then((r) => r.json())
      .then((d) => { if (d.ok && d.data) setConfig(d.data); });
  }, [sessionId]);

  async function save() {
    setSaving(true);
    await fetch(
      `/api/orgs/${orgId}/projects/${projectId}/lab-sessions/${sessionId}/chaos`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      }
    );
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  const sliderStyle: React.CSSProperties = {
    width: "100%", accentColor: "var(--isc-sage)", cursor: "pointer",
  };

  return (
    <div style={{ fontFamily: "var(--font-display)", padding: "1.25rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.25rem" }}>
        <span style={{ fontSize: "0.8rem", color: "var(--isc-dark-sage)", letterSpacing: "0.04em" }}>
          chaos_injection
        </span>
        <label style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "0.72rem", cursor: "pointer" }}>
          <input
            type="checkbox"
            checked={config.enabled}
            onChange={(e) => setConfig((c) => ({ ...c, enabled: e.target.checked }))}
            style={{ accentColor: "var(--isc-sage)" }}
          />
          {config.enabled ? <span style={{ color: "#FF4D1C" }}>● ENABLED</span> : <span style={{ color: "#999" }}>disabled</span>}
        </label>
      </div>

      {config.enabled && (
        <div style={{
          padding: "0.75rem",
          background: "rgba(255,77,28,0.06)",
          border: "1px solid rgba(255,77,28,0.2)",
          fontSize: "0.68rem", color: "#FF4D1C",
          marginBottom: "1rem",
        }}>
          ⚠ Chaos mode is active. Signal processing will be affected.
        </div>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
        <SliderField
          label="Drop Rate"
          description="Probability of dropping a signal entirely"
          value={config.drop_rate}
          onChange={(v) => setConfig((c) => ({ ...c, drop_rate: v }))}
          format={(v) => `${(v * 100).toFixed(0)}%`}
          style={sliderStyle}
        />

        <SliderField
          label="Artificial Delay"
          description="Added latency to each signal (ms)"
          value={config.delay_ms}
          min={0} max={5000} step={50}
          onChange={(v) => setConfig((c) => ({ ...c, delay_ms: v }))}
          format={(v) => `${v}ms`}
          style={sliderStyle}
        />

        <SliderField
          label="Corrupt Rate"
          description="Probability of corrupting a signal's payload"
          value={config.corrupt_rate}
          onChange={(v) => setConfig((c) => ({ ...c, corrupt_rate: v }))}
          format={(v) => `${(v * 100).toFixed(0)}%`}
          style={sliderStyle}
        />
      </div>

      <button
        onClick={save}
        disabled={saving}
        style={{
          marginTop: "1.5rem", width: "100%",
          padding: "0.6rem",
          background: "var(--isc-dark-sage)", color: "var(--isc-sage)",
          fontFamily: "var(--font-display)", fontSize: "0.72rem",
          border: "none", cursor: "pointer", letterSpacing: "0.04em",
        }}
      >
        {saving ? "saving..." : saved ? "✓ saved" : "apply_chaos()"}
      </button>
    </div>
  );
}

function SliderField({ label, description, value, min = 0, max = 1, step = 0.01, onChange, format, style }: {
  label: string; description: string; value: number;
  min?: number; max?: number; step?: number;
  onChange: (v: number) => void;
  format: (v: number) => string;
  style: React.CSSProperties;
}) {
  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
        <span style={{ fontSize: "0.72rem", color: "var(--isc-dark-sage)" }}>{label}</span>
        <span style={{ fontSize: "0.72rem", color: "#B8C97A", fontWeight: 600 }}>{format(value)}</span>
      </div>
      <input
        type="range"
        min={min} max={max} step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        style={style}
      />
      <p style={{ fontSize: "0.62rem", color: "#999", marginTop: "2px" }}>{description}</p>
    </div>
  );
}
