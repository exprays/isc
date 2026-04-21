"use client"

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type Project = {
  id: string;
  name: string;
  ingestKey: string;
  _count: { signals: number; pipelines: number };
};

type Tenant = {
  id: string;
  name: string;
  slug: string;
  projects: Project[];
};

export function TenantOverviewClient({ tenant, orgSlug }: { tenant: Tenant; orgSlug: string }) {
  const [isCreating, setIsCreating] = useState(false);
  const [projectName, setProjectName] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleCreateProject(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);

    const res = await fetch("/api/projects", {
      method: "POST",
      body: JSON.stringify({ name: projectName, orgId: tenant.id }),
      headers: { "Content-Type": "application/json" },
    });

    if (res.ok) {
      setIsCreating(false);
      setProjectName("");
      router.refresh();
    } else {
      alert("Failed to create project");
    }
    setLoading(false);
  }

  return (
    <div className="space-y-12 animate-in fade-in duration-500">
      <div className="flex justify-between items-end">
        <div>
          <div className="text-[10px] font-bold text-[var(--isc-dark-sage)]/30 uppercase tracking-[0.3em] mb-2 font-display">
            Tenant_Overview
          </div>
          <h1 className="text-4xl font-display font-bold text-[var(--isc-dark-sage)] tracking-tight">
            {tenant.name}
          </h1>
        </div>
        <button 
          onClick={() => setIsCreating(true)}
          className="bg-[var(--isc-dark-sage)] text-[var(--isc-sage)] font-display text-[10px] uppercase tracking-widest font-bold px-6 py-3 rounded shadow-xl hover:shadow-[var(--isc-sage)]/20 transition-all hover:-translate-y-0.5 active:translate-y-0"
        >
          + Initialize_New_Project()
        </button>
      </div>

      {isCreating && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-[var(--isc-dark-sage)]/40 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white w-full max-w-md p-10 shadow-2xl relative overflow-hidden">
             <div className="absolute top-0 right-0 w-32 h-32 bg-[var(--isc-sage)]/10 rounded-bl-full -translate-y-16 translate-x-16" />
             <h2 className="text-2xl font-display font-bold text-[var(--isc-dark-sage)] mb-8">New_Project_Node</h2>
             <form onSubmit={handleCreateProject} className="space-y-6">
                <div className="space-y-1">
                  <label className="text-[10px] uppercase tracking-widest font-bold text-[var(--isc-near-black)]/40 ml-1 font-display">
                    PROJECT_NAME
                  </label>
                  <input 
                    type="text"
                    value={projectName}
                    onChange={(e) => setProjectName(e.target.value)}
                    placeholder="e.g. DATA_STREAM_DELTA"
                    required
                    autoFocus
                    className="w-full px-4 py-3 bg-[var(--isc-canvas)] border border-[var(--isc-dark-sage)]/10 focus:border-[var(--isc-sage)] outline-none font-display text-sm tracking-tight"
                  />
                </div>
                <div className="flex gap-4 pt-4">
                  <button 
                    type="submit" 
                    disabled={loading}
                    className="flex-1 py-4 bg-[var(--isc-dark-sage)] text-[var(--isc-sage)] font-display text-[10px] uppercase tracking-widest font-bold hover:opacity-90 disabled:opacity-50"
                  >
                    {loading ? "PROVISIONING..." : "DEPLOY_PROJECT()"}
                  </button>
                  <button 
                    type="button"
                    onClick={() => setIsCreating(false)}
                    className="flex-1 py-4 border border-[var(--isc-dark-sage)]/10 text-[var(--isc-dark-sage)]/60 font-display text-[10px] uppercase tracking-widest font-bold hover:bg-[var(--isc-canvas)]"
                  >
                    ABORT
                  </button>
                </div>
             </form>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {tenant.projects.map((project) => (
          <Link 
            key={project.id} 
            href={`/dashboard/${orgSlug}/${project.id}`}
            className="group block p-8 bg-white border border-[var(--isc-dark-sage)]/5 hover:border-[var(--isc-sage)] transition-all hover:shadow-2xl hover:-translate-y-1 relative overflow-hidden"
          >
            <div className="absolute top-0 right-0 w-32 h-32 bg-[var(--isc-sage)]/5 rounded-bl-full translate-x-12 -translate-y-12 group-hover:bg-[var(--isc-sage)]/10 transition-colors" />
            
            <div className="relative z-10">
              <div className="font-display text-[10px] font-bold text-[var(--isc-sage)] mb-2 tracking-widest flex justify-between items-center">
                <span>PROJECT_NODE</span>
                <span className="opacity-0 group-hover:opacity-100 transition-opacity">→</span>
              </div>
              <h3 className="text-2xl font-display font-bold text-[var(--isc-dark-sage)] mb-6 group-hover:text-[var(--isc-sage)] transition-colors truncate">{project.name}</h3>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 bg-[var(--isc-canvas)] rounded">
                  <div className="text-[8px] font-bold text-[var(--isc-dark-sage)]/30 uppercase tracking-widest mb-1">Signals</div>
                  <div className="text-sm font-display font-bold">{project._count.signals}</div>
                </div>
                <div className="p-3 bg-[var(--isc-canvas)] rounded">
                  <div className="text-[8px] font-bold text-[var(--isc-dark-sage)]/30 uppercase tracking-widest mb-1">Units</div>
                  <div className="text-sm font-display font-bold">{project._count.pipelines}</div>
                </div>
              </div>

              <div className="mt-8 pt-4 border-t border-[var(--isc-dark-sage)]/5 flex items-center justify-between">
                <div className="font-display text-[9px] text-[var(--isc-near-black)]/30 font-bold tracking-widest truncate max-w-[150px]">
                  KEY: {project.ingestKey.slice(0, 8)}...
                </div>
                <div className="text-[9px] font-bold uppercase tracking-widest text-[var(--isc-dark-sage)] underline opacity-40 group-hover:opacity-100 transition-opacity">
                  View_Stats_Internal
                </div>
              </div>
            </div>
          </Link>
        ))}

        {tenant.projects.length === 0 && (
          <div className="col-span-full py-24 text-center border-2 border-dashed border-[var(--isc-dark-sage)]/10 rounded-xl bg-white/40">
             <div className="text-[var(--isc-dark-sage)]/30 font-display font-bold uppercase tracking-[0.2em] mb-4">No_Active_Nodes_Found</div>
             <button 
                onClick={() => setIsCreating(true)}
                className="text-[10px] font-bold text-[var(--isc-dark-sage)] underline hover:text-[var(--isc-sage)] transition-colors uppercase tracking-[0.2em]"
             >
                Initialize_First_Project()
             </button>
          </div>
        )}
      </div>
    </div>
  );
}
