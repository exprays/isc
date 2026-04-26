"use client";

import { useState } from "react";
import { useRouter, useParams } from "next/navigation";
import {
  AlertCircle,
  Filter,
  Zap,
  Tag,
  Shuffle,
  Droplets,
  Edit3,
  ChevronRight,
  Database,
  ArrowRight,
  ArrowLeft
} from "lucide-react";
import { Button } from "@/components/ui/button";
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
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator
} from "@/components/ui/breadcrumb";
import Link from "next/link";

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

export default function CreateRulePage() {
  const router = useRouter();
  const params = useParams() as { orgSlug: string; projectId: string };
  const { orgSlug, projectId } = params;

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
      case "drop": action = { drop: true }; break;
      case "sample": action = { rate: parseFloat(actionValue) || 0.5 }; break;
      case "tag": action = { tags: actionValue.split(",").map(t => t.trim()) }; break;
      case "route": action = { destination: actionValue }; break;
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
      router.push(`/dashboard/${orgSlug}/${projectId}/signals`);
    } else {
      setError(data.error || "Failed to create rule");
      setSaving(false);
    }
  }

  return (
    <div className="max-w-7xl mx-auto space-y-8 animate-in fade-in duration-500 px-4 md:px-0 pb-20 pt-8">
      {/* Breadcrumbs */}
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink render={<Link href="/dashboard" className="text-xs uppercase tracking-widest font-bold" />}>
              Dashboard
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbLink render={<Link href={`/dashboard/${orgSlug}`} className="text-xs uppercase tracking-widest font-bold" />}>
              {orgSlug}
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbLink render={<Link href={`/dashboard/${orgSlug}/${projectId}`} className="text-xs uppercase tracking-widest font-bold" />}>
              Project
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbLink render={<Link href={`/dashboard/${orgSlug}/${projectId}/signals`} className="text-xs uppercase tracking-widest font-bold" />}>
              Signals
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage className="text-xs uppercase tracking-widest font-bold text-[var(--isc-dark-sage)]">New Rule</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      {/* Header */}
      <div className="flex flex-col gap-2">
        <Link href={`/dashboard/${orgSlug}/${projectId}/signals`} className="inline-flex items-center gap-2 text-sm text-[var(--isc-dark-sage)]/60 hover:text-[var(--isc-dark-sage)] font-bold transition-colors w-fit">
          <ArrowLeft className="size-4" />
          Back to Signals
        </Link>
        <div className="flex items-center gap-3 mt-4">
          <Filter className="size-8 text-[var(--isc-dark-sage)]" />
          <h1 className="text-3xl font-display font-bold text-[var(--isc-dark-sage)] tracking-tighter">
            Create Signal Rule
          </h1>
        </div>
        <p className="text-[var(--isc-dark-sage)]/60 font-body text-base max-w-xl font-medium mt-1">
          Define a new rule to process incoming signals. Rules are executed in order of priority.
        </p>
      </div>

      {/* Form */}
      <form onSubmit={handleCreate} className="grid grid-cols-1 md:grid-cols-12 gap-6">

        {/* Bento Cell: Basic Info */}
        <div className="md:col-span-8 bg-white border border-[var(--isc-dark-sage)]/10 p-6 shadow-sm rounded-none">
          <div className="space-y-6">
            <div className="flex items-center justify-between border-b border-[var(--isc-dark-sage)]/10 pb-4">
              <div className="flex items-center gap-2">
                <Database className="size-4 text-[var(--isc-dark-sage)]/50" />
                <span className="text-sm font-display font-bold uppercase tracking-[0.2em] text-[var(--isc-dark-sage)]/70">Core_Definition</span>
              </div>
              <span className="text-xs text-[var(--isc-near-black)]/40 font-bold uppercase tracking-[0.2em]">Identity_Registration</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label className="text-xs uppercase font-bold text-[var(--isc-near-black)]/80 tracking-[0.2em] ml-1">NAME</Label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Drop_Debug"
                  required
                  className="rounded-none border-[var(--isc-dark-sage)]/20 bg-[var(--isc-canvas)]/30 h-11 text-sm font-bold focus-visible:ring-[var(--isc-sage)]"
                />
                <p className="text-xs text-[var(--isc-near-black)]/50 font-medium tracking-tight ml-1">Unique identifier for this logic in the registry.</p>
              </div>
              <div className="space-y-2">
                <Label className="text-xs uppercase font-bold text-[var(--isc-near-black)]/80 tracking-[0.2em] ml-1">DESCRIPTION</Label>
                <Input
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Provide context..."
                  className="rounded-none border-[var(--isc-dark-sage)]/20 bg-[var(--isc-canvas)]/30 h-11 text-sm font-bold focus-visible:ring-[var(--isc-sage)]"
                />
                <p className="text-xs text-[var(--isc-near-black)]/50 font-medium tracking-tight ml-1">Internal documentation for your team.</p>
              </div>
            </div>
          </div>
        </div>

        {/* Bento Cell: Priority */}
        <div className="md:col-span-4 bg-white border border-[var(--isc-dark-sage)]/10 p-6 shadow-sm rounded-none">
          <div className="space-y-6">
            <div className="flex items-center justify-between border-b border-[var(--isc-dark-sage)]/10 pb-4">
              <div className="flex items-center gap-2">
                <Shuffle className="size-4 text-[var(--isc-dark-sage)]/50" />
                <span className="text-sm font-display font-bold uppercase tracking-[0.2em] text-[var(--isc-near-black)]/70">Execution</span>
              </div>
              <span className="text-xs text-[var(--isc-near-black)]/40 font-bold uppercase tracking-[0.2em]">Sequence</span>
            </div>
            <div className="space-y-2">
              <Label className="text-xs uppercase font-bold text-[var(--isc-near-black)]/80 tracking-[0.2em] ml-1">PRIORITY</Label>
              <Input
                type="number"
                min={1}
                max={1000}
                value={priority}
                onChange={(e) => setPriority(parseInt(e.target.value))}
                className="rounded-none border-[var(--isc-dark-sage)]/20 bg-[var(--isc-canvas)]/30 h-11 text-base font-bold font-mono focus-visible:ring-[var(--isc-sage)]"
              />
              <p className="text-xs text-[var(--isc-near-black)]/50 font-medium tracking-tight ml-1">Lower values (e.g. 10) run before higher ones.</p>
            </div>
          </div>
        </div>

        {/* Bento Cell: Type Selector */}
        <div className="md:col-span-12 bg-white border border-[var(--isc-dark-sage)]/10 p-6 shadow-sm rounded-none">
          <div className="flex items-center justify-between border-b border-[var(--isc-dark-sage)]/10 pb-4 mb-6">
            <div className="flex items-center gap-2">
              <Zap className="size-4 text-[var(--isc-near-black)]/50" />
              <span className="text-sm font-display font-bold uppercase tracking-[0.2em] text-[var(--isc-near-black)]/70">Action_Strategy</span>
            </div>
            <span className="text-xs text-[var(--isc-near-black)]/40 font-bold uppercase tracking-[0.2em]">Behavior_on_match</span>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            {RULE_TYPES.map((rt) => {
              const Icon = rt.icon;
              const isActive = type === rt.value;
              return (
                <button
                  key={rt.value}
                  type="button"
                  onClick={() => setType(rt.value)}
                  className={cn(
                    "flex flex-col items-center gap-3 p-4 border-2 transition-all rounded-none text-center",
                    isActive
                      ? cn("bg-[var(--isc-sage)]/20 border-[var(--isc-sage)] text-[var(--isc-near-black)] shadow-sm")
                      : "bg-[var(--isc-canvas)]/30 border-[var(--isc-dark-sage)]/10 text-[var(--isc-near-black)]/60 hover:border-[var(--isc-sage)]/50 hover:bg-[var(--isc-sage)]/5"
                  )}
                >
                  <Icon className={cn("size-6", isActive ? "text-[var(--isc-near-black)]" : "text-current")} />
                  <div className="text-sm font-display font-bold uppercase tracking-[0.2em]">{rt.label}</div>
                  <div className={cn("text-xs font-medium tracking-tight", isActive ? "opacity-90" : "opacity-60")}>
                    {rt.description}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Bento Cell: Condition */}
        <div className="md:col-span-12 lg:col-span-8 bg-white border border-[var(--isc-dark-sage)]/10 p-6 shadow-sm rounded-none">
          <div className="flex items-center justify-between border-b border-[var(--isc-dark-sage)]/10 pb-4 mb-6">
            <div className="flex items-center gap-2">
              <Filter className="size-4 text-[var(--isc-near-black)]/50" />
              <span className="text-sm font-display font-bold uppercase tracking-[0.2em] text-[var(--isc-near-black)]/70">Match_Condition</span>
            </div>
            <span className="text-xs text-[var(--isc-near-black)]/40 font-bold uppercase tracking-[0.2em]">Filter_Criteria</span>
          </div>
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="w-full sm:w-[280px] shrink-0 space-y-2">
              <Label className="text-xs uppercase font-bold text-[var(--isc-near-black)]/80 tracking-[0.2em] ml-1">FIELD</Label>
              <Select value={field} onValueChange={(val) => val && setField(val)}>
                <SelectTrigger className="rounded-none border-[var(--isc-dark-sage)]/20 bg-[var(--isc-canvas)]/30 h-11 text-sm font-bold uppercase tracking-[0.1em] focus:ring-[var(--isc-sage)]">
                  <SelectValue placeholder="Field" />
                </SelectTrigger>
                <SelectContent className="rounded-none border-[var(--isc-dark-sage)]/20">
                  {CONDITION_FIELDS.map((f) => <SelectItem key={f} value={f} className="text-sm uppercase font-bold">{f}</SelectItem>)}
                </SelectContent>
              </Select>
              <p className="text-xs text-[var(--isc-near-black)]/50 font-medium ml-1">Payload Attribute</p>
            </div>
            <div className="w-full sm:w-[240px] shrink-0 space-y-2">
              <Label className="text-xs uppercase font-bold text-[var(--isc-near-black)]/80 tracking-[0.2em] ml-1">OPERATOR</Label>
              <Select value={op} onValueChange={(val) => val && setOp(val)}>
                <SelectTrigger className="rounded-none border-[var(--isc-dark-sage)]/20 bg-[var(--isc-canvas)]/30 h-11 text-sm font-bold uppercase tracking-[0.1em] focus:ring-[var(--isc-sage)]">
                  <SelectValue placeholder="Op" />
                </SelectTrigger>
                <SelectContent className="rounded-none border-[var(--isc-dark-sage)]/20">
                  {CONDITION_OPS.map((o) => <SelectItem key={o.value} value={o.value} className="text-sm uppercase font-bold tracking-[0.1em]">{o.label}</SelectItem>)}
                </SelectContent>
              </Select>
              <p className="text-xs text-[var(--isc-near-black)]/50 font-medium ml-1">Comparison</p>
            </div>
            <div className="flex-1 space-y-2 min-w-0">
              <Label className="text-xs uppercase font-bold text-[var(--isc-near-black)]/80 tracking-[0.2em] ml-1">VALUE</Label>
              <Input
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder="Match value..."
                required
                className="rounded-none border-[var(--isc-dark-sage)]/20 bg-[var(--isc-canvas)]/30 h-11 text-sm font-bold focus-visible:ring-[var(--isc-sage)]"
              />
              <p className="text-xs text-[var(--isc-near-black)]/50 font-medium ml-1">Target Value</p>
            </div>
          </div>
        </div>

        {/* Bento Cell: Action Input */}
        <div className="md:col-span-12 lg:col-span-4 bg-white border border-[var(--isc-dark-sage)]/10 p-6 shadow-sm rounded-none">
          <div className="flex items-center justify-between border-b border-[var(--isc-dark-sage)]/10 pb-4 mb-6">
            <div className="flex items-center gap-2">
              <ChevronRight className="size-4 text-[var(--isc-near-black)]/50" />
              <span className="text-sm font-display font-bold uppercase tracking-[0.2em] text-[var(--isc-near-black)]/70">Parameter</span>
            </div>
            <span className="text-xs text-[var(--isc-near-black)]/40 font-bold uppercase tracking-[0.2em]">Config</span>
          </div>
          <div className="space-y-2 mt-2">
            <Label className="text-xs uppercase font-bold text-[var(--isc-near-black)]/80 tracking-[0.2em] ml-1">ACTION_CONFIG</Label>
            {type === "drop" ? (
              <div className="h-11 flex items-center justify-center px-4 bg-[var(--isc-canvas)]/20 border-2 border-dashed border-[var(--isc-dark-sage)]/20 text-sm font-bold text-[var(--isc-near-black)]/40 uppercase tracking-[0.2em] rounded-none">
                DROP_ACTIVE
              </div>
            ) : (
              <Input
                value={actionValue}
                onChange={(e) => setActionValue(e.target.value)}
                placeholder="Action parameter..."
                required
                className="rounded-none border-[var(--isc-dark-sage)]/20 bg-[var(--isc-canvas)]/30 h-11 text-sm font-bold focus-visible:ring-[var(--isc-sage)]"
              />
            )}
            <p className="text-xs text-[var(--isc-near-black)]/50 font-medium tracking-tight ml-1">Configuration for the strategy.</p>
          </div>
        </div>

        {/* Footer */}
        <div className="md:col-span-12 flex items-center justify-between pt-6 border-t border-[var(--isc-dark-sage)]/10 mt-4">
          <div className="flex items-center gap-2 text-red-500">
            {error && (
              <>
                <AlertCircle className="size-4" />
                <span className="text-sm font-bold tracking-tight">{error}</span>
              </>
            )}
          </div>
          <div className="flex items-center gap-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push(`/dashboard/${orgSlug}/${projectId}/signals`)}
              className="rounded-none h-11 border-[var(--isc-dark-sage)]/20 text-[var(--isc-dark-sage)]/80 text-sm font-bold uppercase tracking-[0.2em] px-8"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={saving}
              className="rounded-none h-11 bg-[var(--isc-dark-sage)] text-[var(--isc-sage)] text-sm font-bold uppercase tracking-[0.2em] px-10 hover:opacity-90"
            >
              {saving ? "Deploying..." : "Deploy_Rule()"}
            </Button>
          </div>
        </div>

      </form>
    </div>
  );
}
