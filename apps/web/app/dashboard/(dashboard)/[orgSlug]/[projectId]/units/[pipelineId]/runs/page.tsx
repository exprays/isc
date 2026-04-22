"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  Clock,
  Play,
  Pause,
  RefreshCw,
  Eye,
  Filter,
  BarChart3,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

type Run = {
  id: string;
  signal_id: string;
  status: string;
  started_at: string;
  finished_at: string | null;
  duration_ms: number | null;
  error: string | null;
  shadow: boolean;
};

export default function PipelineRunsPage() {
  const params = useParams<{ orgSlug: string; projectId: string; pipelineId: string }>();
  const [runs, setRuns] = useState<Run[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "success" | "failed" | "shadow">("all");

  useEffect(() => {
    loadRuns();
  }, []);

  async function loadRuns() {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/orgs/${params.orgSlug}/projects/${params.projectId}/pipelines/${params.pipelineId}/runs`
      );
      const data = await res.json();
      setRuns(data.data ?? []);
    } catch {
      setRuns([]);
    } finally {
      setLoading(false);
    }
  }

  const filtered = runs.filter(r => {
    if (filter === "success") return r.status === "SUCCESS";
    if (filter === "failed") return r.status === "FAILED";
    if (filter === "shadow") return r.shadow;
    return true;
  });

  const successCount = runs.filter(r => r.status === "SUCCESS").length;
  const failedCount = runs.filter(r => r.status === "FAILED").length;
  const shadowCount = runs.filter(r => r.shadow).length;
  const avgDuration = runs.filter(r => r.duration_ms).length > 0
    ? Math.round(runs.filter(r => r.duration_ms).reduce((s, r) => s + (r.duration_ms ?? 0), 0) / runs.filter(r => r.duration_ms).length)
    : 0;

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

        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-display font-bold text-[var(--isc-dark-sage)] tracking-tighter">
              Pipeline Runs
            </h1>
            <p className="text-sm text-[var(--isc-dark-sage)]/50 font-body mt-1">
              Execution history and performance metrics for this pipeline.
            </p>
          </div>
          <Button
            onClick={loadRuns}
            variant="outline"
            className="h-9 border-[var(--isc-dark-sage)]/10 text-[var(--isc-dark-sage)] font-bold tracking-[0.2em] uppercase text-[9px] px-6 rounded-none bg-white"
          >
            <RefreshCw className={`mr-2 size-3 ${loading ? "animate-spin" : ""}`} />
            Refresh_Log
          </Button>
        </div>
      </section>

      {/* Metrics */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <MiniMetric label="Total Runs" value={runs.length.toString()} icon={<BarChart3 className="size-3.5" />} />
        <MiniMetric label="Success" value={successCount.toString()} icon={<CheckCircle2 className="size-3.5 text-green-500" />} highlight="green" />
        <MiniMetric label="Failed" value={failedCount.toString()} icon={<XCircle className="size-3.5 text-red-500" />} highlight="red" />
        <MiniMetric label="Avg Duration" value={`${avgDuration}ms`} icon={<Clock className="size-3.5" />} />
      </section>

      {/* Filter Tabs */}
      <div className="flex items-center gap-1.5 p-1 bg-[var(--isc-canvas)]/50 border border-[var(--isc-dark-sage)]/10 w-fit">
        {(["all", "success", "failed", "shadow"] as const).map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-1.5 text-[9px] font-display font-bold uppercase tracking-[0.2em] transition-all ${
              filter === f
                ? "bg-[var(--isc-sage)] text-[var(--isc-dark-sage)] shadow-sm"
                : "text-[var(--isc-dark-sage)]/40 hover:text-[var(--isc-dark-sage)]"
            }`}
          >
            {f === "all" ? `All_Runs` : f.toUpperCase()}
          </button>
        ))}
      </div>

      {/* Runs List */}
      <Card className="rounded-none border border-[var(--isc-dark-sage)]/10 bg-white/60 shadow-sm overflow-hidden">
        <CardContent className="p-0">
          {loading ? (
            <div className="py-20 text-center">
              <div className="size-8 border-2 border-[var(--isc-dark-sage)]/10 border-t-[var(--isc-sage)] rounded-full animate-spin mx-auto mb-4" />
              <p className="text-[11px] text-[var(--isc-dark-sage)]/40 font-display uppercase tracking-widest">Loading runs...</p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-20 text-center space-y-3">
              <BarChart3 className="size-8 text-[var(--isc-dark-sage)]/20 mx-auto" />
              <p className="text-[11px] text-[var(--isc-dark-sage)]/40 font-display uppercase tracking-widest">
                {filter === "all" ? "No runs recorded yet" : `No ${filter} runs`}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[var(--isc-dark-sage)]/5">
              {/* Table Header */}
              <div className="grid grid-cols-12 gap-4 px-5 py-3 bg-[var(--isc-canvas)]/50 text-[8px] font-display font-bold uppercase tracking-[0.2em] text-[var(--isc-dark-sage)]/30">
                <div className="col-span-1">Status</div>
                <div className="col-span-3">Signal ID</div>
                <div className="col-span-2">Started</div>
                <div className="col-span-2">Duration</div>
                <div className="col-span-2">Mode</div>
                <div className="col-span-2">Error</div>
              </div>

              {filtered.map(run => (
                <div
                  key={run.id}
                  className="grid grid-cols-12 gap-4 px-5 py-3 hover:bg-[var(--isc-sage)]/5 transition-colors items-center"
                >
                  <div className="col-span-1">
                    <RunStatusIcon status={run.status} />
                  </div>
                  <div className="col-span-3 font-mono text-[10px] text-[var(--isc-dark-sage)]/60 truncate">
                    {run.signal_id}
                  </div>
                  <div className="col-span-2 text-[10px] font-mono text-[var(--isc-dark-sage)]/40">
                    {new Date(run.started_at).toLocaleString([], {
                      month: "short",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </div>
                  <div className="col-span-2">
                    {run.duration_ms != null ? (
                      <span className="text-[10px] font-mono text-[var(--isc-dark-sage)] font-bold">
                        {run.duration_ms}ms
                      </span>
                    ) : (
                      <span className="text-[10px] font-mono text-[var(--isc-dark-sage)]/30 italic">—</span>
                    )}
                  </div>
                  <div className="col-span-2">
                    {run.shadow ? (
                      <Badge variant="outline" className="rounded-none border-blue-500/20 text-blue-600 text-[8px] uppercase tracking-widest font-bold py-0 bg-blue-50/50">
                        <Eye className="mr-1 size-2.5" />
                        Shadow
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="rounded-none border-[var(--isc-dark-sage)]/10 text-[var(--isc-dark-sage)]/40 text-[8px] uppercase tracking-widest font-bold py-0">
                        Production
                      </Badge>
                    )}
                  </div>
                  <div className="col-span-2">
                    {run.error ? (
                      <span className="text-[9px] text-red-500 font-mono truncate block" title={run.error}>
                        {run.error}
                      </span>
                    ) : (
                      <span className="text-[9px] text-[var(--isc-dark-sage)]/20">—</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function RunStatusIcon({ status }: { status: string }) {
  switch (status) {
    case "SUCCESS":
      return <CheckCircle2 className="size-3.5 text-green-600" />;
    case "FAILED":
      return <XCircle className="size-3.5 text-red-500" />;
    case "RUNNING":
      return <Play className="size-3.5 text-blue-500 animate-pulse" />;
    case "PENDING":
      return <Clock className="size-3.5 text-amber-500" />;
    default:
      return <Pause className="size-3.5 text-gray-400" />;
  }
}

function MiniMetric({ label, value, icon, highlight }: {
  label: string; value: string; icon: React.ReactNode; highlight?: "green" | "red";
}) {
  return (
    <Card className="rounded-none border border-[var(--isc-dark-sage)]/10 bg-white shadow-sm overflow-hidden">
      <CardContent className="p-4 flex items-center gap-4">
        <div className={`size-10 rounded-none flex items-center justify-center border border-[var(--isc-dark-sage)]/5 ${
          highlight === "green" ? "bg-green-500/10" :
          highlight === "red" ? "bg-red-500/10" :
          "bg-[var(--isc-canvas)]"
        }`}>
          {icon}
        </div>
        <div>
          <div className="text-xl font-display font-bold text-[var(--isc-dark-sage)] leading-none tracking-tighter mb-1">{value}</div>
          <div className="text-[8px] font-display font-bold text-[var(--isc-dark-sage)]/30 uppercase tracking-[0.2em]">{label}</div>
        </div>
      </CardContent>
    </Card>
  );
}
