"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Settings,
  Save,
  Trash2,
  Shield,
  Clock,
  Zap,
  AlertTriangle,
  Info,
  Archive,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

export default function PipelineSettingsPage() {
  const params = useParams<{ orgSlug: string; projectId: string; pipelineId: string }>();
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const [archiveInfo, setArchiveInfo] = useState(false);

  return (
    <div className="-m-8 p-10 min-h-screen bg-white animate-in fade-in duration-500 flex flex-col space-y-8">
      {/* Header */}
      <section className="space-y-3">
        <Link
          href={`/dashboard/${params.orgSlug}/${params.projectId}/units/${params.pipelineId}`}
          className="inline-flex items-center gap-2 text-[10px] font-bold text-[var(--isc-dark-sage)]/40 hover:text-[var(--isc-dark-sage)] uppercase tracking-[0.3em] transition-colors font-display"
        >
          <ArrowLeft className="size-3" />
          Back to Builder
        </Link>

        <h1 className="text-3xl font-display font-bold text-[var(--isc-dark-sage)] tracking-tighter">
          Pipeline Settings
        </h1>
        <p className="text-sm text-[var(--isc-dark-sage)]/50 font-body">
          Configure pipeline behavior, execution parameters, and lifecycle management.
        </p>
      </section>

      {/* General Settings */}
      <Card className="rounded-none border border-[var(--isc-dark-sage)]/10 bg-white shadow-sm overflow-hidden">
        <CardHeader className="pb-4 border-b border-[var(--isc-dark-sage)]/5 bg-[var(--isc-canvas)]/30">
          <CardTitle className="text-[10px] font-display font-bold uppercase tracking-[0.3em] text-[var(--isc-dark-sage)]/60 flex items-center gap-2">
            <Settings className="size-3.5" />
            General_Configuration
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6 space-y-5">
          <div className="space-y-2">
            <Label className="text-[10px] font-display font-bold uppercase tracking-[0.2em] text-[var(--isc-dark-sage)]/60">
              Pipeline Name
            </Label>
            <Input
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Pipeline name"
              className="h-10 border-[var(--isc-dark-sage)]/10 font-display text-[11px] rounded-none bg-[var(--isc-canvas)]/50 focus:ring-[var(--isc-sage)] focus:border-[var(--isc-sage)]"
            />
          </div>
        </CardContent>
      </Card>

      {/* Execution Settings */}
      <Card className="rounded-none border border-[var(--isc-dark-sage)]/10 bg-white shadow-sm overflow-hidden">
        <CardHeader className="pb-4 border-b border-[var(--isc-dark-sage)]/5 bg-[var(--isc-canvas)]/30">
          <div className="flex items-center justify-between">
            <CardTitle className="text-[10px] font-display font-bold uppercase tracking-[0.3em] text-[var(--isc-dark-sage)]/60 flex items-center gap-2">
              <Zap className="size-3.5" />
              Runtime_Parameters
            </CardTitle>
            <button
              onClick={() => setArchiveInfo(true)}
              className="size-5 rounded-none flex items-center justify-center hover:bg-[var(--isc-canvas)] transition-colors border border-[var(--isc-dark-sage)]/5"
            >
              <Info className="size-3 text-[var(--isc-dark-sage)]/30" />
            </button>
          </div>
        </CardHeader>
        <CardContent className="p-6 space-y-5">
          <SettingRow
            label="Execution Timeout"
            description="Maximum time allowed for full pipeline execution per signal"
            value="30s"
          />
          <SettingRow
            label="Max Retries"
            description="Number of times to retry failed unit execution"
            value="3"
          />
          <SettingRow
            label="Error Handling"
            description="How to handle errors in individual units"
            value="Continue"
          />
          <SettingRow
            label="Concurrency"
            description="Maximum parallel executions for this pipeline"
            value="10"
          />
        </CardContent>
      </Card>

      {/* Safety & Monitoring */}
      <Card className="rounded-none border border-[var(--isc-dark-sage)]/10 bg-white shadow-sm overflow-hidden">
        <CardHeader className="pb-4 border-b border-[var(--isc-dark-sage)]/5 bg-[var(--isc-canvas)]/30">
          <CardTitle className="text-[10px] font-display font-bold uppercase tracking-[0.3em] text-[var(--isc-dark-sage)]/60 flex items-center gap-2">
            <Shield className="size-3.5" />
            Safety_&_Observability
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6 space-y-5">
          <SettingRow
            label="Shadow Mode Default"
            description="New deployments start in shadow mode by default"
            value="Off"
          />
          <SettingRow
            label="Alert on Failure"
            description="Send notifications when pipeline runs fail"
            value="Enabled"
          />
          <SettingRow
            label="Run History Retention"
            description="How long to keep pipeline run records"
            value="30 days"
          />
        </CardContent>
      </Card>

      {/* Danger Zone */}
      <Card className="rounded-none border border-red-200 bg-white shadow-sm overflow-hidden">
        <CardHeader className="pb-4 border-b border-red-50 bg-red-50/30">
          <CardTitle className="text-[10px] font-display font-bold uppercase tracking-[0.3em] text-red-500/70 flex items-center gap-2">
            <AlertTriangle className="size-3.5" />
            Destructive_Actions
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-[11px] font-display font-bold text-[var(--isc-dark-sage)] uppercase tracking-widest">Archive Pipeline</h4>
              <p className="text-[9px] text-[var(--isc-dark-sage)]/40 font-body mt-0.5">
                Stop all processing and archive this pipeline.
              </p>
            </div>
            <Button variant="outline" className="h-9 border-amber-200 text-amber-700 font-bold tracking-[0.2em] uppercase text-[9px] rounded-none hover:bg-amber-50">
              <Archive className="mr-2 size-3" />
              Archive
            </Button>
          </div>

          <div className="h-px bg-red-50" />

          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-[11px] font-display font-bold text-red-600 uppercase tracking-widest">Delete Pipeline</h4>
              <p className="text-[9px] text-[var(--isc-dark-sage)]/40 font-body mt-0.5">
                Permanently delete this pipeline and all its history.
              </p>
            </div>
            <Button
              onClick={() => setDeleteConfirm(true)}
              variant="outline"
              className="h-9 border-red-200 text-red-600 font-bold tracking-[0.2em] uppercase text-[9px] rounded-none hover:bg-red-50"
            >
              <Trash2 className="mr-2 size-3" />
              Delete
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteConfirm} onOpenChange={setDeleteConfirm}>
        <DialogContent className="sm:max-w-sm bg-white rounded-xl border-none ring-1 ring-red-200 shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-base font-display font-bold text-[var(--isc-dark-sage)] flex items-center gap-2">
              <AlertTriangle className="size-4 text-red-500" />
              Delete Pipeline
            </DialogTitle>
            <DialogDescription className="text-sm text-[var(--isc-dark-sage)]/60 font-body leading-relaxed">
              This action is <strong>irreversible</strong>. All pipeline configuration, version history, and run logs will be permanently deleted.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2 pt-4">
            <Button
              variant="outline"
              onClick={() => setDeleteConfirm(false)}
              className="h-9 border-[var(--isc-dark-sage)]/10 text-[var(--isc-dark-sage)] font-bold tracking-widest uppercase text-[9px] rounded-lg"
            >
              Cancel
            </Button>
            <Button className="h-9 bg-red-600 text-white font-bold tracking-widest uppercase text-[9px] rounded-lg hover:bg-red-700">
              <Trash2 className="mr-1.5 size-3" />
              Permanently Delete
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Execution Info Dialog */}
      <Dialog open={archiveInfo} onOpenChange={setArchiveInfo}>
        <DialogContent className="sm:max-w-md bg-white rounded-xl border-none ring-1 ring-[var(--isc-dark-sage)]/10 shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-sm font-display font-bold text-[var(--isc-dark-sage)] flex items-center gap-2">
              <Info className="size-4 text-[var(--isc-sage)]" />
              Execution Settings
            </DialogTitle>
            <DialogDescription className="text-sm text-[var(--isc-dark-sage)]/60 font-body leading-relaxed pt-2">
              Execution settings control how the pipeline engine processes signals through this pipeline's DAG.
              Changes take effect on the next deployment — currently running executions are not affected.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 pt-4 border-t border-[var(--isc-dark-sage)]/5">
            <InfoRow label="Engine" value="ISC Pipeline Engine v0.1" />
            <InfoRow label="DAG Traversal" value="Topological order" />
            <InfoRow label="Error Propagation" value="Per-node isolation" />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function SettingRow({ label, description, value }: {
  label: string; description: string; value: string;
}) {
  return (
    <div className="flex items-center justify-between gap-4 pb-4 border-b border-[var(--isc-dark-sage)]/5 last:border-0 last:pb-0">
      <div className="flex-1">
        <h4 className="text-[10px] font-display font-bold text-[var(--isc-dark-sage)] uppercase tracking-wider">{label}</h4>
        <p className="text-[9px] text-[var(--isc-dark-sage)]/40 font-body mt-0.5">{description}</p>
      </div>
      <Badge variant="outline" className="rounded-none border-[var(--isc-dark-sage)]/10 text-[var(--isc-dark-sage)] font-mono text-[9px] font-bold px-2 py-0.5 shrink-0">
        {value}
      </Badge>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-[10px] font-display font-bold text-[var(--isc-dark-sage)]/40 uppercase tracking-widest">{label}</span>
      <span className="text-[11px] font-display text-[var(--isc-dark-sage)]">{value}</span>
    </div>
  );
}
