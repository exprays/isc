"use client";

import { useState, useEffect, useCallback } from "react";
import { ChartLine, ArrowsClockwise, Lightning, Clock, Stack, Database } from "@phosphor-icons/react";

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
      <div className="flex items-center justify-center py-24">
        <div className="w-5 h-5 border-2 border-[var(--isc-sage)] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const maxThroughput = Math.max(...stats.throughput.map(t => t.count), 1);

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-[var(--isc-dark-sage)] rounded-lg flex items-center justify-center">
            <ChartLine size={20} className="text-[var(--isc-sage)]" weight="fill" />
          </div>
          <div>
            <h2 className="text-lg font-display font-bold text-[var(--isc-dark-sage)]">Signal_Metrics</h2>
            <p className="text-[10px] uppercase tracking-widest text-[var(--isc-dark-sage)]/40 font-display font-bold">
              Real-Time Ingestion Analytics
            </p>
          </div>
        </div>
        <button
          onClick={() => { setLoading(true); fetchStats(); }}
          className="p-2 rounded-lg border border-[var(--isc-dark-sage)]/10 text-[var(--isc-dark-sage)]/60 hover:bg-[var(--isc-canvas)] transition-all"
          title="Refresh"
        >
          <ArrowsClockwise size={16} />
        </button>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <MetricCard
          icon={<Stack size={16} weight="fill" />}
          label="Total_Signals"
          value={stats.totalCount.toLocaleString()}
          sub="all time"
        />
        <MetricCard
          icon={<Lightning size={16} weight="fill" />}
          label="Throughput"
          value={`${stats.avgPerMinute}/min`}
          sub="current rate"
          highlight
        />
        <MetricCard
          icon={<Clock size={16} weight="fill" />}
          label="Last_24h"
          value={stats.lastDayCount.toLocaleString()}
          sub="signals ingested"
        />
        <MetricCard
          icon={<Database size={16} weight="fill" />}
          label="Schema_Types"
          value={stats.schemaCount.toString()}
          sub="inferred shapes"
        />
      </div>

      {/* Throughput Chart */}
      {stats.throughput.length > 0 && (
        <div className="bg-white border border-[var(--isc-dark-sage)]/5 p-6">
          <div className="text-[10px] font-display font-bold text-[var(--isc-dark-sage)]/40 uppercase tracking-widest mb-4">
            Hourly_Throughput
          </div>
          <div className="flex items-end gap-1 h-32">
            {stats.throughput.map((t, i) => {
              const height = (t.count / maxThroughput) * 100;
              const hour = t.hour.split("T")[1] || t.hour.slice(-2);
              return (
                <div key={i} className="flex-1 flex flex-col items-center gap-1 group" title={`${t.hour}: ${t.count} signals`}>
                  <span className="text-[8px] font-mono text-[var(--isc-dark-sage)]/30 opacity-0 group-hover:opacity-100 transition-opacity">
                    {t.count}
                  </span>
                  <div
                    className="w-full bg-[var(--isc-sage)]/30 hover:bg-[var(--isc-sage)]/60 transition-colors rounded-t-sm"
                    style={{ height: `${Math.max(height, 2)}%` }}
                  />
                  <span className="text-[7px] font-mono text-[var(--isc-dark-sage)]/20 truncate w-full text-center">
                    {hour}h
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Source & Type Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Top Sources */}
        <div className="bg-white border border-[var(--isc-dark-sage)]/5 p-6">
          <div className="text-[10px] font-display font-bold text-[var(--isc-dark-sage)]/40 uppercase tracking-widest mb-4">
            Top_Sources
          </div>
          {stats.topSources.length === 0 ? (
            <p className="text-[11px] text-[var(--isc-dark-sage)]/30 italic font-display">No signals yet</p>
          ) : (
            <div className="space-y-2">
              {stats.topSources.map((s, i) => {
                const pct = stats.topSources[0] ? (s.count / stats.topSources[0].count) * 100 : 0;
                return (
                  <div key={s.source} className="group">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[11px] font-display font-bold text-[var(--isc-dark-sage)] truncate">{s.source}</span>
                      <span className="text-[10px] font-mono text-[var(--isc-dark-sage)]/40 shrink-0 ml-2">{s.count}</span>
                    </div>
                    <div className="w-full bg-[var(--isc-canvas)] rounded-full h-1.5 overflow-hidden">
                      <div
                        className="h-full bg-[var(--isc-sage)] rounded-full transition-all duration-500 group-hover:bg-[var(--isc-dark-sage)]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Top Types */}
        <div className="bg-white border border-[var(--isc-dark-sage)]/5 p-6">
          <div className="text-[10px] font-display font-bold text-[var(--isc-dark-sage)]/40 uppercase tracking-widest mb-4">
            Top_Signal_Types
          </div>
          {stats.topTypes.length === 0 ? (
            <p className="text-[11px] text-[var(--isc-dark-sage)]/30 italic font-display">No signals yet</p>
          ) : (
            <div className="space-y-2">
              {stats.topTypes.map((t, i) => {
                const pct = stats.topTypes[0] ? (t.count / stats.topTypes[0].count) * 100 : 0;
                return (
                  <div key={t.type} className="group">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[11px] font-display font-bold text-[var(--isc-dark-sage)] truncate">{t.type}</span>
                      <span className="text-[10px] font-mono text-[var(--isc-dark-sage)]/40 shrink-0 ml-2">{t.count}</span>
                    </div>
                    <div className="w-full bg-[var(--isc-canvas)] rounded-full h-1.5 overflow-hidden">
                      <div
                        className="h-full bg-[var(--isc-dark-sage)]/30 rounded-full transition-all duration-500 group-hover:bg-[var(--isc-dark-sage)]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Time Breakdown */}
      <div className="grid grid-cols-3 gap-4">
        <TimeCard label="Last_Hour" count={stats.lastHourCount} />
        <TimeCard label="Last_24h" count={stats.lastDayCount} />
        <TimeCard label="Last_7d" count={stats.lastWeekCount} />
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
    <div className={`p-5 border group transition-all hover:-translate-y-0.5 ${highlight ? "bg-[var(--isc-dark-sage)] border-transparent" : "bg-white border-[var(--isc-dark-sage)]/5 hover:border-[var(--isc-sage)]"}`}>
      <div className={`flex items-center gap-1.5 mb-3 ${highlight ? "text-[var(--isc-sage)]/60" : "text-[var(--isc-sage)]"}`}>
        {icon}
        <span className={`text-[9px] font-display font-bold uppercase tracking-widest ${highlight ? "text-[var(--isc-sage)]/60" : "text-[var(--isc-dark-sage)]/30"}`}>
          {label}
        </span>
      </div>
      <div className={`text-2xl font-display font-bold tracking-tight mb-1 ${highlight ? "text-[var(--isc-sage)]" : "text-[var(--isc-dark-sage)]"}`}>
        {value}
      </div>
      <div className={`text-[9px] font-display font-bold uppercase tracking-wider ${highlight ? "text-[var(--isc-sage)]/40" : "text-[var(--isc-dark-sage)]/30"}`}>
        {sub}
      </div>
    </div>
  );
}

function TimeCard({ label, count }: { label: string; count: number }) {
  return (
    <div className="bg-white border border-[var(--isc-dark-sage)]/5 p-4 text-center hover:border-[var(--isc-sage)]/30 transition-colors">
      <div className="text-[9px] font-display font-bold uppercase tracking-widest text-[var(--isc-dark-sage)]/30 mb-2">{label}</div>
      <div className="text-xl font-display font-bold text-[var(--isc-dark-sage)]">{count.toLocaleString()}</div>
    </div>
  );
}
