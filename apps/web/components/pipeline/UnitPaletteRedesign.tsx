"use client";

import { useState } from "react";
import { Info, Search, GripVertical } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

type UnitType = {
  type: string;
  label: string;
  description: string;
  icon: string;
  color: string;
  category: string;
};

const UNIT_TYPES: UnitType[] = [
  { type: "filter", label: "Filter", icon: "⊘", description: "CEL expression gate — drops signals that don't match the condition", color: "#B8C97A", category: "routing" },
  { type: "transform", label: "Transform", icon: "⇄", description: "JSONata transformation applied to signal payloads for reshaping", color: "#7AB8C9", category: "processing" },
  { type: "branch", label: "Branch", icon: "⑂", description: "Conditional routing — splits signal flow based on CEL expressions", color: "#C9A87A", category: "routing" },
  { type: "enrich", label: "Enrich", icon: "⊕", description: "HTTP lookup to merge external data into the signal payload", color: "#A87AC9", category: "processing" },
  { type: "aggregate", label: "Aggregate", icon: "∑", description: "Window-based accumulation with tumbling or sliding windows", color: "#7AC9A8", category: "processing" },
  { type: "dedupe", label: "Dedupe", icon: "◎", description: "Suppress duplicate signals within a configurable time window", color: "#C97A9A", category: "control" },
  { type: "delay", label: "Delay", icon: "⏱", description: "Buffer signals for a configured duration before forwarding", color: "#9AC97A", category: "control" },
  { type: "rate_limit", label: "Rate Limit", icon: "⊙", description: "Control signal throughput with per-window rate limits", color: "#C9C97A", category: "control" },
  { type: "log", label: "Log", icon: "◈", description: "Record signals for debugging, audit trails, and monitoring", color: "#999", category: "observability" },
];

type Props = { onDragStart: (type: string) => void };

export function UnitPaletteRedesign({ onDragStart }: Props) {
  const [search, setSearch] = useState("");
  const [infoUnit, setInfoUnit] = useState<UnitType | null>(null);

  const filtered = search
    ? UNIT_TYPES.filter(u =>
        u.label.toLowerCase().includes(search.toLowerCase()) ||
        u.type.toLowerCase().includes(search.toLowerCase()) ||
        u.category.toLowerCase().includes(search.toLowerCase())
      )
    : UNIT_TYPES;

  const categories = [...new Set(filtered.map(u => u.category))];

  return (
    <>
      <div className="w-52 border-r border-[var(--isc-dark-sage)]/5 bg-white flex flex-col flex-shrink-0">
        {/* Header */}
        <div className="px-3 py-3 border-b border-[var(--isc-dark-sage)]/5">
          <div className="text-[9px] font-display font-bold uppercase tracking-[0.2em] text-[var(--isc-dark-sage)]/40 mb-2">
            Unit_Palette
          </div>
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3 text-[var(--isc-dark-sage)]/30" />
            <Input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search units..."
              className="h-7 pl-8 text-[10px] border-[var(--isc-dark-sage)]/10 rounded-lg bg-[var(--isc-canvas)]/50 font-display"
            />
          </div>
        </div>

        {/* Units List */}
        <div className="flex-1 overflow-auto py-1">
          {categories.map(cat => (
            <div key={cat}>
              <div className="px-3 py-1.5 text-[8px] font-bold text-[var(--isc-dark-sage)]/25 uppercase tracking-[0.25em] font-display">
                {cat}
              </div>
              {filtered
                .filter(u => u.category === cat)
                .map(u => (
                  <div
                    key={u.type}
                    draggable
                    onDragStart={() => onDragStart(u.type)}
                    className="group flex items-center gap-2.5 px-3 py-2 mx-1 rounded-lg cursor-grab hover:bg-[var(--isc-canvas)] active:cursor-grabbing transition-colors relative"
                  >
                    <GripVertical className="size-3 text-[var(--isc-dark-sage)]/10 group-hover:text-[var(--isc-dark-sage)]/30 transition-colors shrink-0" />
                    <div
                      className="size-7 rounded-md flex items-center justify-center text-sm shrink-0"
                      style={{
                        backgroundColor: `${u.color}12`,
                        color: u.color,
                      }}
                    >
                      {u.icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-[11px] font-display font-bold text-[var(--isc-dark-sage)] truncate">
                        {u.label}
                      </div>
                      <div className="text-[8px] text-[var(--isc-dark-sage)]/30 font-body truncate">
                        {u.type}
                      </div>
                    </div>

                    {/* Info hover button */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        e.preventDefault();
                        setInfoUnit(u);
                      }}
                      className="size-5 rounded-md flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-white shrink-0"
                    >
                      <Info className="size-3 text-[var(--isc-dark-sage)]/30" />
                    </button>
                  </div>
                ))}
            </div>
          ))}

          {filtered.length === 0 && (
            <div className="px-3 py-8 text-center">
              <p className="text-[10px] text-[var(--isc-dark-sage)]/30 font-display">
                No matching units
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-3 py-2 border-t border-[var(--isc-dark-sage)]/5 bg-[var(--isc-canvas)]/30">
          <p className="text-[8px] text-[var(--isc-dark-sage)]/30 font-display uppercase tracking-widest">
            Drag to add units
          </p>
        </div>
      </div>

      {/* Unit Info Dialog */}
      <Dialog open={!!infoUnit} onOpenChange={() => setInfoUnit(null)}>
        <DialogContent className="sm:max-w-md bg-white rounded-xl border-none ring-1 ring-[var(--isc-dark-sage)]/10 shadow-2xl">
          <DialogHeader>
            <div className="flex items-center gap-3 mb-2">
              {infoUnit && (
                <div
                  className="size-10 rounded-lg flex items-center justify-center text-lg"
                  style={{
                    backgroundColor: `${infoUnit.color}15`,
                    color: infoUnit.color,
                  }}
                >
                  {infoUnit.icon}
                </div>
              )}
              <div>
                <DialogTitle className="text-base font-display font-bold text-[var(--isc-dark-sage)]">
                  {infoUnit?.label}
                </DialogTitle>
                <Badge
                  variant="outline"
                  className="mt-1 border-[var(--isc-dark-sage)]/10 text-[var(--isc-dark-sage)]/40 text-[8px] uppercase tracking-widest font-bold"
                >
                  {infoUnit?.category}
                </Badge>
              </div>
            </div>
            <DialogDescription className="text-sm text-[var(--isc-dark-sage)]/60 font-body leading-relaxed">
              {infoUnit?.description}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 pt-4 border-t border-[var(--isc-dark-sage)]/5">
            <InfoRow label="Type Identifier" value={infoUnit?.type ?? ""} mono />
            <InfoRow
              label="Handles"
              value={
                infoUnit?.type === "branch"
                  ? "input → true / false / error"
                  : "input → output / error"
              }
            />
            <InfoRow label="Version" value="1.0.0" />
            <InfoRow label="Built-in" value="Yes" />
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

function InfoRow({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-[10px] font-display font-bold text-[var(--isc-dark-sage)]/40 uppercase tracking-widest">
        {label}
      </span>
      <span
        className={`text-[11px] text-[var(--isc-dark-sage)] ${mono ? "font-mono" : "font-display"}`}
      >
        {value}
      </span>
    </div>
  );
}
