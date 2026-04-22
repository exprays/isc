import { createClient } from "@/lib/supabase/server";
import prisma from "@/lib/prisma";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { 
  Activity, 
  Cpu, 
  Zap, 
  Shield, 
  Terminal, 
  Database, 
  Layers, 
  Share2, 
  Clock, 
  ExternalLink,
  ChevronRight,
  MoreHorizontal,
  Copy,
  Settings,
  Bell
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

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
    prisma.signal.findMany({ where: { projectId }, take: 10, orderBy: { ingestedAt: "desc" }, select: { id: true, source: true, type: true, ingestedAt: true, tags: true } }),
    prisma.signalRule.count({ where: { projectId, enabled: true } }),
    prisma.pipeline.count({ where: { projectId, status: "ACTIVE" } }),
  ]);

  const avgPerMin = lastHourSignals > 0 ? Math.round(lastHourSignals / 60) : 0;

  return (
    <div className="max-w-7xl mx-auto space-y-12 pb-20 animate-in fade-in duration-700 px-4 md:px-0">
      {/* Header / Hero Section */}
      <section className="flex flex-col md:flex-row justify-between items-end gap-6 pt-4">
        <div className="space-y-4 flex-1">
          <div className="flex items-center gap-2">
            <Link href="/dashboard" className="text-[10px] font-bold text-[var(--isc-dark-sage)]/40 hover:text-[var(--isc-dark-sage)] uppercase tracking-[0.3em] transition-colors">
              Dashboard
            </Link>
            <span className="text-[var(--isc-dark-sage)]/20 text-xs">/</span>
            <span className="text-[10px] font-bold text-[var(--isc-dark-sage)]/40 uppercase tracking-[0.3em]">
              {project.org.name}
            </span>
            <span className="text-[var(--isc-dark-sage)]/20 text-xs">/</span>
            <span className="text-[10px] font-bold text-[var(--isc-dark-sage)] uppercase tracking-[0.3em]">
              {project.name}
            </span>
          </div>
          
          <div className="flex flex-col md:flex-row md:items-center gap-4">
            <h1 className="text-5xl font-display font-bold text-[var(--isc-dark-sage)] tracking-tighter">
              {project.name}
            </h1>
            <div className="flex gap-2">
              <Badge variant="secondary" className="bg-[var(--isc-sage)]/20 text-[var(--isc-dark-sage)] border-none font-bold uppercase tracking-widest text-[9px] py-1">
                {project.org.plan} Tier
              </Badge>
              <Badge variant="outline" className="border-[var(--isc-dark-sage)]/10 text-[var(--isc-dark-sage)]/60 font-bold uppercase tracking-widest text-[9px] py-1 flex items-center gap-1.5">
                <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                Active_Node
              </Badge>
            </div>
          </div>
          
          <div className="flex items-center gap-6 pt-2">
            <div className="group cursor-pointer flex items-center gap-3 bg-white/50 border border-[var(--isc-dark-sage)]/5 px-4 py-2 rounded-xl transition-all hover:bg-white hover:border-[var(--isc-dark-sage)]/20 shadow-sm">
              <div className="text-[10px] font-mono text-[var(--isc-dark-sage)]/40 uppercase tracking-widest">Ingest_Key:</div>
              <div className="text-xs font-mono text-[var(--isc-dark-sage)] font-bold">{project.ingestKey.slice(0, 8)}••••••••{project.ingestKey.slice(-8)}</div>
              <Copy className="size-3.5 text-[var(--isc-dark-sage)]/20 group-hover:text-[var(--isc-dark-sage)] transition-colors" />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Button variant="outline" size="lg" className="h-14 border-[var(--isc-dark-sage)]/10 text-[var(--isc-dark-sage)] font-bold tracking-widest uppercase text-[10px] px-8 rounded-xl bg-white/50 hover:bg-white shadow-sm">
            <Settings className="mr-2 size-4" />
            Node_Settings
          </Button>
          <Link href={`/dashboard/${orgSlug}/${projectId}/signals`}>
            <Button size="lg" className="h-14 bg-[var(--isc-dark-sage)] text-[var(--isc-sage)] font-bold tracking-[0.2em] uppercase text-[10px] px-10 rounded-xl shadow-2xl hover:scale-[1.02] transition-all hover:shadow-[var(--isc-sage)]/10">
              Open_Signal_Control()
            </Button>
          </Link>
        </div>
      </section>

      {/* Metrics Grid */}
      <section className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-5">
        <MetricCard icon={<Activity className="size-4" />} label="Total Signals" value={project._count.signals.toLocaleString()} detail="Ingested all-time" />
        <MetricCard icon={<Zap className="size-4" />} label="Throughput" value={`${avgPerMin}`} detail="Avg signals/min" highlight />
        <MetricCard icon={<Clock className="size-4" />} label="Last 24h" value={lastDaySignals.toLocaleString()} detail="Volume handled" />
        <MetricCard icon={<Cpu className="size-4" />} label="Active Units" value={activePipelines.toString()} detail={`of ${project._count.pipelines} total`} />
        <MetricCard icon={<Layers className="size-4" />} label="Schemas" value={schemas.length.toString()} detail="Inferred shapes" />
        <MetricCard icon={<Shield className="size-4" />} label="Active Rules" value={activeRules.toString()} detail={`of ${project._count.signalRules} set`} />
      </section>

      {/* Main Content Layout */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Column: Activity & Discovery */}
        <div className="lg:col-span-8 space-y-8">
          
          {/* Recent Signal Activity */}
          <Card className="border-none bg-white/60 shadow-sm ring-1 ring-[var(--isc-dark-sage)]/5 overflow-hidden">
            <CardHeader className="flex flex-row items-center justify-between pb-6 border-b border-[var(--isc-dark-sage)]/5">
              <div>
                <CardTitle className="text-[10px] font-display font-bold uppercase tracking-[0.3em] text-[var(--isc-dark-sage)]/60">
                  Recent_Signal_Activity
                </CardTitle>
                <CardDescription className="text-xs font-body mt-1">Real-time stream of incoming telemetry data.</CardDescription>
              </div>
              <Link href={`/dashboard/${orgSlug}/${projectId}/signals`}>
                <Button variant="ghost" size="sm" className="text-[10px] font-bold uppercase tracking-widest text-[var(--isc-dark-sage)]/60 hover:text-[var(--isc-dark-sage)]">
                  Live Stream <ExternalLink className="ml-2 size-3" />
                </Button>
              </Link>
            </CardHeader>
            <CardContent className="p-0">
              {recentSignals.length > 0 ? (
                <div className="divide-y divide-[var(--isc-dark-sage)]/5">
                  {recentSignals.map((sig) => (
                    <div key={sig.id} className="group flex items-center gap-4 py-4 px-6 hover:bg-[var(--isc-sage)]/5 transition-colors">
                      <div className="text-[10px] font-mono text-[var(--isc-dark-sage)]/40 w-20 shrink-0">
                        {new Date(sig.ingestedAt).toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                      </div>
                      <div className="flex-1 flex items-center gap-3">
                        <Badge variant="outline" className="bg-[var(--isc-sage)]/10 border-none text-[var(--isc-dark-sage)] font-bold text-[9px] px-2 py-0.5 tracking-wider font-display uppercase">
                          {sig.source}
                        </Badge>
                        <span className="text-[11px] font-bold text-[var(--isc-dark-sage)] font-display tracking-tight">
                          {sig.type}
                        </span>
                      </div>
                      <div className="hidden md:flex gap-2">
                        {sig.tags.slice(0, 2).map((tag) => (
                          <span key={tag} className="text-[9px] font-mono px-2 py-0.5 bg-[var(--isc-dark-sage)]/5 text-[var(--isc-dark-sage)]/60 rounded-md">
                            {tag}
                          </span>
                        ))}
                      </div>
                      <div className="text-[10px] font-mono text-[var(--isc-dark-sage)]/20 group-hover:text-[var(--isc-dark-sage)]/40 transition-colors">
                        _{sig.id.slice(-6)}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-20 text-center space-y-4">
                  <div className="size-12 rounded-full bg-[var(--isc-canvas)] flex items-center justify-center mx-auto opacity-50">
                    <Activity className="size-6 text-[var(--isc-dark-sage)]" />
                  </div>
                  <p className="text-[11px] text-[var(--isc-dark-sage)]/40 uppercase tracking-widest font-bold">Waiting for signal ingestion...</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Product Modules */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <ProductCard
              href={`/dashboard/${orgSlug}/${projectId}/units`}
              icon={<Cpu className="size-6" />}
              title="Units_Pipeline"
              description="Compose signal processing DAGs. Filter and route signals through units."
              stat={`${project._count.pipelines} Active`}
            />
            <ProductCard
              href={`/dashboard/${orgSlug}/${projectId}/integrations`}
              icon={<Share2 className="size-6" />}
              title="Integrations"
              description="Connect external systems with delivery guarantees and adaptive retry."
              stat={`${project._count.sources} Connected`}
            />
            <ProductCard
              href={`/dashboard/${orgSlug}/${projectId}/labs`}
              icon={<Terminal className="size-6" />}
              title="Signal_Labs"
              description="Time machine, causal replay, and sandbox environments for safe debugging."
              stat="Experiments"
            />
          </div>
        </div>

        {/* Right Column: Status & Config */}
        <div className="lg:col-span-4 space-y-8">
          
          {/* Service Health Card */}
          <Card className="border-none bg-[var(--isc-dark-sage)] shadow-2xl ring-1 ring-white/10 overflow-hidden relative">
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-bl-[100px] -mr-10 -mt-10" />
            <CardHeader className="pb-6 relative z-10">
              <CardTitle className="text-[10px] font-display font-bold uppercase tracking-[0.3em] text-[var(--isc-sage)]/60">
                System_Health
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 relative z-10">
              <HealthItem name="Signal_Ingest" status="healthy" info={`${avgPerMin} sig/min`} />
              <HealthItem name="WebSocket_Hub" status="healthy" info="Active" />
              <HealthItem name="Pipeline_Engine" status={activePipelines > 0 ? "healthy" : "idle"} info={`${activePipelines} running`} />
              <HealthItem name="Schema_Inference" status="healthy" info="Auto-track" />
              <Separator className="bg-white/10 my-4" />
              <div className="flex items-center justify-between pt-2">
                <span className="text-[9px] font-bold text-white/40 uppercase tracking-widest">Uptime: 99.99%</span>
                <Link href="#" className="text-[9px] font-bold text-[var(--isc-sage)] uppercase tracking-widest hover:underline decoration-2">Status Page ↗</Link>
              </div>
            </CardContent>
          </Card>

          {/* Ingest Config */}
          <Card className="border-none bg-white shadow-sm ring-1 ring-[var(--isc-dark-sage)]/5 overflow-hidden">
            <CardHeader className="flex flex-row items-center justify-between pb-6 border-b border-[var(--isc-dark-sage)]/5">
              <CardTitle className="text-[10px] font-display font-bold uppercase tracking-[0.3em] text-[var(--isc-dark-sage)]/60">
                Ingest_Config
              </CardTitle>
              <Link href={`/dashboard/${orgSlug}/${projectId}/signals`}>
                <Settings className="size-4 text-[var(--isc-dark-sage)]/30 hover:text-[var(--isc-dark-sage)] transition-colors cursor-pointer" />
              </Link>
            </CardHeader>
            <CardContent className="p-6">
              {signalConfig ? (
                <div className="space-y-4">
                  <ConfigItem label="Retention" value={`${signalConfig.retentionDays} days`} />
                  <ConfigItem label="Payload Max" value={`${(signalConfig.maxPayloadBytes / 1024).toFixed(0)} KB`} />
                  <ConfigItem label="Sampling" value={`${(signalConfig.samplingRate * 100).toFixed(0)}%`} />
                  <ConfigItem label="Rate Limit" value={`${signalConfig.rateLimitPerMin.toLocaleString()}/min`} />
                  <ConfigItem label="Schema Mode" value={signalConfig.schemaEnforcement.toUpperCase()} />
                </div>
              ) : (
                <div className="py-4 text-center">
                  <p className="text-[11px] text-[var(--isc-dark-sage)]/40 font-display mb-4">Using optimized defaults</p>
                  <Button variant="outline" size="sm" className="w-full text-[9px] uppercase font-bold tracking-widest h-10 border-[var(--isc-dark-sage)]/10">
                    Customize Node
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Schema Discovery */}
          <Card className="border-none bg-white shadow-sm ring-1 ring-[var(--isc-dark-sage)]/5 overflow-hidden">
            <CardHeader className="pb-4">
              <CardTitle className="text-[10px] font-display font-bold uppercase tracking-[0.3em] text-[var(--isc-dark-sage)]/60">
                Schema_Discovery
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {schemas.length > 0 ? (
                <div className="divide-y divide-[var(--isc-dark-sage)]/5">
                  {schemas.map((s) => (
                    <div key={s.id} className="flex items-center gap-3 p-4 hover:bg-[var(--isc-canvas)] transition-colors group cursor-pointer">
                      <div className="size-8 rounded bg-[var(--isc-sage)]/10 flex items-center justify-center shrink-0">
                        <Database className="size-4 text-[var(--isc-dark-sage)]/40 group-hover:text-[var(--isc-dark-sage)] transition-colors" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-0.5">
                          <span className="text-[11px] font-bold text-[var(--isc-dark-sage)] uppercase tracking-tight">{s.type}</span>
                          <span className="text-[8px] font-mono text-[var(--isc-dark-sage)]/30">v{s.version}</span>
                        </div>
                        <div className="text-[9px] text-[var(--isc-dark-sage)]/40 font-mono flex items-center gap-2">
                          <span className="uppercase">{s.source}</span>
                          <span>•</span>
                          <span>{s.sampleCount} Samples</span>
                        </div>
                      </div>
                      <ChevronRight className="size-3 text-[var(--isc-dark-sage)]/10 group-hover:text-[var(--isc-dark-sage)] transition-all transform group-hover:translate-x-0.5" />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-8 text-center">
                  <p className="text-[11px] text-[var(--isc-dark-sage)]/30 italic font-display">No schemas detected</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </section>
    </div>
  );
}

function MetricCard({ icon, label, value, detail, highlight }: { icon: React.ReactNode; label: string; value: string; detail: string; highlight?: boolean }) {
  return (
    <Card className={`border-none shadow-sm transition-all hover:shadow-md hover:-translate-y-1 overflow-hidden ring-1 ${highlight ? "bg-[var(--isc-dark-sage)] ring-white/10" : "bg-white ring-[var(--isc-dark-sage)]/5"}`}>
      <CardContent className="p-6">
        <div className={`flex items-center justify-between mb-4 ${highlight ? "text-[var(--isc-sage)]/40" : "text-[var(--isc-dark-sage)]/20"}`}>
          {icon}
          <MoreHorizontal className="size-4 opacity-0 group-hover:opacity-100 transition-opacity" />
        </div>
        <div className="space-y-1">
          <CardTitle className={`text-2xl font-display font-bold tracking-tight ${highlight ? "text-[var(--isc-sage)]" : "text-[var(--isc-dark-sage)]"}`}>
            {value}
          </CardTitle>
          <div className="space-y-1">
            <p className={`text-[9px] uppercase font-bold tracking-[0.2em] ${highlight ? "text-[var(--isc-sage)]/60" : "text-[var(--isc-dark-sage)]/40"}`}>
              {label}
            </p>
            <p className={`text-[8px] font-medium uppercase tracking-widest ${highlight ? "text-[var(--isc-sage)]/30" : "text-[var(--isc-sage)]"}`}>
              {detail}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function HealthItem({ name, status, info }: { name: string; status: "healthy" | "idle" | "down"; info: string }) {
  const statusColor = {
    healthy: "bg-green-500",
    idle: "bg-white/20",
    down: "bg-red-500"
  }[status];

  return (
    <div className="flex items-center justify-between group">
      <div className="flex items-center gap-3">
        <div className={`w-2 h-2 rounded-full ${statusColor} ${status === 'healthy' ? 'animate-pulse shadow-[0_0_8px_rgba(34,197,94,0.6)]' : ''}`} />
        <span className="text-[11px] font-bold text-white/80 group-hover:text-white transition-colors uppercase tracking-widest">{name}</span>
      </div>
      <span className="text-[10px] font-mono text-white/30 group-hover:text-white/50 transition-colors uppercase">{info}</span>
    </div>
  );
}

function ConfigItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between group border-b border-[var(--isc-dark-sage)]/5 pb-3 last:border-0 last:pb-0">
      <span className="text-[10px] font-display font-bold text-[var(--isc-dark-sage)]/40 uppercase tracking-[0.15em]">{label}</span>
      <span className="text-[11px] font-mono font-bold text-[var(--isc-dark-sage)] group-hover:text-[var(--isc-sage)] transition-colors">{value}</span>
    </div>
  );
}

function ProductCard({ href, icon, title, description, stat }: { href: string; icon: React.ReactNode; title: string; description: string; stat: string }) {
  return (
    <Link href={href} className="group block">
      <Card className="border-none bg-white/40 shadow-sm ring-1 ring-[var(--isc-dark-sage)]/5 h-full transition-all hover:bg-white hover:ring-[var(--isc-sage)] hover:shadow-xl hover:-translate-y-1">
        <CardContent className="p-6 flex flex-col h-full justify-between gap-6">
          <div className="space-y-4">
            <div className="size-12 rounded-xl bg-[var(--isc-canvas)] flex items-center justify-center text-[var(--isc-dark-sage)] transition-all group-hover:bg-[var(--isc-sage)] group-hover:text-[var(--isc-dark-sage)]">
              {icon}
            </div>
            <div className="space-y-2">
              <h3 className="text-sm font-display font-bold text-[var(--isc-dark-sage)] uppercase tracking-widest">{title}</h3>
              <p className="text-[11px] text-[var(--isc-dark-sage)]/50 font-body leading-relaxed">{description}</p>
            </div>
          </div>
          <div className="flex items-center justify-between pt-2">
            <span className="text-[9px] font-bold uppercase tracking-[0.2em] text-[var(--isc-dark-sage)]/40 group-hover:text-[var(--isc-sage)] transition-colors">
              {stat}
            </span>
            <ChevronRight className="size-4 text-[var(--isc-dark-sage)]/20 group-hover:text-[var(--isc-sage)] transition-all transform group-hover:translate-x-1" />
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
