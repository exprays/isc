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
      _count: {
        select: { signals: true, pipelines: true }
      }
    }
  });

  if (!project) {
    notFound();
  }

  return (
    <div className="space-y-12 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex justify-between items-start">
        <div>
          <div className="text-[10px] font-bold text-[var(--isc-dark-sage)]/30 uppercase tracking-[0.3em] mb-2 font-display">
            Project_Node_Overview
          </div>
          <h1 className="text-4xl font-display font-bold text-[var(--isc-dark-sage)] tracking-tight">
            {project.name}
          </h1>
          <div className="mt-4 flex items-center gap-4">
            <div className="bg-white border border-[var(--isc-dark-sage)]/10 px-3 py-1 rounded text-[10px] font-mono flex items-center gap-2">
              <span className="text-[var(--isc-dark-sage)]/30">INGEST_KEY:</span>
              <span className="text-[var(--isc-dark-sage)]">{project.ingestKey}</span>
              <button className="text-[var(--isc-sage)] hover:text-[var(--isc-dark-sage)] cursor-pointer">📋</button>
            </div>
            <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                <span className="text-[10px] uppercase tracking-widest font-bold text-[var(--isc-dark-sage)]/40">Status: Active</span>
            </div>
          </div>
        </div>
        
        <div className="flex gap-3">
            <Link 
              href={`/dashboard/${orgSlug}/${projectId}/signals`}
              className="px-6 py-3 bg-[var(--isc-dark-sage)] text-[var(--isc-sage)] font-display text-[10px] uppercase tracking-widest font-bold shadow-xl hover:shadow-[var(--isc-sage)]/20 transition-all hover:-translate-y-0.5 active:translate-y-0"
            >
              Check_Stream()
            </Link>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <MetricCard label="Total_Signals" value={project._count.signals} trend="+12% Since yesterday" />
        <MetricCard label="Active_Units" value={project._count.pipelines} trend="Healthy" />
        <MetricCard label="Ingest_Latency" value="12ms" trend="Optimal" />
      </div>

      {/* Main Content Areas */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Units Quick Access */}
        <div className="bg-white border border-[var(--isc-dark-sage)]/5 p-8 relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-[var(--isc-sage)]/5 rounded-bl-full group-hover:bg-[var(--isc-sage)]/10 transition-colors" />
          <h2 className="text-xl font-display font-bold text-[var(--isc-dark-sage)] mb-6 flex items-center gap-3">
             <span className="text-2xl">⚗️</span> Units_Deployment
          </h2>
          <p className="text-sm text-[var(--isc-dark-sage)]/60 mb-8 max-w-sm">
            Manage your signal processing units. Transformers, filters, and routing logic are all defined here.
          </p>
          <Link 
            href={`/dashboard/${orgSlug}/${projectId}/units`}
            className="text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--isc-dark-sage)] underline hover:text-[var(--isc-sage)] transition-colors"
          >
            Configure_Units →
          </Link>
        </div>

        {/* Labs Quick Access */}
        <div className="bg-white border border-[var(--isc-dark-sage)]/5 p-8 relative overflow-hidden group">
           <div className="absolute top-0 right-0 w-24 h-24 bg-[var(--isc-sage)]/5 rounded-bl-full group-hover:bg-[var(--isc-sage)]/10 transition-colors" />
           <h2 className="text-xl font-display font-bold text-[var(--isc-dark-sage)] mb-6 flex items-center gap-3">
             <span className="text-2xl">🧪</span> Signal_Labs
          </h2>
          <p className="text-sm text-[var(--isc-dark-sage)]/60 mb-8 max-w-sm">
             Draft assertions, test pipeline logic with historical snapshots, and simulate chaos events.
          </p>
          <Link 
            href={`/dashboard/${orgSlug}/${projectId}/labs`}
            className="text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--isc-dark-sage)] underline hover:text-[var(--isc-sage)] transition-colors"
          >
            Open_Lab_Session →
          </Link>
        </div>
      </div>

      {/* Recent Activity Placeholder */}
      <div className="bg-white border border-[var(--isc-dark-sage)]/5 p-8">
          <h2 className="text-sm font-display font-bold text-[var(--isc-dark-sage)]/40 uppercase tracking-[0.3em] mb-8">System_Audit_Log</h2>
          <div className="space-y-4 opacity-50">
             <div className="flex justify-between text-xs font-mono border-b border-[var(--isc-dark-sage)]/5 pb-2">
                <span className="text-[var(--isc-dark-sage)]">SIGNAL_INGESTED</span>
                <span className="text-[var(--isc-dark-sage)]/40">2 minutes ago</span>
             </div>
             <div className="flex justify-between text-xs font-mono border-b border-[var(--isc-dark-sage)]/5 pb-2">
                <span className="text-[var(--isc-dark-sage)]">UNIT_STATUS_CHECK_PASS</span>
                <span className="text-[var(--isc-dark-sage)]/40">15 minutes ago</span>
             </div>
             <div className="flex justify-between text-xs font-mono border-b border-[var(--isc-dark-sage)]/5 pb-2">
                <span className="text-[var(--isc-dark-sage)]">OPERATOR_JOINED_NODE</span>
                <span className="text-[var(--isc-dark-sage)]/40">1 hour ago</span>
             </div>
          </div>
      </div>
    </div>
  );
}

function MetricCard({ label, value, trend }: { label: string; value: string | number; trend: string }) {
  return (
    <div className="bg-white p-6 border border-[var(--isc-dark-sage)]/5 hover:border-[var(--isc-sage)] transition-colors group">
      <div className="text-[10px] font-bold text-[var(--isc-dark-sage)]/30 uppercase tracking-[0.2em] mb-4 group-hover:text-[var(--isc-sage)] transition-colors">
        {label}
      </div>
      <div className="text-3xl font-display font-bold text-[var(--isc-dark-sage)] mb-2 tracking-tight">
        {value}
      </div>
      <div className="text-[9px] font-bold uppercase tracking-wider text-[var(--isc-sage)]">
        // {trend}
      </div>
    </div>
  );
}
