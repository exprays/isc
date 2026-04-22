"use client";

import { useState, useEffect, useCallback } from "react";
import { 
  BarChart3, 
  RotateCw, 
  Zap, 
  Clock, 
  Layers, 
  Database,
  Globe,
  Tag
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type Stats = {
  totalCount: number;
  lastHourCount: number;
  lastDayCount: number;
  lastWeekCount: number;
  avgPerMinute: number;
  schemaCount: number;
  topSources: { source: string; count: number }[];
  topTypes: { type: string; count: number }[];
  throughput: { hour: string; count: number }[];
};

type Props = {
  projectId: string;
};

export function SignalMetrics({ projectId }: Props) {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchStats = useCallback(async () => {
    const res = await fetch(`/api/signals/stats?projectId=${projectId}`);
    const data = await res.json();
    if (data.ok) setStats(data.data);
    setLoading(false);
  }, [projectId]);

  useEffect(() => {
    fetchStats();
    const interval = setInterval(fetchStats, 30000); // refresh every 30s
    return () => clearInterval(interval);
  }, [fetchStats]);

  if (loading || !stats) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="flex flex-col items-center gap-2">
          <RotateCw className="size-6 text-[var(--isc-sage)] animate-spin" />
          <p className="text-[9px] font-display font-bold uppercase tracking-widest text-[var(--isc-dark-sage)]/30">Calculating...</p>
        </div>
      </div>
    );
  }

  const maxThroughput = Math.max(...stats.throughput.map(t => t.count), 1);

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <BarChart3 className="size-3 text-[var(--isc-sage)]" />
            <h2 className="text-[9px] uppercase tracking-[0.2em] text-[var(--isc-dark-sage)]/40 font-display font-bold">
              Ingestion_Analytics
            </h2>
          </div>
          <h1 className="text-xl font-display font-bold text-[var(--isc-dark-sage)] tracking-tight">Signal_Metrics</h1>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => { setLoading(true); fetchStats(); }}
          className="rounded-none border-[var(--isc-dark-sage)]/20 text-[var(--isc-dark-sage)]/60 hover:bg-[var(--isc-canvas)] h-8 px-3 gap-2"
        >
          <RotateCw className={cn("size-3", loading && "animate-spin")} />
          Sync
        </Button>
      </div>

      {/* Main Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          icon={<Layers className="size-3.5" />}
          label="Total_Signals"
          value={stats.totalCount.toLocaleString()}
          sub="cumulative"
        />
        <MetricCard
          icon={<Zap className="size-3.5" />}
          label="Throughput"
          value={`${stats.avgPerMinute}/m`}
          sub="current rate"
          highlight
        />
        <MetricCard
          icon={<Clock className="size-3.5" />}
          label="Last_24h"
          value={stats.lastDayCount.toLocaleString()}
          sub="active window"
        />
        <MetricCard
          icon={<Database className="size-3.5" />}
          label="Schemas"
          value={stats.schemaCount.toString()}
          sub="inferred shapes"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Throughput Chart */}
        <Card className="lg:col-span-2 border border-[var(--isc-dark-sage)]/10 bg-white shadow-sm rounded-none overflow-hidden">
          <CardHeader className="p-6 pb-0">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-[10px] font-display font-bold text-[var(--isc-dark-sage)] uppercase tracking-[0.2em] mb-0.5">Hourly_Throughput</CardTitle>
                <CardDescription className="text-[9px] font-body text-[var(--isc-dark-sage)]/40 font-bold uppercase tracking-tight">Last 24h ingestion volume</CardDescription>
              </div>
              <Badge variant="outline" className="border-[var(--isc-dark-sage)]/10 text-[var(--isc-dark-sage)]/40 font-mono text-[8px] px-1.5 rounded-none">LIVE</Badge>
            </div>
          </CardHeader>
          <CardContent className="p-6 pt-10">
            <div className="flex items-end gap-1 h-32 relative">
              {/* Chart Grid Lines */}
              <div className="absolute inset-0 flex flex-col justify-between pointer-events-none opacity-[0.05]">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="w-full h-px bg-[var(--isc-dark-sage)]" />
                ))}
              </div>
              
              {stats.throughput.map((t, i) => {
                const height = (t.count / maxThroughput) * 100;
                const hour = t.hour.split("T")[1]?.slice(0, 5) || t.hour.slice(-2);
                return (
                  <div key={i} className="flex-1 flex flex-col items-center gap-2 group relative z-10" title={`${t.hour}: ${t.count} signals`}>
                    <div className="absolute -top-6 bg-[var(--isc-dark-sage)] text-[var(--isc-sage)] px-1.5 py-0.5 rounded-none text-[8px] font-mono opacity-0 group-hover:opacity-100 transition-all pointer-events-none">
                      {t.count}
                    </div>
                    <div
                      className="w-full bg-[var(--isc-sage)]/20 group-hover:bg-[var(--isc-sage)]/50 transition-all rounded-none relative"
                      style={{ height: `${Math.max(height, 4)}%` }}
                    />
                    <span className="text-[7px] font-mono font-bold text-[var(--isc-dark-sage)]/20 group-hover:text-[var(--isc-dark-sage)]/40 transition-colors uppercase">
                      {hour}
                    </span>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Breakdown Panel */}
        <div className="grid grid-cols-1 gap-6">
          <Card className="border border-[var(--isc-dark-sage)]/10 bg-white shadow-sm rounded-none p-6">
            <div className="flex items-center gap-2 mb-4">
              <Globe className="size-3 text-[var(--isc-dark-sage)]/40" />
              <h3 className="text-[9px] font-display font-bold text-[var(--isc-dark-sage)]/40 uppercase tracking-[0.2em]">Top_Sources</h3>
            </div>
            <div className="space-y-4">
              {stats.topSources.length === 0 ? (
                <p className="text-[10px] text-[var(--isc-dark-sage)]/30 uppercase font-bold tracking-tight italic">Waiting for data...</p>
              ) : (
                stats.topSources.slice(0, 4).map((s, i) => {
                  const pct = stats.topSources[0] ? (s.count / stats.topSources[0].count) * 100 : 0;
                  return (
                    <div key={s.source} className="group">
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-[10px] font-display font-bold text-[var(--isc-dark-sage)] group-hover:text-[var(--isc-sage)] transition-colors uppercase tracking-tight">{s.source}</span>
                        <span className="text-[9px] font-mono font-bold text-[var(--isc-dark-sage)]/40">{s.count.toLocaleString()}</span>
                      </div>
                      <div className="w-full bg-[var(--isc-canvas)] rounded-none h-1 overflow-hidden">
                        <div
                          className="h-full bg-[var(--isc-sage)]/30 group-hover:bg-[var(--isc-sage)] transition-all duration-500 ease-out"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </Card>

          <Card className="border border-[var(--isc-dark-sage)]/10 bg-white shadow-sm rounded-none p-6">
            <div className="flex items-center gap-2 mb-4">
              <Tag className="size-3 text-[var(--isc-dark-sage)]/40" />
              <h3 className="text-[9px] font-display font-bold text-[var(--isc-dark-sage)]/40 uppercase tracking-[0.2em]">Signal_Types</h3>
            </div>
            <div className="space-y-4">
              {stats.topTypes.length === 0 ? (
                <p className="text-[10px] text-[var(--isc-dark-sage)]/30 uppercase font-bold tracking-tight italic">Waiting for data...</p>
              ) : (
                stats.topTypes.slice(0, 4).map((t, i) => {
                  const pct = stats.topTypes[0] ? (t.count / stats.topTypes[0].count) * 100 : 0;
                  return (
                    <div key={t.type} className="group">
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-[10px] font-display font-bold text-[var(--isc-dark-sage)] group-hover:text-[var(--isc-dark-sage)]/80 transition-colors uppercase tracking-tight">{t.type}</span>
                        <span className="text-[9px] font-mono font-bold text-[var(--isc-dark-sage)]/40">{t.count.toLocaleString()}</span>
                      </div>
                      <div className="w-full bg-[var(--isc-canvas)] rounded-none h-1 overflow-hidden border border-[var(--isc-dark-sage)]/5">
                        <div
                          className="h-full bg-[var(--isc-dark-sage)]/10 group-hover:bg-[var(--isc-dark-sage)]/20 transition-all duration-500 ease-out"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

function MetricCard({ icon, label, value, sub, highlight }: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub: string;
  highlight?: boolean;
}) {
  return (
    <Card className={cn(
      "border shadow-sm transition-all rounded-none group overflow-hidden",
      highlight 
        ? "bg-[var(--isc-dark-sage)] text-[var(--isc-sage)] border-transparent" 
        : "bg-white text-[var(--isc-dark-sage)] border-[var(--isc-dark-sage)]/10"
    )}>
      <CardContent className="p-4 flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <div className={cn(
            "size-7 flex items-center justify-center transition-colors border",
            highlight ? "bg-[var(--isc-sage)]/10 text-[var(--isc-sage)] border-[var(--isc-sage)]/20" : "bg-[var(--isc-canvas)] text-[var(--isc-sage)] border-[var(--isc-dark-sage)]/5"
          )}>
            {icon}
          </div>
          <span className={cn(
            "text-[9px] font-display font-bold uppercase tracking-[0.2em]",
            highlight ? "text-[var(--isc-sage)]/40" : "text-[var(--isc-dark-sage)]/30"
          )}>
            {label}
          </span>
        </div>
        
        <div className="space-y-0.5">
          <div className="text-xl font-display font-bold tracking-tighter leading-none">
            {value}
          </div>
          <div className={cn(
            "text-[8px] font-display font-bold uppercase tracking-widest",
            highlight ? "text-[var(--isc-sage)]/20" : "text-[var(--isc-dark-sage)]/20"
          )}>
            {sub}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}


