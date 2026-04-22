import prisma from "@/lib/prisma";
import { createClient } from "@/lib/supabase/server";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Settings, History, Play, BarChart3, Cpu } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PipelineBuilderWrapper } from "@/components/pipeline/PipelineBuilderWrapper";

export default async function PipelineDetailPage(props: {
  params: Promise<{ orgSlug: string; projectId: string; pipelineId: string }>;
}) {
  const { orgSlug, projectId, pipelineId } = await props.params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/sign-in");

  const pipeline = await prisma.pipeline.findUnique({
    where: { id: pipelineId },
    include: {
      project: {
        include: {
          org: { include: { members: { where: { userId: user.id } } } },
        },
      },
      _count: { select: { runs: true, commits: true } },
    },
  });

  if (!pipeline || pipeline.project.org.members.length === 0) notFound();

  const graph = pipeline.graph as { nodes: any[]; edges: any[] } | null;

  return (
    <div className="flex flex-col h-screen -m-8 overflow-hidden">
      {/* Top Navigation Bar */}
      <div className="flex items-center justify-between px-6 py-3 border-b border-[var(--isc-dark-sage)]/10 bg-white/80 backdrop-blur-sm flex-shrink-0">
        <div className="flex items-center gap-4">
          <Link
            href={`/dashboard/${orgSlug}/${projectId}/units`}
            className="flex items-center gap-2 text-[10px] font-bold text-[var(--isc-dark-sage)]/40 hover:text-[var(--isc-dark-sage)] uppercase tracking-[0.2em] transition-colors font-display"
          >
            <ArrowLeft className="size-3" />
            Pipelines
          </Link>

          <div className="w-px h-5 bg-[var(--isc-dark-sage)]/10" />

          <div className="flex items-center gap-3">
            <div className="size-7 rounded-lg bg-[var(--isc-canvas)] flex items-center justify-center">
              <Cpu className="size-3.5 text-[var(--isc-dark-sage)]" />
            </div>
            <div>
              <h1 className="text-sm font-display font-bold text-[var(--isc-dark-sage)] tracking-tight">
                {pipeline.name}
              </h1>
            </div>
          </div>

          <StatusBadge status={pipeline.status} />
          <Badge variant="outline" className="border-[var(--isc-dark-sage)]/10 text-[var(--isc-dark-sage)]/40 text-[9px] uppercase tracking-widest font-bold py-0.5 font-mono">
            v{pipeline.version}
          </Badge>
        </div>

        <div className="flex items-center gap-2">
          <Link href={`/dashboard/${orgSlug}/${projectId}/units/${pipelineId}/runs`}>
            <Button variant="outline" size="sm" className="h-8 border-[var(--isc-dark-sage)]/10 text-[var(--isc-dark-sage)]/60 font-bold tracking-widest uppercase text-[9px] rounded-lg bg-white">
              <BarChart3 className="mr-1.5 size-3" />
              Runs ({pipeline._count.runs})
            </Button>
          </Link>
          <Link href={`/dashboard/${orgSlug}/${projectId}/units/${pipelineId}/commits`}>
            <Button variant="outline" size="sm" className="h-8 border-[var(--isc-dark-sage)]/10 text-[var(--isc-dark-sage)]/60 font-bold tracking-widest uppercase text-[9px] rounded-lg bg-white">
              <History className="mr-1.5 size-3" />
              History ({pipeline._count.commits})
            </Button>
          </Link>
          <Link href={`/dashboard/${orgSlug}/${projectId}/units/${pipelineId}/settings`}>
            <Button variant="outline" size="sm" className="h-8 border-[var(--isc-dark-sage)]/10 text-[var(--isc-dark-sage)]/60 font-bold tracking-widest uppercase text-[9px] rounded-lg bg-white">
              <Settings className="mr-1.5 size-3" />
              Settings
            </Button>
          </Link>
        </div>
      </div>

      {/* Pipeline Builder Canvas */}
      <div className="flex-1 overflow-hidden">
        <PipelineBuilderWrapper
          pipelineId={pipelineId}
          projectId={projectId}
          orgSlug={orgSlug}
          pipelineName={pipeline.name}
          pipelineStatus={pipeline.status}
          initialGraph={graph ?? { nodes: [], edges: [] }}
        />
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const config = {
    ACTIVE: { bg: "bg-green-500/10", text: "text-green-700", dot: "bg-green-500", label: "Active" },
    DRAFT: { bg: "bg-amber-500/10", text: "text-amber-700", dot: "bg-amber-400", label: "Draft" },
    ARCHIVED: { bg: "bg-gray-100", text: "text-gray-500", dot: "bg-gray-400", label: "Archived" },
  }[status] ?? { bg: "bg-gray-100", text: "text-gray-500", dot: "bg-gray-400", label: status };

  return (
    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-widest ${config.bg} ${config.text}`}>
      <span className={`size-1.5 rounded-full ${config.dot} ${status === "ACTIVE" ? "animate-pulse" : ""}`} />
      {config.label}
    </span>
  );
}
