"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Funnel, Plus, TrashSimple, ToggleLeft, ToggleRight,
  PencilSimple, X, Warning, CheckCircle, ArrowDown, ArrowUp
} from "@phosphor-icons/react";

type SignalRule = {
  id: string;
  projectId: string;
  name: string;
  description: string | null;
  type: string;
  priority: number;
  enabled: boolean;
  conditions: Record<string, unknown>;
  action: Record<string, unknown>;
  matchCount: string; // BigInt comes as string
  lastMatchAt: string | null;
  createdAt: string;
};

type Props = {
  projectId: string;
};

const RULE_TYPES = [
  { value: "drop",      label: "Drop",      description: "Discard matching signals", color: "bg-red-50 text-red-600 border-red-200" },
  { value: "sample",    label: "Sample",     description: "Sample a percentage of matching signals", color: "bg-amber-50 text-amber-600 border-amber-200" },
  { value: "tag",       label: "Tag",        description: "Add tags to matching signals", color: "bg-blue-50 text-blue-600 border-blue-200" },
  { value: "route",     label: "Route",      description: "Route matching signals to a destination", color: "bg-green-50 text-green-600 border-green-200" },
  { value: "transform", label: "Transform",  description: "Transform payload fields", color: "bg-purple-50 text-purple-600 border-purple-200" },
];

const CONDITION_FIELDS = ["source", "type", "tags", "payload.*"];
const CONDITION_OPS = [
  { value: "eq",       label: "equals" },
  { value: "neq",      label: "not equals" },
  { value: "contains", label: "contains" },
  { value: "starts_with", label: "starts with" },
  { value: "regex",    label: "matches regex" },
];

export function SignalRulesPanel({ projectId }: Props) {
  const [rules, setRules] = useState<SignalRule[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [editingRule, setEditingRule] = useState<string | null>(null);

  const fetchRules = useCallback(async () => {
    setLoading(true);
    const res = await fetch(`/api/signals/rules?projectId=${projectId}`);
    const data = await res.json();
    if (data.ok) setRules(data.data);
    setLoading(false);
  }, [projectId]);

  useEffect(() => {
    fetchRules();
  }, [fetchRules]);

  async function toggleRule(rule: SignalRule) {
    await fetch("/api/signals/rules", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: rule.id, projectId, enabled: !rule.enabled }),
    });
    fetchRules();
  }

  async function deleteRule(ruleId: string) {
    if (!confirm("Delete this rule? This action cannot be undone.")) return;
    await fetch(`/api/signals/rules?id=${ruleId}&projectId=${projectId}`, { method: "DELETE" });
    fetchRules();
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="w-5 h-5 border-2 border-[var(--isc-sage)] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-[var(--isc-dark-sage)] rounded-lg flex items-center justify-center">
            <Funnel size={20} className="text-[var(--isc-sage)]" weight="fill" />
          </div>
          <div>
            <h2 className="text-lg font-display font-bold text-[var(--isc-dark-sage)]">Signal_Rules</h2>
            <p className="text-[10px] uppercase tracking-widest text-[var(--isc-dark-sage)]/40 font-display font-bold">
              {rules.length} Rule{rules.length !== 1 ? "s" : ""} Configured • Evaluated by Priority
            </p>
          </div>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="px-5 py-2 bg-[var(--isc-dark-sage)] text-[var(--isc-sage)] text-[10px] font-display font-bold uppercase tracking-widest hover:opacity-90 transition-all flex items-center gap-2 shadow-lg"
        >
          <Plus size={12} weight="bold" /> Create_Rule
        </button>
      </div>

      {/* Rule List */}
      {rules.length === 0 ? (
        <div className="py-16 text-center border-2 border-dashed border-[var(--isc-dark-sage)]/10 bg-white/40">
          <div className="text-[var(--isc-dark-sage)]/30 font-display font-bold uppercase tracking-[0.2em] mb-2">
            No_Rules_Defined
          </div>
          <p className="text-[11px] text-[var(--isc-dark-sage)]/40 font-display mb-4">
            Signal rules let you drop, sample, tag, or route signals automatically during ingestion.
          </p>
          <button
            onClick={() => setShowCreate(true)}
            className="text-[10px] font-bold text-[var(--isc-dark-sage)] underline hover:text-[var(--isc-sage)] transition-colors uppercase tracking-[0.2em]"
          >
            Create_First_Rule()
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          {rules.map((rule, idx) => {
            const ruleType = RULE_TYPES.find(t => t.value === rule.type);
            return (
              <div key={rule.id} className={`bg-white border overflow-hidden transition-all ${rule.enabled ? "border-[var(--isc-dark-sage)]/5 hover:border-[var(--isc-sage)]/30" : "border-[var(--isc-dark-sage)]/5 opacity-50"}`}>
                <div className="flex items-center gap-4 p-4">
                  {/* Priority */}
                  <div className="flex flex-col items-center gap-0.5 shrink-0">
                    <span className="text-[9px] font-mono text-[var(--isc-dark-sage)]/30 font-bold">P{rule.priority}</span>
                  </div>

                  {/* Type Badge */}
                  <span className={`text-[9px] font-bold px-2 py-1 rounded border shrink-0 font-display tracking-wider uppercase ${ruleType?.color || "bg-gray-50 text-gray-500 border-gray-200"}`}>
                    {rule.type}
                  </span>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-display font-bold text-[var(--isc-dark-sage)] truncate">{rule.name}</div>
                    {rule.description && (
                      <div className="text-[10px] text-[var(--isc-dark-sage)]/40 truncate">{rule.description}</div>
                    )}
                  </div>

                  {/* Match Stats */}
                  <div className="text-right shrink-0">
                    <div className="text-[10px] font-mono font-bold text-[var(--isc-dark-sage)]/60">
                      {parseInt(rule.matchCount).toLocaleString()} matches
                    </div>
                    {rule.lastMatchAt && (
                      <div className="text-[9px] font-mono text-[var(--isc-dark-sage)]/30">
                        last: {getTimeSince(rule.lastMatchAt)}
                      </div>
                    )}
                  </div>

                  {/* Conditions Preview */}
                  <div className="shrink-0 max-w-[200px]">
                    <code className="text-[9px] font-mono text-[var(--isc-dark-sage)]/50 bg-[var(--isc-canvas)] px-2 py-1 rounded block truncate">
                      {(rule.conditions as any).field} {(rule.conditions as any).op} &quot;{(rule.conditions as any).value}&quot;
                    </code>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => toggleRule(rule)}
                      className={`p-1.5 rounded transition-colors ${rule.enabled ? "text-[var(--isc-sage)] hover:bg-[var(--isc-sage)]/10" : "text-[var(--isc-dark-sage)]/30 hover:bg-[var(--isc-canvas)]"}`}
                      title={rule.enabled ? "Disable rule" : "Enable rule"}
                    >
                      {rule.enabled ? <ToggleRight size={18} weight="fill" /> : <ToggleLeft size={18} weight="fill" />}
                    </button>
                    <button
                      onClick={() => deleteRule(rule.id)}
                      className="p-1.5 rounded text-[var(--isc-dark-sage)]/30 hover:text-[var(--isc-alert)] hover:bg-[var(--isc-alert)]/5 transition-colors"
                      title="Delete rule"
                    >
                      <TrashSimple size={14} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create Rule Modal */}
      {showCreate && (
        <CreateRuleModal
          projectId={projectId}
          onClose={() => setShowCreate(false)}
          onCreated={() => {
            setShowCreate(false);
            fetchRules();
          }}
        />
      )}
    </div>
  );
}

function CreateRuleModal({ projectId, onClose, onCreated }: {
  projectId: string;
  onClose: () => void;
  onCreated: () => void;
}) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState("drop");
  const [priority, setPriority] = useState(100);
  const [field, setField] = useState("source");
  const [op, setOp] = useState("eq");
  const [value, setValue] = useState("");
  const [actionValue, setActionValue] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);

    let action: Record<string, unknown> = {};
    switch (type) {
      case "drop":      action = { drop: true }; break;
      case "sample":    action = { rate: parseFloat(actionValue) || 0.5 }; break;
      case "tag":       action = { tags: actionValue.split(",").map(t => t.trim()) }; break;
      case "route":     action = { destination: actionValue }; break;
      case "transform": action = { expression: actionValue }; break;
    }

    const res = await fetch("/api/signals/rules", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        projectId,
        name,
        description: description || undefined,
        type,
        priority,
        conditions: { field, op, value },
        action,
      }),
    });

    const data = await res.json();
    if (data.ok) {
      onCreated();
    } else {
      setError(data.error || "Failed to create rule");
    }
    setSaving(false);
  }

  const selectedType = RULE_TYPES.find(t => t.value === type);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-[var(--isc-dark-sage)]/40 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-xl shadow-2xl relative overflow-hidden max-h-[90vh] overflow-y-auto">
        <div className="absolute top-0 right-0 w-32 h-32 bg-[var(--isc-sage)]/10 rounded-bl-full -translate-y-16 translate-x-16" />

        <div className="p-8">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-xl font-display font-bold text-[var(--isc-dark-sage)]">Create_Signal_Rule</h2>
            <button onClick={onClose} className="p-2 text-[var(--isc-dark-sage)]/40 hover:text-[var(--isc-dark-sage)] transition-colors">
              <X size={18} />
            </button>
          </div>

          <form onSubmit={handleCreate} className="space-y-5">
            {/* Rule Name */}
            <div>
              <label className="text-[10px] uppercase tracking-widest font-bold text-[var(--isc-near-black)]/40 font-display block mb-1.5">RULE_NAME</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Drop Debug Signals"
                required
                className="w-full px-4 py-3 bg-[var(--isc-canvas)] border border-[var(--isc-dark-sage)]/10 focus:border-[var(--isc-sage)] outline-none font-display text-sm"
              />
            </div>

            {/* Description */}
            <div>
              <label className="text-[10px] uppercase tracking-widest font-bold text-[var(--isc-near-black)]/40 font-display block mb-1.5">DESCRIPTION</label>
              <input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Optional description"
                className="w-full px-4 py-3 bg-[var(--isc-canvas)] border border-[var(--isc-dark-sage)]/10 focus:border-[var(--isc-sage)] outline-none font-display text-sm"
              />
            </div>

            {/* Rule Type */}
            <div>
              <label className="text-[10px] uppercase tracking-widest font-bold text-[var(--isc-near-black)]/40 font-display block mb-2">RULE_TYPE</label>
              <div className="grid grid-cols-5 gap-2">
                {RULE_TYPES.map((rt) => (
                  <button
                    key={rt.value}
                    type="button"
                    onClick={() => setType(rt.value)}
                    className={`p-3 text-center border rounded transition-all text-[10px] font-bold font-display uppercase tracking-wider ${type === rt.value ? rt.color + " ring-1 ring-offset-1" : "border-[var(--isc-dark-sage)]/10 text-[var(--isc-dark-sage)]/40 hover:border-[var(--isc-sage)]"}`}
                  >
                    {rt.label}
                  </button>
                ))}
              </div>
              <p className="text-[10px] text-[var(--isc-dark-sage)]/40 mt-1.5">{selectedType?.description}</p>
            </div>

            {/* Priority */}
            <div>
              <label className="text-[10px] uppercase tracking-widest font-bold text-[var(--isc-near-black)]/40 font-display block mb-1.5">PRIORITY (lower = higher priority)</label>
              <input
                type="number"
                min={1}
                max={1000}
                value={priority}
                onChange={(e) => setPriority(parseInt(e.target.value))}
                className="w-full px-4 py-3 bg-[var(--isc-canvas)] border border-[var(--isc-dark-sage)]/10 focus:border-[var(--isc-sage)] outline-none font-display text-sm"
              />
            </div>

            {/* Condition */}
            <div>
              <label className="text-[10px] uppercase tracking-widest font-bold text-[var(--isc-near-black)]/40 font-display block mb-2">CONDITION</label>
              <div className="flex gap-2">
                <select
                  value={field}
                  onChange={(e) => setField(e.target.value)}
                  className="flex-1 px-3 py-3 bg-[var(--isc-canvas)] border border-[var(--isc-dark-sage)]/10 focus:border-[var(--isc-sage)] outline-none font-display text-sm appearance-none"
                >
                  {CONDITION_FIELDS.map((f) => <option key={f} value={f}>{f}</option>)}
                </select>
                <select
                  value={op}
                  onChange={(e) => setOp(e.target.value)}
                  className="flex-1 px-3 py-3 bg-[var(--isc-canvas)] border border-[var(--isc-dark-sage)]/10 focus:border-[var(--isc-sage)] outline-none font-display text-sm appearance-none"
                >
                  {CONDITION_OPS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
                <input
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  placeholder="value"
                  required
                  className="flex-1 px-3 py-3 bg-[var(--isc-canvas)] border border-[var(--isc-dark-sage)]/10 focus:border-[var(--isc-sage)] outline-none font-display text-sm"
                />
              </div>
            </div>

            {/* Action Value (for non-drop types) */}
            {type !== "drop" && (
              <div>
                <label className="text-[10px] uppercase tracking-widest font-bold text-[var(--isc-near-black)]/40 font-display block mb-1.5">
                  {type === "sample" ? "SAMPLE_RATE (0.0 - 1.0)" :
                   type === "tag" ? "TAGS (comma-separated)" :
                   type === "route" ? "DESTINATION" :
                   "EXPRESSION"}
                </label>
                <input
                  value={actionValue}
                  onChange={(e) => setActionValue(e.target.value)}
                  placeholder={
                    type === "sample" ? "0.5" :
                    type === "tag" ? "critical, high-priority" :
                    type === "route" ? "pipeline:xyz" :
                    "payload.status"
                  }
                  required
                  className="w-full px-4 py-3 bg-[var(--isc-canvas)] border border-[var(--isc-dark-sage)]/10 focus:border-[var(--isc-sage)] outline-none font-display text-sm"
                />
              </div>
            )}

            {error && (
              <div className="flex items-center gap-2 text-[var(--isc-alert)] text-[11px] font-display font-bold">
                <Warning size={14} weight="fill" /> {error}
              </div>
            )}

            <div className="flex gap-4 pt-2">
              <button
                type="submit"
                disabled={saving}
                className="flex-1 py-4 bg-[var(--isc-dark-sage)] text-[var(--isc-sage)] font-display text-[10px] uppercase tracking-widest font-bold hover:opacity-90 disabled:opacity-50 transition-all"
              >
                {saving ? "Creating..." : "Deploy_Rule()"}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-4 border border-[var(--isc-dark-sage)]/10 text-[var(--isc-dark-sage)]/60 font-display text-[10px] uppercase tracking-widest font-bold hover:bg-[var(--isc-canvas)] transition-all"
              >
                CANCEL
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

function getTimeSince(date: string): string {
  const diff = Date.now() - new Date(date).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}
