"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter, useParams } from "next/navigation";
import {
  Plus,
  Trash2,
  ToggleLeft,
  ToggleRight,
  X,
  AlertCircle,
  Filter,
  Zap,
  Tag,
  Shuffle,
  Droplets,
  Edit3,
  ChevronRight,
  Database,
  ArrowRight
} from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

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
  matchCount: string;
  lastMatchAt: string | null;
  createdAt: string;
};

type Props = {
  projectId: string;
};

const RULE_TYPES = [
  { value: "drop", label: "Drop", icon: Droplets, description: "Discard matching signals", color: "text-red-500", bg: "bg-red-500/10", border: "border-red-500/20" },
  { value: "sample", label: "Sample", icon: Shuffle, description: "Sample a percentage", color: "text-amber-500", bg: "bg-amber-500/10", border: "border-amber-500/20" },
  { value: "tag", label: "Tag", icon: Tag, description: "Add tags to signals", color: "text-blue-500", bg: "bg-blue-500/10", border: "border-blue-500/20" },
  { value: "route", label: "Route", icon: ArrowRight, description: "Route to destination", color: "text-green-500", bg: "bg-green-500/10", border: "border-green-500/20" },
  { value: "transform", label: "Transform", icon: Edit3, description: "Transform payload", color: "text-purple-500", bg: "bg-purple-500/10", border: "border-purple-500/20" },
];

const CONDITION_FIELDS = ["source", "type", "tags", "payload.*"];
const CONDITION_OPS = [
  { value: "eq", label: "EQUALS" },
  { value: "neq", label: "NOT_EQUALS" },
  { value: "contains", label: "CONTAINS" },
  { value: "starts_with", label: "STARTS_WITH" },
  { value: "regex", label: "MATCHES_REGEX" },
];

export function SignalRulesPanel({ projectId }: Props) {
  const router = useRouter();
  const params = useParams() as { orgSlug: string };
  const [rules, setRules] = useState<SignalRule[]>([]);
  const [loading, setLoading] = useState(true);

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
      <div className="flex items-center justify-center py-40">
        <Zap className="size-6 text-[var(--isc-sage)] animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Filter className="size-3.5 text-[var(--isc-sage)]" />
            <h2 className="text-[10px] uppercase tracking-[0.2em] text-[var(--isc-dark-sage)]/40 font-display font-bold">
              Traffic_Governor
            </h2>
          </div>
          <h1 className="text-xl font-display font-bold text-[var(--isc-dark-sage)] tracking-tight">Signal_Rules</h1>
        </div>
        <Button
          onClick={() => router.push(`/dashboard/${params.orgSlug}/${projectId}/signals/rules/new`)}
          className="rounded-none bg-[var(--isc-dark-sage)] text-[var(--isc-sage)] text-[10px] font-display font-bold uppercase tracking-widest hover:opacity-90 gap-2 px-6"
        >
          <Plus className="size-3.5" /> Create_Rule
        </Button>
      </div>

      {/* Rule List */}
      {rules.length === 0 ? (
        <div className="py-24 text-center border border-dashed border-[var(--isc-dark-sage)]/10 bg-[var(--isc-canvas)]/20 rounded-none">
          <div className="text-[10px] font-display font-bold text-[var(--isc-dark-sage)]/30 uppercase tracking-[0.3em] mb-4">
            No_Rules_Deployed
          </div>
          <Button
            variant="ghost"
            onClick={() => router.push(`/dashboard/${params.orgSlug}/${projectId}/signals/rules/new`)}
            className="text-[9px] font-bold text-[var(--isc-dark-sage)] hover:text-[var(--isc-sage)] uppercase tracking-widest"
          >
            Deploy_New_Rule()
          </Button>
        </div>
      ) : (
        <div className="space-y-2">
          {rules.map((rule) => {
            const ruleType = RULE_TYPES.find(t => t.value === rule.type);
            const Icon = ruleType?.icon || Filter;
            return (
              <div
                key={rule.id}
                className={cn(
                  "bg-white border rounded-none transition-all flex items-center gap-6 p-4",
                  rule.enabled ? "border-[var(--isc-dark-sage)]/10 hover:border-[var(--isc-sage)]" : "border-[var(--isc-dark-sage)]/5 opacity-50"
                )}
              >
                {/* Priority */}
                <div className="w-10 flex flex-col items-center gap-1 shrink-0 border-r border-[var(--isc-dark-sage)]/5">
                  <span className="text-[8px] font-mono text-[var(--isc-dark-sage)]/20 font-bold uppercase">Prio</span>
                  <span className="text-[11px] font-mono font-bold text-[var(--isc-dark-sage)]/60">P{rule.priority}</span>
                </div>

                {/* Type Icon */}
                <div className={cn("size-8 flex items-center justify-center shrink-0 border rounded-none", ruleType?.bg, ruleType?.border)}>
                  <Icon className={cn("size-4", ruleType?.color)} />
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="text-[13px] font-display font-bold text-[var(--isc-dark-sage)] truncate flex items-center gap-2">
                    {rule.name}
                    {!rule.enabled && <Badge variant="outline" className="text-[8px] rounded-none py-0 px-1 border-[var(--isc-dark-sage)]/10 text-[var(--isc-dark-sage)]/40 font-mono">DISABLED</Badge>}
                  </div>
                  <div className="text-[10px] text-[var(--isc-dark-sage)]/40 truncate font-display font-bold uppercase tracking-tight">{rule.description || "No description provided"}</div>
                </div>

                {/* Stats */}
                <div className="text-right shrink-0 px-4 border-l border-r border-[var(--isc-dark-sage)]/5">
                  <div className="text-[10px] font-mono font-bold text-[var(--isc-dark-sage)]/60">
                    {parseInt(rule.matchCount).toLocaleString()}
                    <span className="text-[8px] text-[var(--isc-dark-sage)]/20 ml-1">MATCHES</span>
                  </div>
                  {rule.lastMatchAt && (
                    <div className="text-[8px] font-mono text-[var(--isc-dark-sage)]/30 uppercase font-bold">
                      {getTimeSince(rule.lastMatchAt)}
                    </div>
                  )}
                </div>

                {/* Conditions Preview */}
                <div className="shrink-0 max-w-[200px] hidden md:block">
                  <div className="bg-[var(--isc-canvas)] px-3 py-1.5 border border-[var(--isc-dark-sage)]/5 rounded-none">
                    <code className="text-[9px] font-mono text-[var(--isc-dark-sage)]/40 truncate block">
                      {(rule.conditions as any).field} {(rule.conditions as any).op} &quot;{(rule.conditions as any).value}&quot;
                    </code>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => toggleRule(rule)}
                    className={cn(
                      "size-8 rounded-none transition-colors",
                      rule.enabled ? "text-[var(--isc-sage)] hover:bg-[var(--isc-sage)]/10" : "text-[var(--isc-dark-sage)]/20 hover:bg-[var(--isc-canvas)]"
                    )}
                  >
                    {rule.enabled ? <ToggleRight className="size-5" /> : <ToggleLeft className="size-5" />}
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => deleteRule(rule.id)}
                    className="size-8 rounded-none text-[var(--isc-dark-sage)]/20 hover:text-red-500 hover:bg-red-50 transition-colors"
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

    </div>
  );
}

function getTimeSince(date: string): string {
  const diff = Date.now() - new Date(date).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "NOW";
  if (mins < 60) return `${mins}M AGO`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}H AGO`;
  const days = Math.floor(hrs / 24);
  return `${days}D AGO`;
}

