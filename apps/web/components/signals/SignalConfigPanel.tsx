"use client";

import { useState, useEffect, useCallback } from "react";
import { Gear, FloppyDisk, ArrowCounterClockwise, CheckCircle, Warning, Shield, Timer, Funnel, Lightning } from "@phosphor-icons/react";

type SignalConfig = {
  id: string;
  projectId: string;
  retentionDays: number;
  maxPayloadBytes: number;
  samplingRate: number;
  batchMaxSize: number;
  schemaEnforcement: string;
  schemaDriftAlerts: boolean;
  dedupeWindowSec: number;
  dedupeEnabled: boolean;
  rateLimitPerMin: number;
  rateLimitBurstMax: number;
  autoTaggingEnabled: boolean;
  signalTtlEnabled: boolean;
  defaultTtlHours: number;
};

type Props = {
  projectId: string;
  onClose: () => void;
};

export function SignalConfigPanel({ projectId, onClose }: Props) {
  const [config, setConfig] = useState<SignalConfig | null>(null);
  const [draft, setDraft] = useState<Partial<SignalConfig>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchConfig = useCallback(async () => {
    setLoading(true);
    const res = await fetch(`/api/signals/config?projectId=${projectId}`);
    const data = await res.json();
    if (data.ok) {
      setConfig(data.data);
      setDraft(data.data);
    }
    setLoading(false);
  }, [projectId]);

  useEffect(() => {
    fetchConfig();
  }, [fetchConfig]);

  const hasChanges = config && JSON.stringify(config) !== JSON.stringify(draft);

  async function handleSave() {
    if (!hasChanges) return;
    setSaving(true);
    setError(null);
    const res = await fetch("/api/signals/config", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ projectId, ...draft }),
    });
    const data = await res.json();
    if (data.ok) {
      setConfig(data.data);
      setDraft(data.data);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } else {
      setError(data.error || "Failed to save configuration");
    }
    setSaving(false);
  }

  function handleReset() {
    if (config) setDraft({ ...config });
  }

  function updateField<K extends keyof SignalConfig>(field: K, value: SignalConfig[K]) {
    setDraft((prev) => ({ ...prev, [field]: value }));
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="w-5 h-5 border-2 border-[var(--isc-sage)] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-[var(--isc-dark-sage)] rounded-lg flex items-center justify-center">
            <Gear size={20} className="text-[var(--isc-sage)]" weight="fill" />
          </div>
          <div>
            <h2 className="text-lg font-display font-bold text-[var(--isc-dark-sage)]">Ingest_Configuration</h2>
            <p className="text-[10px] uppercase tracking-widest text-[var(--isc-dark-sage)]/40 font-display font-bold">
              Signal Processing Parameters
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {saved && (
            <span className="text-[10px] uppercase tracking-widest font-bold text-green-600 flex items-center gap-1 animate-in fade-in">
              <CheckCircle size={14} weight="fill" /> Saved
            </span>
          )}
          {error && (
            <span className="text-[10px] uppercase tracking-widest font-bold text-[var(--isc-alert)] flex items-center gap-1">
              <Warning size={14} weight="fill" /> {error}
            </span>
          )}
          <button
            onClick={handleReset}
            disabled={!hasChanges}
            className="px-4 py-2 text-[10px] font-display font-bold uppercase tracking-widest border border-[var(--isc-dark-sage)]/10 text-[var(--isc-dark-sage)]/60 hover:bg-[var(--isc-canvas)] disabled:opacity-30 transition-all flex items-center gap-2"
          >
            <ArrowCounterClockwise size={12} /> Reset
          </button>
          <button
            onClick={handleSave}
            disabled={!hasChanges || saving}
            className="px-5 py-2 bg-[var(--isc-dark-sage)] text-[var(--isc-sage)] text-[10px] font-display font-bold uppercase tracking-widest disabled:opacity-30 hover:opacity-90 transition-all flex items-center gap-2 shadow-lg"
          >
            <FloppyDisk size={12} weight="fill" /> {saving ? "Saving..." : "Apply_Changes"}
          </button>
        </div>
      </div>

      {/* Config Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Ingestion Limits */}
        <ConfigSection icon={<Shield size={16} weight="fill" />} title="Ingestion_Limits" description="Control payload size and throughput boundaries">
          <ConfigField label="Max_Payload_Size" hint={`${((draft.maxPayloadBytes || 0) / 1024).toFixed(0)} KB`}>
            <input
              type="range"
              min={1024}
              max={10485760}
              step={1024}
              value={draft.maxPayloadBytes || 1048576}
              onChange={(e) => updateField("maxPayloadBytes", parseInt(e.target.value))}
              className="w-full accent-[var(--isc-sage)]"
            />
            <div className="flex justify-between text-[9px] text-[var(--isc-dark-sage)]/30 font-mono mt-1">
              <span>1 KB</span><span>10 MB</span>
            </div>
          </ConfigField>
          <ConfigField label="Batch_Max_Size" hint={`${draft.batchMaxSize || 100} signals`}>
            <input
              type="number"
              min={1}
              max={1000}
              value={draft.batchMaxSize || 100}
              onChange={(e) => updateField("batchMaxSize", parseInt(e.target.value))}
              className="w-full px-3 py-2 bg-[var(--isc-canvas)] border border-[var(--isc-dark-sage)]/10 focus:border-[var(--isc-sage)] outline-none font-display text-sm"
            />
          </ConfigField>
        </ConfigSection>

        {/* Rate Limiting */}
        <ConfigSection icon={<Lightning size={16} weight="fill" />} title="Rate_Limiting" description="Ingest rate limits per API key">
          <ConfigField label="Rate_Limit_Per_Minute" hint={`${(draft.rateLimitPerMin || 0).toLocaleString()} req/min`}>
            <input
              type="number"
              min={100}
              max={1000000}
              value={draft.rateLimitPerMin || 10000}
              onChange={(e) => updateField("rateLimitPerMin", parseInt(e.target.value))}
              className="w-full px-3 py-2 bg-[var(--isc-canvas)] border border-[var(--isc-dark-sage)]/10 focus:border-[var(--isc-sage)] outline-none font-display text-sm"
            />
          </ConfigField>
          <ConfigField label="Burst_Allowance" hint={`${draft.rateLimitBurstMax || 0} extra`}>
            <input
              type="number"
              min={0}
              max={10000}
              value={draft.rateLimitBurstMax || 500}
              onChange={(e) => updateField("rateLimitBurstMax", parseInt(e.target.value))}
              className="w-full px-3 py-2 bg-[var(--isc-canvas)] border border-[var(--isc-dark-sage)]/10 focus:border-[var(--isc-sage)] outline-none font-display text-sm"
            />
          </ConfigField>
        </ConfigSection>

        {/* Retention & TTL */}
        <ConfigSection icon={<Timer size={16} weight="fill" />} title="Retention_Policy" description="Signal lifecycle and expiration settings">
          <ConfigField label="Retention_Period" hint={`${draft.retentionDays || 7} days`}>
            <input
              type="range"
              min={1}
              max={365}
              value={draft.retentionDays || 7}
              onChange={(e) => updateField("retentionDays", parseInt(e.target.value))}
              className="w-full accent-[var(--isc-sage)]"
            />
            <div className="flex justify-between text-[9px] text-[var(--isc-dark-sage)]/30 font-mono mt-1">
              <span>1d</span><span>365d</span>
            </div>
          </ConfigField>
          <ConfigField label="TTL_Auto_Expiry">
            <ToggleSwitch
              enabled={draft.signalTtlEnabled || false}
              onChange={(v) => updateField("signalTtlEnabled", v)}
            />
          </ConfigField>
          {draft.signalTtlEnabled && (
            <ConfigField label="Default_TTL" hint={`${draft.defaultTtlHours || 168} hours`}>
              <input
                type="number"
                min={1}
                max={8760}
                value={draft.defaultTtlHours || 168}
                onChange={(e) => updateField("defaultTtlHours", parseInt(e.target.value))}
                className="w-full px-3 py-2 bg-[var(--isc-canvas)] border border-[var(--isc-dark-sage)]/10 focus:border-[var(--isc-sage)] outline-none font-display text-sm"
              />
            </ConfigField>
          )}
        </ConfigSection>

        {/* Schema & Sampling */}
        <ConfigSection icon={<Funnel size={16} weight="fill" />} title="Schema_&_Sampling" description="Schema enforcement and signal sampling controls">
          <ConfigField label="Sampling_Rate" hint={`${((draft.samplingRate || 1) * 100).toFixed(0)}% of signals ingested`}>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={draft.samplingRate ?? 1}
              onChange={(e) => updateField("samplingRate", parseFloat(e.target.value))}
              className="w-full accent-[var(--isc-sage)]"
            />
            <div className="flex justify-between text-[9px] text-[var(--isc-dark-sage)]/30 font-mono mt-1">
              <span>0%</span><span>100%</span>
            </div>
          </ConfigField>
          <ConfigField label="Schema_Enforcement">
            <select
              value={draft.schemaEnforcement || "warn"}
              onChange={(e) => updateField("schemaEnforcement", e.target.value)}
              className="w-full px-3 py-2 bg-[var(--isc-canvas)] border border-[var(--isc-dark-sage)]/10 focus:border-[var(--isc-sage)] outline-none font-display text-sm appearance-none cursor-pointer"
            >
              <option value="off">OFF — No enforcement</option>
              <option value="warn">WARN — Log drift events</option>
              <option value="reject">REJECT — Reject non-conforming</option>
            </select>
          </ConfigField>
          <ConfigField label="Schema_Drift_Alerts">
            <ToggleSwitch
              enabled={draft.schemaDriftAlerts ?? true}
              onChange={(v) => updateField("schemaDriftAlerts", v)}
            />
          </ConfigField>
        </ConfigSection>

        {/* Deduplication */}
        <ConfigSection icon={<Funnel size={16} weight="fill" />} title="Deduplication" description="Prevent duplicate signal ingestion">
          <ConfigField label="Dedup_Enabled">
            <ToggleSwitch
              enabled={draft.dedupeEnabled || false}
              onChange={(v) => updateField("dedupeEnabled", v)}
            />
          </ConfigField>
          {draft.dedupeEnabled && (
            <ConfigField label="Dedup_Window" hint={`${draft.dedupeWindowSec || 300} seconds`}>
              <input
                type="number"
                min={10}
                max={3600}
                value={draft.dedupeWindowSec || 300}
                onChange={(e) => updateField("dedupeWindowSec", parseInt(e.target.value))}
                className="w-full px-3 py-2 bg-[var(--isc-canvas)] border border-[var(--isc-dark-sage)]/10 focus:border-[var(--isc-sage)] outline-none font-display text-sm"
              />
            </ConfigField>
          )}
        </ConfigSection>

        {/* Auto Tagging */}
        <ConfigSection icon={<Lightning size={16} weight="fill" />} title="Auto_Tagging" description="Automatically tag signals based on rules">
          <ConfigField label="Auto_Tagging">
            <ToggleSwitch
              enabled={draft.autoTaggingEnabled || false}
              onChange={(v) => updateField("autoTaggingEnabled", v)}
            />
          </ConfigField>
        </ConfigSection>
      </div>
    </div>
  );
}

function ConfigSection({ icon, title, description, children }: {
  icon: React.ReactNode;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-white border border-[var(--isc-dark-sage)]/5 p-6 hover:border-[var(--isc-sage)]/30 transition-colors group relative overflow-hidden">
      <div className="absolute top-0 right-0 w-20 h-20 bg-[var(--isc-sage)]/3 rounded-bl-full opacity-0 group-hover:opacity-100 transition-opacity" />
      <div className="flex items-center gap-2 mb-1">
        <span className="text-[var(--isc-sage)]">{icon}</span>
        <h3 className="text-xs font-display font-bold text-[var(--isc-dark-sage)] uppercase tracking-widest">{title}</h3>
      </div>
      <p className="text-[10px] text-[var(--isc-dark-sage)]/40 mb-5 font-display">{description}</p>
      <div className="space-y-4">
        {children}
      </div>
    </div>
  );
}

function ConfigField({ label, hint, children }: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <label className="text-[10px] font-display font-bold text-[var(--isc-dark-sage)]/60 uppercase tracking-widest">{label}</label>
        {hint && <span className="text-[10px] font-mono text-[var(--isc-sage)] font-bold">{hint}</span>}
      </div>
      {children}
    </div>
  );
}

function ToggleSwitch({ enabled, onChange }: { enabled: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      onClick={() => onChange(!enabled)}
      className={`relative w-11 h-6 rounded-full transition-colors duration-200 ${enabled ? "bg-[var(--isc-sage)]" : "bg-[var(--isc-dark-sage)]/15"}`}
    >
      <span
        className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform duration-200 ${enabled ? "translate-x-5" : "translate-x-0"}`}
      />
    </button>
  );
}
