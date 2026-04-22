"use client";

import { useState, useEffect } from "react";
import { X, Info, Save, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

const UNIT_SCHEMAS: Record<
  string,
  Array<{
    name: string;
    label: string;
    type: string;
    placeholder?: string;
    description?: string;
    options?: string[];
    required?: boolean;
  }>
> = {
  filter: [
    {
      name: "expression",
      label: "CEL Expression",
      type: "code",
      placeholder: `signal.source == "github.webhook"`,
      description: "Boolean CEL expression. The 'signal' variable represents the current signal object.",
      required: true,
    },
    { name: "timeout_ms", label: "Timeout (ms)", type: "number", placeholder: "5000" },
  ],
  transform: [
    {
      name: "expression",
      label: "JSONata Expression",
      type: "code",
      placeholder: `{ "id": id, "data": payload }`,
      description: "JSONata transformation applied to the signal. Output replaces the signal payload.",
      required: true,
    },
    { name: "timeout_ms", label: "Timeout (ms)", type: "number", placeholder: "5000" },
  ],
  branch: [
    {
      name: "condition",
      label: "Condition (CEL)",
      type: "code",
      placeholder: `signal.type == "push"`,
      description: "CEL expression. true → true handle, false → false handle.",
      required: true,
    },
  ],
  enrich: [
    { name: "url", label: "Lookup URL", type: "string", placeholder: "https://api.example.com/lookup", required: true },
    { name: "method", label: "HTTP Method", type: "select", options: ["GET", "POST"] },
    { name: "merge_key", label: "Merge Key", type: "string", placeholder: "enrichment" },
    { name: "timeout_ms", label: "Timeout (ms)", type: "number", placeholder: "3000" },
    { name: "headers", label: "Custom Headers (JSON)", type: "code", placeholder: `{"Authorization": "Bearer ..."}` },
  ],
  aggregate: [
    { name: "window_type", label: "Window Type", type: "select", options: ["tumbling", "sliding"], required: true },
    { name: "window_seconds", label: "Window Duration (s)", type: "number", placeholder: "60", required: true },
    { name: "group_by", label: "Group By Field", type: "string", placeholder: "source" },
    { name: "accumulate", label: "Accumulation", type: "select", options: ["count", "sum", "collect"] },
    { name: "sum_field", label: "Sum Field Path", type: "string", placeholder: "payload.amount" },
  ],
  dedupe: [
    { name: "key", label: "Dedupe Key Field", type: "string", placeholder: "id", required: true },
    { name: "window_seconds", label: "Window Duration (s)", type: "number", placeholder: "300", required: true },
  ],
  delay: [
    { name: "delay_ms", label: "Delay Duration (ms)", type: "number", placeholder: "1000", required: true },
  ],
  rate_limit: [
    { name: "max_per_window", label: "Max per Window", type: "number", placeholder: "100", required: true },
    { name: "window_seconds", label: "Window Duration (s)", type: "number", placeholder: "60", required: true },
    { name: "key", label: "Group By Field", type: "string", placeholder: "source" },
  ],
  log: [
    { name: "level", label: "Log Level", type: "select", options: ["info", "warn", "error"] },
    { name: "message", label: "Message Prefix", type: "string", placeholder: "pipeline log" },
  ],
};

const unitColors: Record<string, string> = {
  filter: "#B8C97A",
  transform: "#7AB8C9",
  branch: "#C9A87A",
  enrich: "#A87AC9",
  aggregate: "#7AC9A8",
  dedupe: "#C97A9A",
  delay: "#9AC97A",
  rate_limit: "#C9C97A",
  log: "#999",
};

type Props = {
  node: { id: string; type: string; data: Record<string, unknown> } | null;
  onChange: (nodeId: string, data: Record<string, unknown>) => void;
  onClose: () => void;
};

export function UnitConfigPanelRedesign({ node, onChange, onClose }: Props) {
  const [config, setConfig] = useState<Record<string, string>>({});
  const [label, setLabel] = useState("");
  const [fieldInfo, setFieldInfo] = useState<string | null>(null);

  useEffect(() => {
    if (!node) return;
    const nodeConfig = (node.data.config as Record<string, string>) ?? {};
    setConfig(nodeConfig);
    setLabel((node.data.label as string) ?? "");
  }, [node?.id]);

  if (!node) return null;

  const unitType = (node.data.type as string) ?? node.type;
  const schema = UNIT_SCHEMAS[unitType] ?? [];
  const color = unitColors[unitType] ?? "#999";

  function save() {
    onChange(node!.id, { ...node!.data, config, label });
  }

  function reset() {
    setConfig({});
    setLabel("");
  }

  return (
    <>
      <div className="w-72 border-l border-[var(--isc-dark-sage)]/5 bg-white flex flex-col flex-shrink-0">
        {/* Header */}
        <div className="px-4 py-3 border-b border-[var(--isc-dark-sage)]/5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div
              className="size-2.5 rounded-full"
              style={{ backgroundColor: color }}
            />
            <span className="text-[11px] font-display font-bold text-[var(--isc-dark-sage)] uppercase tracking-wider">
              {unitType}_config
            </span>
          </div>
          <button
            onClick={onClose}
            className="size-6 rounded-md flex items-center justify-center hover:bg-[var(--isc-canvas)] transition-colors"
          >
            <X className="size-3.5 text-[var(--isc-dark-sage)]/40" />
          </button>
        </div>

        {/* Form */}
        <div className="flex-1 overflow-auto p-4 space-y-4">
          {/* Node Label */}
          <div className="space-y-1.5">
            <Label className="text-[9px] font-display font-bold uppercase tracking-[0.2em] text-[var(--isc-dark-sage)]/40">
              Node Label
            </Label>
            <Input
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="e.g. filter_webhooks"
              className="h-9 border-[var(--isc-dark-sage)]/10 font-display text-[11px] rounded-lg bg-[var(--isc-canvas)]/50"
            />
          </div>

          <div className="h-px bg-[var(--isc-dark-sage)]/5" />

          {/* Config Fields */}
          {schema.map((field) => (
            <div key={field.name} className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label className="text-[9px] font-display font-bold uppercase tracking-[0.2em] text-[var(--isc-dark-sage)]/40 flex items-center gap-1">
                  {field.label}
                  {field.required && (
                    <span className="text-[var(--isc-alert)]">*</span>
                  )}
                </Label>
                {field.description && (
                  <button
                    onClick={() => setFieldInfo(field.description!)}
                    className="size-4 rounded-full flex items-center justify-center hover:bg-[var(--isc-canvas)] transition-colors"
                  >
                    <Info className="size-2.5 text-[var(--isc-dark-sage)]/20" />
                  </button>
                )}
              </div>

              {field.type === "select" ? (
                <Select
                  value={config[field.name] ?? ""}
                  onValueChange={(val) =>
                    setConfig((c) => ({ ...c, [field.name]: val ?? "" }))
                  }
                >
                  <SelectTrigger className="h-9 border-[var(--isc-dark-sage)]/10 font-display text-[11px] rounded-lg bg-[var(--isc-canvas)]/50">
                    <SelectValue placeholder="Select..." />
                  </SelectTrigger>
                  <SelectContent className="font-display text-[11px]">
                    {field.options?.map((o) => (
                      <SelectItem key={o} value={o}>
                        {o}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : field.type === "code" ? (
                <textarea
                  value={config[field.name] ?? ""}
                  onChange={(e) =>
                    setConfig((c) => ({ ...c, [field.name]: e.target.value }))
                  }
                  placeholder={field.placeholder}
                  rows={4}
                  className="w-full p-2.5 border border-[var(--isc-dark-sage)]/10 rounded-lg bg-[var(--isc-canvas)]/50 font-mono text-[10px] leading-relaxed resize-vertical outline-none focus:ring-1 focus:ring-[var(--isc-sage)] focus:border-[var(--isc-sage)] text-[var(--isc-dark-sage)]"
                />
              ) : (
                <Input
                  type={field.type === "number" ? "number" : "text"}
                  value={config[field.name] ?? ""}
                  onChange={(e) =>
                    setConfig((c) => ({ ...c, [field.name]: e.target.value }))
                  }
                  placeholder={field.placeholder}
                  className="h-9 border-[var(--isc-dark-sage)]/10 font-display text-[11px] rounded-lg bg-[var(--isc-canvas)]/50"
                />
              )}
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-[var(--isc-dark-sage)]/5 space-y-2">
          <Button
            onClick={save}
            className="w-full h-9 bg-[var(--isc-dark-sage)] text-[var(--isc-sage)] font-bold tracking-widest uppercase text-[9px] rounded-lg"
          >
            <Save className="mr-1.5 size-3" />
            Apply_Config()
          </Button>
          <Button
            onClick={reset}
            variant="outline"
            className="w-full h-8 border-[var(--isc-dark-sage)]/10 text-[var(--isc-dark-sage)]/40 font-bold tracking-widest uppercase text-[8px] rounded-lg"
          >
            <RotateCcw className="mr-1.5 size-2.5" />
            Reset
          </Button>
        </div>
      </div>

      {/* Field Info Dialog */}
      <Dialog open={!!fieldInfo} onOpenChange={() => setFieldInfo(null)}>
        <DialogContent className="sm:max-w-sm bg-white rounded-xl border-none ring-1 ring-[var(--isc-dark-sage)]/10 shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-sm font-display font-bold text-[var(--isc-dark-sage)] flex items-center gap-2">
              <Info className="size-4 text-[var(--isc-sage)]" />
              Field Information
            </DialogTitle>
            <DialogDescription className="text-sm text-[var(--isc-dark-sage)]/60 font-body leading-relaxed pt-2">
              {fieldInfo}
            </DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    </>
  );
}
