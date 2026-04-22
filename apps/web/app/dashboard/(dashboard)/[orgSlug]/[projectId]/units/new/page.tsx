"use client";

import { useState } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Cpu,
  Plus,
  Info,
  Zap,
  AlertTriangle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { UNIT_CATALOG } from "@/lib/unit-catalog";

export default function NewPipelinePage() {
  const router = useRouter();
  const params = useParams<{ orgSlug: string; projectId: string }>();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [selectedUnits, setSelectedUnits] = useState<string[]>([]);
  const [creating, setCreating] = useState(false);
  const [infoUnit, setInfoUnit] = useState<typeof UNIT_CATALOG[number] | null>(null);
  const [error, setError] = useState("");

  async function handleCreate() {
    if (!name.trim()) {
      setError("Pipeline name is required");
      return;
    }

    setCreating(true);
    setError("");

    try {
      const res = await fetch(
        `/api/orgs/${params.orgSlug}/projects/${params.projectId}/pipelines`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: name.trim(),
            graph: {
              nodes: selectedUnits.map((type, i) => ({
                id: `node_${i}_${type}`,
                type: "unit",
                position: { x: 200 + i * 250, y: 200 },
                data: { type, label: "", config: {}, id: `node_${i}_${type}` },
              })),
              edges: selectedUnits.length > 1
                ? selectedUnits.slice(0, -1).map((_, i) => ({
                    id: `edge_${i}`,
                    source: `node_${i}_${selectedUnits[i]}`,
                    target: `node_${i + 1}_${selectedUnits[i + 1]}`,
                    sourceHandle: "default",
                  }))
                : [],
            },
          }),
        }
      );

      const data = await res.json();
      if (data.ok && data.data?.id) {
        router.push(`/dashboard/${params.orgSlug}/${params.projectId}/units/${data.data.id}`);
      } else {
        setError(data.error || "Failed to create pipeline");
      }
    } catch (err) {
      setError("Network error — check your connection");
    } finally {
      setCreating(false);
    }
  }

  function toggleUnit(type: string) {
    setSelectedUnits(prev =>
      prev.includes(type)
        ? prev.filter(t => t !== type)
        : [...prev, type]
    );
  }

  return (
    <div className="w-full space-y-10 pb-20 animate-in fade-in duration-500">
      {/* Header */}
      <section className="space-y-4">
        <Link
          href={`/dashboard/${params.orgSlug}/${params.projectId}/units`}
          className="inline-flex items-center gap-2 text-[10px] font-bold text-[var(--isc-dark-sage)]/40 hover:text-[var(--isc-dark-sage)] uppercase tracking-[0.3em] transition-colors font-display"
        >
          <ArrowLeft className="size-3" />
          Back to Pipelines
        </Link>

        <h1 className="text-4xl font-display font-bold text-[var(--isc-dark-sage)] tracking-tighter">
          Create Pipeline
        </h1>
        <p className="text-sm text-[var(--isc-dark-sage)]/50 font-body max-w-lg">
          Configure a new signal processing pipeline. Select the units you want to include and customize them in the visual builder.
        </p>
      </section>

      {/* Name & Description */}
      <section>
        <Card className="rounded-none border border-[var(--isc-dark-sage)]/10 bg-white shadow-sm overflow-hidden">
          <CardHeader className="pb-4 border-b border-[var(--isc-dark-sage)]/5 bg-[var(--isc-canvas)]/30">
            <CardTitle className="text-[10px] font-display font-bold uppercase tracking-[0.3em] text-[var(--isc-dark-sage)]/60">
              Pipeline_Identity
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6 space-y-6">
            <div className="space-y-2">
              <Label className="text-[10px] font-display font-bold uppercase tracking-[0.2em] text-[var(--isc-dark-sage)]/60">
                Pipeline Name
              </Label>
              <Input
                value={name}
                onChange={e => { setName(e.target.value); setError(""); }}
                placeholder="e.g. webhook-enrichment-pipeline"
                className="h-10 border-[var(--isc-dark-sage)]/10 font-display text-[11px] rounded-none bg-[var(--isc-canvas)]/50 focus:ring-[var(--isc-sage)] focus:border-[var(--isc-sage)]"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-[10px] font-display font-bold uppercase tracking-[0.2em] text-[var(--isc-dark-sage)]/60">
                Description (Optional)
              </Label>
              <Input
                value={description}
                onChange={e => setDescription(e.target.value)}
                placeholder="Brief description of what this pipeline does"
                className="h-10 border-[var(--isc-dark-sage)]/10 font-display text-[11px] rounded-none bg-[var(--isc-canvas)]/50 focus:ring-[var(--isc-sage)] focus:border-[var(--isc-sage)]"
              />
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Unit Selection */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-[10px] font-display font-bold uppercase tracking-[0.3em] text-[var(--isc-dark-sage)]/60">
            Select_Starting_Units
          </h2>
          <Badge variant="outline" className="rounded-none border-[var(--isc-dark-sage)]/10 text-[var(--isc-dark-sage)]/40 text-[9px] uppercase tracking-widest font-bold py-1">
            {selectedUnits.length} selected
          </Badge>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {UNIT_CATALOG.map(unit => {
            const selected = selectedUnits.includes(unit.type);
            const UnitIcon = unit.icon;
            return (
              <div key={unit.type} className="relative group">
                <button
                  onClick={() => toggleUnit(unit.type)}
                  className={`w-full text-left transition-all rounded-none p-4 border ${
                    selected
                      ? "bg-white border-[var(--isc-sage)] shadow-md"
                      : "bg-white/40 border-[var(--isc-dark-sage)]/10 hover:bg-white hover:border-[var(--isc-sage)]/30 hover:shadow-sm"
                  }`}
                  style={{ borderLeftColor: unit.color, borderLeftWidth: selected ? 4 : 1 }}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className="size-10 rounded-none flex items-center justify-center border border-[var(--isc-dark-sage)]/5 shrink-0 transition-all"
                      style={{ backgroundColor: `${unit.color}10`, color: unit.color }}
                    >
                      <UnitIcon size={20} weight="duotone" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="text-[11px] font-display font-bold text-[var(--isc-dark-sage)]">
                          {unit.label}
                        </span>
                      </div>
                      <p className="text-[9px] text-[var(--isc-dark-sage)]/40 font-body leading-relaxed line-clamp-2">
                        {unit.description}
                      </p>
                    </div>
                  </div>
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Error */}
      {error && (
        <div className="flex items-center gap-3 p-3 rounded-none bg-red-50 border border-red-200 animate-in fade-in">
          <AlertTriangle className="size-3.5 text-red-500 shrink-0" />
          <span className="text-[10px] text-red-700 font-display font-bold uppercase tracking-wider">{error}</span>
        </div>
      )}

      {/* Actions */}
      <section className="flex items-center justify-between pt-6 border-t border-[var(--isc-dark-sage)]/5">
        <Link href={`/dashboard/${params.orgSlug}/${params.projectId}/units`}>
          <Button variant="outline" className="h-10 border-[var(--isc-dark-sage)]/10 text-[var(--isc-dark-sage)] font-bold tracking-[0.3em] uppercase text-[10px] px-8 rounded-none">
            Cancel
          </Button>
        </Link>
        <Button
          onClick={handleCreate}
          disabled={creating || !name.trim()}
          className="h-10 bg-[var(--isc-dark-sage)] text-[var(--isc-sage)] font-bold tracking-[0.3em] uppercase text-[10px] px-10 rounded-none shadow-xl disabled:opacity-40"
        >
          {creating ? (
            <span className="flex items-center gap-2">
              <span className="size-3 border-2 border-[var(--isc-sage)]/30 border-t-[var(--isc-sage)] rounded-full animate-spin" />
              Creating...
            </span>
          ) : (
            <>
              <Plus className="mr-2 size-4" />
              Initialize_Pipeline()
            </>
          )}
        </Button>
      </section>

      {/* Unit Info Dialog */}
      <Dialog open={!!infoUnit} onOpenChange={() => setInfoUnit(null)}>
        <DialogContent className="sm:max-w-md bg-white rounded-xl border-none ring-1 ring-[var(--isc-dark-sage)]/10 shadow-2xl">
          <DialogHeader>
            <div className="flex items-center gap-3 mb-2">
              {infoUnit && (
                <div
                  className="size-10 rounded-lg flex items-center justify-center text-lg"
                  style={{ backgroundColor: `${infoUnit.color}15`, color: infoUnit.color }}
                >
                  <infoUnit.icon size={20} weight="duotone" />
                </div>
              )}
              <DialogTitle className="text-base font-display font-bold text-[var(--isc-dark-sage)]">
                {infoUnit?.label} Unit
              </DialogTitle>
            </div>
            <DialogDescription className="text-sm text-[var(--isc-dark-sage)]/60 font-body leading-relaxed">
              {infoUnit?.description}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 pt-4 border-t border-[var(--isc-dark-sage)]/5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-display font-bold text-[var(--isc-dark-sage)]/40 uppercase tracking-widest">Type</span>
              <Badge variant="outline" className="border-[var(--isc-dark-sage)]/10 text-[var(--isc-dark-sage)] font-mono text-[10px]">
                {infoUnit?.type}
              </Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-display font-bold text-[var(--isc-dark-sage)]/40 uppercase tracking-widest">Category</span>
              <span className="text-[11px] font-display text-[var(--isc-dark-sage)]">{infoUnit?.category}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-display font-bold text-[var(--isc-dark-sage)]/40 uppercase tracking-widest">Handles</span>
              <span className="text-[11px] font-display text-[var(--isc-dark-sage)]">
                {infoUnit?.type === "branch" ? "input → true / false / error" : "input → output / error"}
              </span>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
