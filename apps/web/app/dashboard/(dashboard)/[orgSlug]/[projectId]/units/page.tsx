import prisma from "@/lib/prisma";
import { createClient } from "@/lib/supabase/server";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import {
  Activity,
  Cpu,
  Zap,
  GitBranch,
  Play,
  Plus,
  MoreHorizontal,
  ArrowRight,
  Clock,
  CheckCircle2,
  XCircle,
  Pause,
  ChevronRight,
  Info,
  BarChart3,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

export default async function UnitsPage(props: {
  params: Promise<{ orgSlug: string; projectId: string }>;
}) {
  const { orgSlug, projectId } = await props.params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/sign-in");

  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: {
      org: { include: { members: { where: { userId: user.id } } } },
      pipelines: {
        include: {
          _count: { select: { runs: true, commits: true } },
          runs: {
            take: 1,
            orderBy: { startedAt: "desc" },
            select: { status: true, startedAt: true, durationMs: true },
          },
        },
        orderBy: { name: "asc" },
      },
    },
  });

  if (!project || project.org.members.length === 0) notFound();

  const totalPipelines = project.pipelines.length;
  const activePipelines = project.pipelines.filter(p => p.status === "ACTIVE").length;
  const draftPipelines = project.pipelines.filter(p => p.status === "DRAFT").length;
  const totalRuns = project.pipelines.reduce((sum, p) => sum + p._count.runs, 0);

  return (
    <div className="max-w-7xl mx-auto space-y-10 pb-20 animate-in fade-in duration-500">
      {/* Header */}
      <section className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Link href={`/dashboard/${orgSlug}/${projectId}`} className="text-[10px] font-bold text-[var(--isc-dark-sage)]/40 hover:text-[var(--isc-dark-sage)] uppercase tracking-[0.3em] transition-colors font-display">
              {project.name}
            </Link>
            <span className="text-[var(--isc-dark-sage)]/20 text-xs">/</span>
            <span className="text-[10px] font-bold text-[var(--isc-dark-sage)] uppercase tracking-[0.3em] font-display">
              Units
            </span>
          </div>
          <h1 className="text-4xl font-display font-bold text-[var(--isc-dark-sage)] tracking-tighter">
            Pipeline Control
          </h1>
          <p className="text-sm text-[var(--isc-dark-sage)]/50 font-body max-w-md">
            Composable signal processing DAGs. Filter, transform, and route signals through configurable pipeline units.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link href={`/dashboard/${orgSlug}/${projectId}/units/definitions`}>
            <Button variant="outline" className="h-12 border-[var(--isc-dark-sage)]/10 text-[var(--isc-dark-sage)] font-bold tracking-widest uppercase text-[10px] px-6 rounded-xl bg-white/50 hover:bg-white shadow-sm">
              <Cpu className="mr-2 size-4" />
              Unit_Registry
            </Button>
          </Link>
          <Link href={`/dashboard/${orgSlug}/${projectId}/units/new`}>
            <Button className="h-12 bg-[var(--isc-dark-sage)] text-[var(--isc-sage)] font-bold tracking-[0.2em] uppercase text-[10px] px-8 rounded-xl shadow-2xl hover:scale-[1.02] transition-all hover:shadow-[var(--isc-sage)]/10">
              <Plus className="mr-2 size-4" />
              New_Pipeline()
            </Button>
          </Link>
        </div>
      </section>

      {/* Metrics */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-5">
        <MetricCard icon={<Cpu className="size-4" />} label="Total Pipelines" value={totalPipelines.toString()} detail="Configured" />
        <MetricCard icon={<Play className="size-4" />} label="Active" value={activePipelines.toString()} detail="Deployed & running" highlight />
        <MetricCard icon={<GitBranch className="size-4" />} label="Drafts" value={draftPipelines.toString()} detail="In development" />
        <MetricCard icon={<BarChart3 className="size-4" />} label="Total Runs" value={totalRuns.toLocaleString()} detail="Executions all-time" />
      </section>

      {/* Pipeline List */}
      <section className="space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="text-[10px] font-display font-bold uppercase tracking-[0.3em] text-[var(--isc-dark-sage)]/60">
            Pipeline_Registry
          </h2>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="border-[var(--isc-dark-sage)]/10 text-[var(--isc-dark-sage)]/40 text-[9px] uppercase tracking-widest font-bold py-1">
              {totalPipelines} entries
            </Badge>
          </div>
        </div>

        {project.pipelines.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {project.pipelines.map(pipeline => {
              const lastRun = pipeline.runs[0];
              const nodeCount = Array.isArray((pipeline.graph as any)?.nodes) ? (pipeline.graph as any).nodes.length : 0;
              const edgeCount = Array.isArray((pipeline.graph as any)?.edges) ? (pipeline.graph as any).edges.length : 0;

              return (
                <Link
                  key={pipeline.id}
                  href={`/dashboard/${orgSlug}/${projectId}/units/${pipeline.id}`}
                  className="group block"
                >
                  <Card className="border-none bg-white/60 shadow-sm ring-1 ring-[var(--isc-dark-sage)]/5 h-full transition-all hover:bg-white hover:ring-[var(--isc-sage)] hover:shadow-xl hover:-translate-y-1 overflow-hidden">
                    <CardContent className="p-0">
                      {/* Status bar */}
                      <div className={`h-1 ${pipeline.status === "ACTIVE" ? "bg-green-500" : pipeline.status === "DRAFT" ? "bg-amber-400" : "bg-[var(--isc-dark-sage)]/10"}`} />

                      <div className="p-5 space-y-4">
                        {/* Title Row */}
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2.5 mb-1.5">
                              <div className="size-8 rounded-lg bg-[var(--isc-canvas)] flex items-center justify-center text-[var(--isc-dark-sage)] transition-all group-hover:bg-[var(--isc-sage)] group-hover:text-[var(--isc-dark-sage)]">
                                <Cpu className="size-4" />
                              </div>
                              <div className="min-w-0 flex-1">
                                <h3 className="text-sm font-display font-bold text-[var(--isc-dark-sage)] truncate group-hover:text-[var(--isc-dark-sage)]">
                                  {pipeline.name}
                                </h3>
                              </div>
                            </div>
                          </div>
                          <StatusBadge status={pipeline.status} />
                        </div>

                        {/* Stats Row */}
                        <div className="grid grid-cols-3 gap-3">
                          <StatItem label="Nodes" value={nodeCount.toString()} />
                          <StatItem label="Version" value={`v${pipeline.version}`} />
                          <StatItem label="Runs" value={pipeline._count.runs.toLocaleString()} />
                        </div>

                        {/* Last Run */}
                        <div className="flex items-center justify-between pt-1 border-t border-[var(--isc-dark-sage)]/5">
                          {lastRun ? (
                            <div className="flex items-center gap-2">
                              <RunStatusIcon status={lastRun.status} />
                              <span className="text-[9px] font-mono text-[var(--isc-dark-sage)]/40 uppercase">
                                {lastRun.durationMs ? `${lastRun.durationMs}ms` : "running"}
                              </span>
                              <span className="text-[9px] font-mono text-[var(--isc-dark-sage)]/30">
                                {new Date(lastRun.startedAt).toLocaleDateString()}
                              </span>
                            </div>
                          ) : (
                            <span className="text-[9px] font-mono text-[var(--isc-dark-sage)]/30 uppercase">
                              No runs yet
                            </span>
                          )}
                          <ChevronRight className="size-3.5 text-[var(--isc-dark-sage)]/10 group-hover:text-[var(--isc-sage)] transition-all transform group-hover:translate-x-1" />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>
        ) : (
          <Card className="border-none bg-white/40 shadow-sm ring-1 ring-[var(--isc-dark-sage)]/5 overflow-hidden">
            <CardContent className="py-20 text-center space-y-6">
              <div className="size-16 rounded-2xl bg-[var(--isc-canvas)] flex items-center justify-center mx-auto">
                <Cpu className="size-8 text-[var(--isc-dark-sage)]/30" />
              </div>
              <div className="space-y-2">
                <h3 className="text-sm font-display font-bold text-[var(--isc-dark-sage)] uppercase tracking-widest">
                  No Pipelines Yet
                </h3>
                <p className="text-[11px] text-[var(--isc-dark-sage)]/40 font-body max-w-sm mx-auto leading-relaxed">
                  Create your first pipeline to start composing signal processing DAGs with drag-and-drop units.
                </p>
              </div>
              <Link href={`/dashboard/${orgSlug}/${projectId}/units/new`}>
                <Button className="bg-[var(--isc-dark-sage)] text-[var(--isc-sage)] font-bold tracking-[0.2em] uppercase text-[10px] px-8 rounded-xl shadow-2xl hover:scale-[1.02] transition-all">
                  <Plus className="mr-2 size-4" />
                  Create_First_Pipeline()
                </Button>
              </Link>
            </CardContent>
          </Card>
        )}
      </section>

      {/* Info Section */}
      <section>
        <Card className="border-none bg-[var(--isc-dark-sage)] shadow-2xl ring-1 ring-white/10 overflow-hidden relative">
          <div className="absolute top-0 right-0 w-40 h-40 bg-white/5 rounded-bl-[100px] -mr-10 -mt-10" />
          <CardContent className="p-8 relative z-10">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <InfoBlock
                icon={<Zap className="size-5" />}
                title="DAG Execution"
                description="Pipelines execute as directed acyclic graphs. Each unit processes the signal and passes it to the next."
              />
              <InfoBlock
                icon={<GitBranch className="size-5" />}
                title="Shadow Mode"
                description="Test pipeline changes against live traffic without affecting production signal flow."
              />
              <InfoBlock
                icon={<Activity className="size-5" />}
                title="Live Monitoring"
                description="Real-time signal flow visualization with execution metrics and error tracking per node."
              />
            </div>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}

function MetricCard({ icon, label, value, detail, highlight }: {
  icon: React.ReactNode; label: string; value: string; detail: string; highlight?: boolean;
}) {
  return (
    <Card className={`border-none shadow-sm transition-all hover:shadow-md hover:-translate-y-1 overflow-hidden ring-1 ${highlight ? "bg-[var(--isc-dark-sage)] ring-white/10" : "bg-white ring-[var(--isc-dark-sage)]/5"}`}>
      <CardContent className="p-5">
        <div className={`flex items-center justify-between mb-3 ${highlight ? "text-[var(--isc-sage)]/40" : "text-[var(--isc-dark-sage)]/20"}`}>
          {icon}
        </div>
        <div className="space-y-1">
          <CardTitle className={`text-2xl font-display font-bold tracking-tight ${highlight ? "text-[var(--isc-sage)]" : "text-[var(--isc-dark-sage)]"}`}>
            {value}
          </CardTitle>
          <p className={`text-[9px] uppercase font-bold tracking-[0.2em] ${highlight ? "text-[var(--isc-sage)]/60" : "text-[var(--isc-dark-sage)]/40"}`}>
            {label}
          </p>
          <p className={`text-[8px] font-medium uppercase tracking-widest ${highlight ? "text-[var(--isc-sage)]/30" : "text-[var(--isc-sage)]"}`}>
            {detail}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

function StatusBadge({ status }: { status: string }) {
  const config = {
    ACTIVE: { bg: "bg-green-500/10", text: "text-green-700", dot: "bg-green-500", label: "Active" },
    DRAFT: { bg: "bg-amber-500/10", text: "text-amber-700", dot: "bg-amber-400", label: "Draft" },
    ARCHIVED: { bg: "bg-gray-100", text: "text-gray-500", dot: "bg-gray-400", label: "Archived" },
  }[status] ?? { bg: "bg-gray-100", text: "text-gray-500", dot: "bg-gray-400", label: status };

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[9px] font-bold uppercase tracking-widest ${config.bg} ${config.text}`}>
      <span className={`size-1.5 rounded-full ${config.dot} ${status === "ACTIVE" ? "animate-pulse" : ""}`} />
      {config.label}
    </span>
  );
}

function StatItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="text-center">
      <div className="text-sm font-display font-bold text-[var(--isc-dark-sage)]">{value}</div>
      <div className="text-[8px] font-bold text-[var(--isc-dark-sage)]/30 uppercase tracking-widest">{label}</div>
    </div>
  );
}

function RunStatusIcon({ status }: { status: string }) {
  switch (status) {
    case "SUCCESS": return <CheckCircle2 className="size-3 text-green-500" />;
    case "FAILED": return <XCircle className="size-3 text-red-500" />;
    case "RUNNING": return <Play className="size-3 text-blue-500 animate-pulse" />;
    default: return <Pause className="size-3 text-gray-400" />;
  }
}

function InfoBlock({ icon, title, description }: { icon: React.ReactNode; title: string; description: string }) {
  return (
    <div className="space-y-3">
      <div className="size-10 rounded-lg bg-white/10 flex items-center justify-center text-[var(--isc-sage)]">
        {icon}
      </div>
      <h3 className="text-xs font-display font-bold text-white uppercase tracking-widest">{title}</h3>
      <p className="text-[11px] text-white/50 font-body leading-relaxed">{description}</p>
    </div>
  );
}
