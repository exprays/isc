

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
  ArrowRight,
  Clock,
  CheckCircle2,
  XCircle,
  Pause,
  BarChart3,
  History,
  Settings,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Cube, CubeIcon } from "@/components/ui/phosphor-icons";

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
    <div className="max-w-7xl mx-auto space-y-10 pb-20 animate-in fade-in duration-500 px-4 md:px-0">
      {/* Breadcrumbs */}
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink render={<Link href="/dashboard" className="text-[10px] uppercase tracking-widest font-bold" />}>
              Dashboard
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbLink render={<Link href={`/dashboard/${orgSlug}`} className="text-[10px] uppercase tracking-widest font-bold" />}>
              {orgSlug}
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbLink render={<Link href={`/dashboard/${orgSlug}/${projectId}`} className="text-[10px] uppercase tracking-widest font-bold" />}>
              {project.name}
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage className="text-[10px] uppercase tracking-widest font-bold text-[var(--isc-dark-sage)]">Units</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
      {/* Header */}
      <section className="flex flex-col lg:flex-row justify-between items-start lg:items-end gap-6 relative mt-4">
        <div className="absolute -top-12 -right-4 text-[80px] md:text-[120px] font-display font-black text-[var(--isc-dark-sage)]/[0.03] select-none pointer-events-none">
          PIPELINES
        </div>

        <div className="space-y-4 relative z-10">
          <div className="flex items-center gap-4">
            <Cube className="size-10 md:size-14 text-[var(--isc-dark-sage)]" />
            <h1 className="text-4xl md:text-6xl font-display font-black text-[var(--isc-dark-sage)] tracking-tighter uppercase leading-none mt-1">
              Units
            </h1>
          </div>
          <p className="text-[var(--isc-dark-sage)]/60 font-medium text-sm md:text-base max-w-xl leading-relaxed">
            Composable signal processing DAGs. Filter, transform, and route signals through configurable pipeline units.
          </p>
        </div>

        <div className="flex items-center gap-3 relative z-10 w-full lg:w-auto">
          <Link href={`/dashboard/${orgSlug}/${projectId}/units/definitions`} className="flex-1 lg:flex-none">
            <Button variant="outline" className="w-full lg:w-auto h-12 border-2 border-[var(--isc-dark-sage)]/10 text-[var(--isc-dark-sage)] font-bold tracking-widest uppercase text-[9px] px-6 rounded-none bg-white hover:bg-[var(--isc-canvas)] hover:border-[var(--isc-dark-sage)]/30 shadow-sm transition-all">
              <Cpu className="mr-2 size-4" />
              Unit_Registry
            </Button>
          </Link>
          <Link href={`/dashboard/${orgSlug}/${projectId}/units/new`} className="flex-1 lg:flex-none">
            <Button className="w-full lg:w-auto h-12 border-2 border-[var(--isc-dark-sage)] bg-[var(--isc-dark-sage)] text-[var(--isc-sage)] font-bold tracking-[0.2em] uppercase text-[9px] px-8 rounded-none shadow-xl hover:bg-[var(--isc-near-black)] hover:border-[var(--isc-near-black)] transition-all group">
              <Plus className="mr-2 size-4" />
              New_Pipeline()
            </Button>
          </Link>
        </div>
      </section>

      {/* Metrics */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-5">
        <MetricCard icon={<Cpu className="size-4" />} label="Total Pipelines" value={totalPipelines.toString()} detail="Configured" />
        <MetricCard icon={<Play className="size-4" />} label="Active" value={activePipelines.toString()} detail="Deployed" highlight />
        <MetricCard icon={<GitBranch className="size-4" />} label="Drafts" value={draftPipelines.toString()} detail="In development" />
        <MetricCard icon={<BarChart3 className="size-4" />} label="Total Runs" value={totalRuns.toLocaleString()} detail="Executions" />
      </section>

      {/* Pipeline List */}
      <section className="space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="text-[10px] font-display font-bold uppercase tracking-[0.3em] text-[var(--isc-dark-sage)]/60">
            Pipeline_Registry
          </h2>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="rounded-none border-[var(--isc-dark-sage)]/10 text-[var(--isc-dark-sage)]/40 text-[9px] uppercase tracking-widest font-bold py-1">
              {totalPipelines} entries
            </Badge>
          </div>
        </div>

        {project.pipelines.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {project.pipelines.map(pipeline => {
              const lastRun = pipeline.runs[0];
              const nodeCount = Array.isArray((pipeline.graph as any)?.nodes) ? (pipeline.graph as any).nodes.length : 0;

              return (
                <div key={pipeline.id} className="group block">
                  <Card className="rounded-none border border-[var(--isc-dark-sage)]/10 bg-white shadow-sm hover:shadow-md transition-all relative overflow-hidden">
                    <CardContent className="p-4">
                      <Link href={`/dashboard/${orgSlug}/${projectId}/units/${pipeline.id}`} className="space-y-4 block">
                        <div className="flex items-start justify-between">
                          <div className="flex items-center gap-3">
                            <div className="size-10 rounded-none bg-[var(--isc-canvas)] flex items-center justify-center shrink-0 border border-[var(--isc-dark-sage)]/5">
                              <Cpu className="size-5 text-[var(--isc-dark-sage)]/60" />
                            </div>
                            <div>
                              <h3 className="text-sm font-display font-bold text-[var(--isc-dark-sage)] group-hover:text-[var(--isc-sage)] transition-colors line-clamp-1">
                                {pipeline.name}
                              </h3>
                              <div className="text-[9px] font-mono text-[var(--isc-dark-sage)]/30 uppercase tracking-widest mt-0.5">
                                ID: {pipeline.id.slice(0, 8)}
                              </div>
                            </div>
                          </div>
                          <StatusBadge status={pipeline.status} />
                        </div>

                        <div className="grid grid-cols-3 gap-2 border-t border-b border-[var(--isc-dark-sage)]/5 py-3">
                          <StatItem label="Nodes" value={nodeCount.toString()} />
                          <StatItem label="Version" value={`v${pipeline.version}`} />
                          <StatItem label="Runs" value={pipeline._count.runs.toLocaleString()} />
                        </div>

                        <div className="flex items-center justify-between">
                          {lastRun ? (
                            <div className="flex items-center gap-2">
                              <RunStatusIcon status={lastRun.status} />
                              <span className="text-[9px] font-mono text-[var(--isc-dark-sage)]/50 uppercase font-bold tracking-tighter">
                                {lastRun.durationMs ? `${lastRun.durationMs}ms` : "running"}
                              </span>
                              <span className="text-[9px] font-mono text-[var(--isc-dark-sage)]/30 font-bold">
                                / {new Date(lastRun.startedAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                              </span>
                            </div>
                          ) : (
                            <span className="text-[9px] font-mono text-[var(--isc-dark-sage)]/30 uppercase font-bold tracking-widest">
                              No_Executions
                            </span>
                          )}
                          <ArrowRight className="size-3 text-[var(--isc-dark-sage)]/20 group-hover:text-[var(--isc-sage)] transition-all transform group-hover:translate-x-1" />
                        </div>
                      </Link>

                      {/* Quick Actions */}
                      <div className="flex items-center gap-1.5 pt-3 mt-4 border-t border-[var(--isc-dark-sage)]/5">
                        <Link
                          href={`/dashboard/${orgSlug}/${projectId}/units/${pipeline.id}/runs`}
                          className="flex items-center gap-1.5 px-2 py-1 rounded-sm bg-[var(--isc-canvas)] hover:bg-[var(--isc-sage)]/20 text-[8px] font-bold text-[var(--isc-dark-sage)]/40 hover:text-[var(--isc-dark-sage)] uppercase tracking-widest transition-colors"
                        >
                          <BarChart3 className="size-3" />
                          Runs
                        </Link>
                        <Link
                          href={`/dashboard/${orgSlug}/${projectId}/units/${pipeline.id}/commits`}
                          className="flex items-center gap-1.5 px-2 py-1 rounded-sm bg-[var(--isc-canvas)] hover:bg-[var(--isc-sage)]/20 text-[8px] font-bold text-[var(--isc-dark-sage)]/40 hover:text-[var(--isc-dark-sage)] uppercase tracking-widest transition-colors"
                        >
                          <History className="size-3" />
                          History
                        </Link>
                        <Link
                          href={`/dashboard/${orgSlug}/${projectId}/units/${pipeline.id}/settings`}
                          className="flex items-center gap-1.5 px-2 py-1 rounded-sm bg-[var(--isc-canvas)] hover:bg-[var(--isc-sage)]/20 text-[8px] font-bold text-[var(--isc-dark-sage)]/40 hover:text-[var(--isc-dark-sage)] uppercase tracking-widest transition-colors"
                        >
                          <Settings className="size-3" />
                          Settings
                        </Link>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              );
            })}
          </div>
        ) : (
          <Card className="rounded-none border border-dashed border-[var(--isc-dark-sage)]/20 bg-white/40 shadow-sm">
            <CardContent className="py-16 text-center space-y-6">
              <div className="size-12 rounded-none bg-[var(--isc-canvas)] flex items-center justify-center mx-auto border border-[var(--isc-dark-sage)]/5">
                <Cpu className="size-6 text-[var(--isc-dark-sage)]/20" />
              </div>
              <div className="space-y-1">
                <h3 className="text-[11px] font-display font-bold text-[var(--isc-dark-sage)] uppercase tracking-[0.3em]">
                  No_Pipelines_Detected
                </h3>
                <p className="text-[10px] text-[var(--isc-dark-sage)]/40 font-body max-w-xs mx-auto leading-relaxed">
                  Compose your first signal processing DAG.
                </p>
              </div>
              <Link href={`/dashboard/${orgSlug}/${projectId}/units/new`}>
                <Button className="bg-[var(--isc-dark-sage)] text-[var(--isc-sage)] font-bold tracking-[0.3em] uppercase text-[9px] h-9 px-8 rounded-none shadow-lg">
                  <Plus className="mr-2 size-3.5" />
                  Initialize_Pipeline()
                </Button>
              </Link>
            </CardContent>
          </Card>
        )}
      </section>

      {/* Info Section */}
      <section>
        <Card className="rounded-none border border-[var(--isc-dark-sage)]/10 bg-[var(--isc-dark-sage)] shadow-2xl overflow-hidden relative">
          <div className="absolute top-0 right-0 w-40 h-40 bg-white/5 rounded-none -mr-10 -mt-10" />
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
    <Card className={`rounded-none border-2 border-[var(--isc-dark-sage)]/10 shadow-sm transition-all overflow-hidden ${highlight ? "bg-[var(--isc-dark-sage)] text-[var(--isc-sage)] border-[var(--isc-dark-sage)]" : "bg-white"}`}>
      <CardContent className="p-5">
        <div className={`flex items-center justify-between mb-6 ${highlight ? "text-[var(--isc-sage)]" : "text-[var(--isc-dark-sage)]"}`}>
          <div className={`w-8 h-8 flex items-center justify-center border ${highlight ? "border-[var(--isc-sage)]/30 bg-[var(--isc-sage)]/10" : "border-[var(--isc-dark-sage)]/10 bg-[var(--isc-canvas)]"}`}>
            {icon}
          </div>
          <div className={`text-[9px] font-display uppercase tracking-[0.3em] font-bold ${highlight ? "opacity-60" : "opacity-40"}`}>{detail}</div>
        </div>
        <div className="space-y-2">
          <div className="text-4xl font-display font-black tracking-tighter leading-none">{value}</div>
          <div className={`text-[10px] font-display font-bold uppercase tracking-[0.2em] ${highlight ? "opacity-60" : "opacity-40"}`}>{label}</div>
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
    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-none text-[8px] font-bold uppercase tracking-[0.2em] border border-[var(--isc-dark-sage)]/10 ${config.bg} ${config.text}`}>
      <span className={`size-1 rounded-none ${config.dot} ${status === "ACTIVE" ? "animate-pulse" : ""}`} />
      {config.label}
    </span>
  );
}

function StatItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="space-y-1 text-center border-r border-[var(--isc-dark-sage)]/5 last:border-0">
      <div className="text-sm font-display font-bold text-[var(--isc-dark-sage)] tracking-tight leading-none">{value}</div>
      <div className="text-[8px] font-display font-bold text-[var(--isc-dark-sage)]/30 uppercase tracking-widest">{label}</div>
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
      <div className="size-10 rounded-none bg-white/10 flex items-center justify-center text-[var(--isc-sage)] border border-white/5">
        {icon}
      </div>
      <h3 className="text-xs font-display font-bold text-white uppercase tracking-widest">{title}</h3>
      <p className="text-[11px] text-white/50 font-body leading-relaxed">{description}</p>
    </div>
  );
}
