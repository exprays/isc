import { createClient } from "@/lib/supabase/server";
import prisma from "@/lib/prisma";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";

export default async function ProjectOverview(props: {
  params: Promise<{ orgSlug: string; projectId: string }>;
}) {
  const { orgSlug, projectId } = await props.params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect("/sign-in");
  }

  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: {
      org: {
        include: {
          members: { where: { userId: user.id } },
        },
      },
      _count: {
        select: { signals: true, pipelines: true, sources: true, signalRules: true },
      },
    },
  });

  if (!project || project.org.members.length === 0) {
    notFound();
  }

  // Fetch parallel data for overview
  const now = new Date();
  const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
  const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

  const [
    lastHourSignals,
    lastDaySignals,
    signalConfig,
    schemas,
    recentSignals,
    activeRules,
    activePipelines,
  ] = await Promise.all([
    prisma.signal.count({ where: { projectId, ingestedAt: { gte: oneHourAgo } } }),
    prisma.signal.count({ where: { projectId, ingestedAt: { gte: oneDayAgo } } }),
    prisma.signalConfig.findUnique({ where: { projectId } }),
    prisma.signalSchema.findMany({ where: { projectId }, take: 5, orderBy: { lastSeenAt: "desc" } }),
    prisma.signal.findMany({ where: { projectId }, take: 8, orderBy: { ingestedAt: "desc" }, select: { id: true, source: true, type: true, ingestedAt: true, tags: true } }),
    prisma.signalRule.count({ where: { projectId, enabled: true } }),
    prisma.pipeline.count({ where: { projectId, status: "ACTIVE" } }),
  ]);

  const avgPerMin = lastHourSignals > 0 ? Math.round(lastHourSignals / 60) : 0;

  return (
    <div className="space-y-10 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex justify-between items-start">
        <div>
          <div className="text-[10px] font-bold text-[var(--isc-dark-sage)]/30 uppercase tracking-[0.3em] mb-2 font-display">
            Project_Node / Overview
          </div>
          <h1 className="text-4xl font-display font-bold text-[var(--isc-dark-sage)] tracking-tight">
            {project.name}
          </h1>
          <div className="mt-4 flex items-center gap-4 flex-wrap">
            <div className="bg-white border border-[var(--isc-dark-sage)]/10 px-3 py-1.5 rounded text-[10px] font-mono flex items-center gap-2">
              <span className="text-[var(--isc-dark-sage)]/30">INGEST_KEY:</span>
              <span className="text-[var(--isc-dark-sage)]">{project.ingestKey.slice(0, 16)}...</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
              <span className="text-[10px] uppercase tracking-widest font-bold text-[var(--isc-dark-sage)]/40">Status: Active</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] uppercase tracking-widest font-bold px-2 py-0.5 bg-[var(--isc-sage)]/15 text-[var(--isc-dark-sage)] rounded">
                {project.org.plan}
              </span>
            </div>
          </div>
        </div>

        <div className="flex gap-3">
          <Link
            href={`/dashboard/${orgSlug}/${projectId}/signals`}
            className="px-6 py-3 bg-[var(--isc-dark-sage)] text-[var(--isc-sage)] font-display text-[10px] uppercase tracking-widest font-bold shadow-xl hover:shadow-[var(--isc-sage)]/20 transition-all hover:-translate-y-0.5 active:translate-y-0"
          >
            Open_Signal_Control()
          </Link>
        </div>
      </div>

      {/* Primary Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-6 gap-4">
        <MetricCard label="Total_Signals" value={project._count.signals.toLocaleString()} trend="all time" />
        <MetricCard label="Throughput" value={`${avgPerMin}/min`} trend="current rate" highlight />
        <MetricCard label="Last_24h" value={lastDaySignals.toLocaleString()} trend="signals ingested" />
        <MetricCard label="Active_Units" value={activePipelines.toString()} trend={`of ${project._count.pipelines} total`} />
        <MetricCard label="Schemas" value={schemas.length.toString()} trend="inferred shapes" />
        <MetricCard label="Active_Rules" value={activeRules.toString()} trend={`of ${project._count.signalRules}`} />
      </div>

      {/* Service Health + Quick Config */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Service Health */}
        <div className="bg-white border border-[var(--isc-dark-sage)]/5 p-6 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-20 h-20 bg-green-50 rounded-bl-full" />
          <h2 className="text-[10px] font-display font-bold text-[var(--isc-dark-sage)]/40 uppercase tracking-[0.2em] mb-5">
            Service_Health
          </h2>
          <div className="space-y-3">
            <HealthIndicator name="Signal_Ingest" status="healthy" detail={`${avgPerMin} sig/min`} />
            <HealthIndicator name="WebSocket_Hub" status="healthy" detail="streaming" />
            <HealthIndicator name="Pipeline_Engine" status={activePipelines > 0 ? "healthy" : "idle"} detail={`${activePipelines} active`} />
            <HealthIndicator name="Schema_Inference" status="healthy" detail={`${schemas.length} types tracked`} />
          </div>
        </div>

        {/* Active Configuration */}
        <div className="bg-white border border-[var(--isc-dark-sage)]/5 p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-[10px] font-display font-bold text-[var(--isc-dark-sage)]/40 uppercase tracking-[0.2em]">
              Ingest_Config
            </h2>
            <Link
              href={`/dashboard/${orgSlug}/${projectId}/signals`}
              className="text-[9px] font-bold uppercase tracking-[0.2em] text-[var(--isc-dark-sage)] underline hover:text-[var(--isc-sage)] transition-colors"
            >
              Configure →
            </Link>
          </div>
          {signalConfig ? (
            <div className="space-y-3">
              <ConfigRow label="Retention" value={`${signalConfig.retentionDays} days`} />
              <ConfigRow label="Payload_Max" value={`${(signalConfig.maxPayloadBytes / 1024).toFixed(0)} KB`} />
              <ConfigRow label="Sampling" value={`${(signalConfig.samplingRate * 100).toFixed(0)}%`} />
              <ConfigRow label="Rate_Limit" value={`${signalConfig.rateLimitPerMin.toLocaleString()}/min`} />
              <ConfigRow label="Schema_Mode" value={signalConfig.schemaEnforcement.toUpperCase()} />
              <ConfigRow label="Dedup" value={signalConfig.dedupeEnabled ? "ON" : "OFF"} />
            </div>
          ) : (
            <div className="py-6 text-center">
              <p className="text-[11px] text-[var(--isc-dark-sage)]/40 font-display mb-3">Using default configuration</p>
              <Link
                href={`/dashboard/${orgSlug}/${projectId}/signals`}
                className="text-[10px] font-bold text-[var(--isc-dark-sage)] underline hover:text-[var(--isc-sage)] uppercase tracking-[0.2em]"
              >
                Customize_Config()
              </Link>
            </div>
          )}
        </div>

        {/* Signal Schemas */}
        <div className="bg-white border border-[var(--isc-dark-sage)]/5 p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-[10px] font-display font-bold text-[var(--isc-dark-sage)]/40 uppercase tracking-[0.2em]">
              Recent_Schemas
            </h2>
            <Link
              href={`/dashboard/${orgSlug}/${projectId}/signals`}
              className="text-[9px] font-bold uppercase tracking-[0.2em] text-[var(--isc-dark-sage)] underline hover:text-[var(--isc-sage)] transition-colors"
            >
              View_All →
            </Link>
          </div>
          {schemas.length > 0 ? (
            <div className="space-y-2">
              {schemas.map((s) => (
                <div key={s.id} className="flex items-center gap-2 p-2 rounded border border-[var(--isc-dark-sage)]/5 hover:border-[var(--isc-sage)]/20 transition-colors">
                  <span className="text-[9px] font-bold px-1.5 py-0.5 bg-[var(--isc-sage)]/15 text-[var(--isc-dark-sage)] rounded font-display tracking-wider">
                    {s.source}
                  </span>
                  <span className="text-[var(--isc-dark-sage)]/20 text-[9px]">→</span>
                  <span className="text-[9px] font-bold font-display text-[var(--isc-dark-sage)] tracking-wider truncate">
                    {s.type}
                  </span>
                  <span className="text-[8px] font-mono text-[var(--isc-dark-sage)]/30 ml-auto shrink-0">
                    v{s.version} · {s.sampleCount} samples
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-[11px] text-[var(--isc-dark-sage)]/30 italic font-display py-3">
              No schemas inferred yet. Send some signals to get started.
            </p>
          )}
        </div>
      </div>

      {/* Product Quick Access */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <ProductCard
          href={`/dashboard/${orgSlug}/${projectId}/units`}
          emoji="⚗️"
          title="Units_Pipeline"
          description="Compose signal processing DAGs. Filter, transform, and route signals through configurable units."
          stat={`${project._count.pipelines} pipelines`}
        />
        <ProductCard
          href={`/dashboard/${orgSlug}/${projectId}/integrations`}
          emoji="🔌"
          title="Integrations"
          description="Connect external systems. Two-way connectors with adaptive retry and delivery guarantees."
          stat={`${project._count.sources} connectors`}
        />
        <ProductCard
          href={`/dashboard/${orgSlug}/${projectId}/labs`}
          emoji="🧪"
          title="Signal_Labs"
          description="Time machine, causal replay, sandbox environments. Debug and test signal pipelines safely."
          stat="experiments"
        />
      </div>

      {/* Recent Signal Activity */}
      <div className="bg-white border border-[var(--isc-dark-sage)]/5 p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-[10px] font-display font-bold text-[var(--isc-dark-sage)]/40 uppercase tracking-[0.2em]">
            Recent_Signal_Activity
          </h2>
          <Link
            href={`/dashboard/${orgSlug}/${projectId}/signals`}
            className="text-[9px] font-bold uppercase tracking-[0.2em] text-[var(--isc-dark-sage)] underline hover:text-[var(--isc-sage)] transition-colors"
          >
            Open_Stream →
          </Link>
        </div>
        {recentSignals.length > 0 ? (
          <div className="space-y-1">
            {recentSignals.map((sig) => (
              <div key={sig.id} className="flex items-center gap-3 py-2 px-3 rounded hover:bg-[var(--isc-canvas)] transition-colors group">
                <span className="text-[10px] font-mono text-[var(--isc-dark-sage)]/30 w-16 shrink-0">
                  {new Date(sig.ingestedAt).toISOString().split("T")[1]?.slice(0, 8)}
                </span>
                <span className="text-[9px] font-bold px-2 py-0.5 bg-[var(--isc-sage)]/15 text-[var(--isc-dark-sage)] rounded font-display tracking-wider shrink-0">
                  {sig.source}
                </span>
                <span className="text-[9px] font-bold px-2 py-0.5 border border-[var(--isc-dark-sage)]/10 text-[var(--isc-dark-sage)] rounded font-display tracking-wider shrink-0">
                  {sig.type}
                </span>
                {sig.tags.length > 0 && (
                  <div className="flex gap-1">
                    {sig.tags.slice(0, 3).map((tag) => (
                      <span key={tag} className="text-[8px] font-mono px-1.5 py-0.5 bg-blue-50 text-blue-600 rounded">
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
                <span className="text-[9px] font-mono text-[var(--isc-dark-sage)]/20 ml-auto group-hover:text-[var(--isc-dark-sage)]/40 truncate max-w-[120px]">
                  {sig.id.slice(-8)}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="py-8 text-center text-[var(--isc-dark-sage)]/30 font-display text-sm">
            No signals ingested yet. Use the ingest key above to send your first signal.
          </div>
        )}
      </div>
    </div>
  );
}

function MetricCard({ label, value, trend, highlight }: { label: string; value: string; trend: string; highlight?: boolean }) {
  return (
    <div className={`p-5 border transition-all group hover:-translate-y-0.5 ${highlight ? "bg-[var(--isc-dark-sage)] border-transparent" : "bg-white border-[var(--isc-dark-sage)]/5 hover:border-[var(--isc-sage)]"}`}>
      <div className={`text-[9px] font-bold uppercase tracking-[0.2em] mb-3 group-hover:text-[var(--isc-sage)] transition-colors ${highlight ? "text-[var(--isc-sage)]/50" : "text-[var(--isc-dark-sage)]/30"}`}>
        {label}
      </div>
      <div className={`text-2xl font-display font-bold tracking-tight mb-1 ${highlight ? "text-[var(--isc-sage)]" : "text-[var(--isc-dark-sage)]"}`}>
        {value}
      </div>
      <div className={`text-[8px] font-bold uppercase tracking-wider ${highlight ? "text-[var(--isc-sage)]/30" : "text-[var(--isc-sage)]"}`}>
        {trend}
      </div>
    </div>
  );
}

function HealthIndicator({ name, status, detail }: { name: string; status: "healthy" | "degraded" | "down" | "idle"; detail: string }) {
  const statusColor = {
    healthy:  "bg-green-500",
    degraded: "bg-yellow-500",
    down:     "bg-red-500",
    idle:     "bg-gray-300",
  }[status];

  return (
    <div className="flex items-center justify-between py-1.5">
      <div className="flex items-center gap-2.5">
        <div className={`w-2 h-2 rounded-full ${statusColor} ${status === "healthy" ? "animate-pulse" : ""}`} />
        <span className="text-[11px] font-display font-bold text-[var(--isc-dark-sage)]">{name}</span>
      </div>
      <span className="text-[10px] font-mono text-[var(--isc-dark-sage)]/40">{detail}</span>
    </div>
  );
}

function ConfigRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between py-1">
      <span className="text-[10px] font-display font-bold text-[var(--isc-dark-sage)]/40 uppercase tracking-wider">{label}</span>
      <span className="text-[11px] font-mono font-bold text-[var(--isc-dark-sage)]">{value}</span>
    </div>
  );
}

function ProductCard({ href, emoji, title, description, stat }: {
  href: string;
  emoji: string;
  title: string;
  description: string;
  stat: string;
}) {
  return (
    <Link href={href} className="bg-white border border-[var(--isc-dark-sage)]/5 p-6 relative overflow-hidden group hover:border-[var(--isc-sage)] transition-all hover:shadow-xl hover:-translate-y-0.5 block">
      <div className="absolute top-0 right-0 w-20 h-20 bg-[var(--isc-sage)]/5 rounded-bl-full group-hover:bg-[var(--isc-sage)]/10 transition-colors" />
      <div className="flex items-start justify-between gap-4 relative z-10">
        <div>
          <h3 className="text-lg font-display font-bold text-[var(--isc-dark-sage)] mb-2 flex items-center gap-2">
            <span className="text-xl">{emoji}</span> {title}
          </h3>
          <p className="text-[11px] text-[var(--isc-dark-sage)]/50 mb-4 font-display leading-relaxed max-w-[280px]">
            {description}
          </p>
          <span className="text-[9px] font-bold uppercase tracking-[0.2em] text-[var(--isc-dark-sage)]/40 group-hover:text-[var(--isc-sage)] transition-colors">
            {stat} →
          </span>
        </div>
      </div>
    </Link>
  );
}
