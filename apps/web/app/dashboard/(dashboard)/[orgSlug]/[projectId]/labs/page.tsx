"use client"

import { useParams } from "next/navigation";
import { Flask, Plus, TestTube, Microscope, Warning, Clock, ShareNetwork, ChartLineUp } from "@phosphor-icons/react";
import Link from "next/link";

export default function LabsPage() {
    const params = useParams();
    const orgSlug = params.orgSlug as string;
    const projectId = params.projectId as string;

    const activeSessions = [
        { id: "lab-992", name: "Regression_Assertion_Test", created: "2 hours ago", status: "Active", assertions: 12 },
        { id: "lab-841", name: "Chaos_Simulation_Alpha", created: "1 day ago", status: "Archived", assertions: 4 },
    ];

    return (
        <div className="space-y-12 animate-in fade-in duration-700">
            {/* Header */}
            <div className="flex justify-between items-end">
                <div>
                    <div className="text-[10px] font-bold text-[var(--isc-dark-sage)]/30 uppercase tracking-[0.3em] mb-2 font-display">
                        Signal_Assertion_Environment
                    </div>
                    <h1 className="text-4xl font-display font-bold text-[var(--isc-dark-sage)] tracking-tight">
                        Signal Labs
                    </h1>
                </div>
                <button className="flex items-center gap-2 bg-[var(--isc-dark-sage)] text-[var(--isc-sage)] font-display text-[10px] uppercase tracking-widest font-bold px-6 py-3 rounded shadow-xl hover:shadow-[var(--isc-sage)]/20 transition-all hover:scale-[1.02]">
                    <TestTube size={14} weight="bold" /> Start_New_Lab_Session()
                </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Lab Sessions */}
                <div className="lg:col-span-2 space-y-6">
                    <div className="flex items-center gap-4 mb-4">
                        <Clock size={16} className="text-[var(--isc-dark-sage)]/20" />
                        <h2 className="text-xs font-bold text-[var(--isc-dark-sage)]/40 uppercase tracking-[0.2em] font-display">Recent_Internal_Experiments</h2>
                    </div>
                    
                    <div className="space-y-4">
                        {activeSessions.map((session) => (
                            <div key={session.id} className="group p-6 bg-white border border-[var(--isc-dark-sage)]/5 hover:border-[var(--isc-sage)] transition-all flex justify-between items-center relative overflow-hidden">
                                <div className="absolute top-0 left-0 w-1 h-full bg-[var(--isc-sage)] opacity-0 group-hover:opacity-100 transition-opacity" />
                                
                                <div className="flex gap-6 items-center">
                                    <div className="w-10 h-10 rounded bg-[var(--isc-canvas)] flex items-center justify-center text-[var(--isc-dark-sage)] group-hover:text-[var(--isc-sage)] transition-colors">
                                        <Microscope size={20} weight="duotone" />
                                    </div>
                                    <div>
                                        <div className="flex items-center gap-3 mb-1">
                                            <h3 className="text-lg font-display font-bold text-[var(--isc-dark-sage)] group-hover:text-[var(--isc-sage)] transition-colors tracking-tight">{session.name}</h3>
                                            <span className={`px-1.5 py-0.5 rounded-[2px] text-[8px] font-bold tracking-widest ${session.status === 'Active' ? 'bg-[var(--isc-sage)] text-[var(--isc-dark-sage)]' : 'bg-[var(--isc-dark-sage)]/5 text-[var(--isc-dark-sage)]/30'}`}>
                                                {session.status.toUpperCase()}
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-4 text-[10px] font-mono text-[var(--isc-dark-sage)]/40 font-bold">
                                            <span>ID: {session.id}</span>
                                            <span>•</span>
                                            <span>{session.assertions} Assertions Defined</span>
                                        </div>
                                    </div>
                                </div>

                                <div className="flex gap-4 items-center">
                                    <div className="text-right hidden sm:block">
                                        <div className="text-[10px] font-bold text-[var(--isc-dark-sage)]/30 font-mono tracking-widest uppercase mb-1">Last Access</div>
                                        <div className="text-[11px] font-bold text-[var(--isc-dark-sage)]">{session.created}</div>
                                    </div>
                                    <button className="p-3 rounded-lg bg-[var(--isc-canvas)] text-[var(--isc-dark-sage)] hover:bg-[var(--isc-dark-sage)] hover:text-[var(--isc-sage)] transition-all">
                                        <ShareNetwork size={18} />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Sidebar Stats / Info */}
                <div className="space-y-6">
                    <div className="bg-[var(--isc-dark-sage)] text-[var(--isc-sage)] p-8 relative overflow-hidden">
                        <div className="absolute -right-8 -top-8 w-40 h-40 bg-[var(--isc-sage)]/5 rounded-full" />
                        <ChartLineUp size={48} weight="thin" className="mb-6 opacity-20" />
                        <h2 className="text-xl font-display font-bold mb-4 tracking-tight leading-none italic">
                            Run faster with <br />
                            Engineered Assertions.
                        </h2>
                        <p className="text-sm opacity-60 leading-relaxed mb-6 font-display font-bold">
                            // Signal Labs allows you to draft SIGIL assertions and validate them against real historical data before promoting to production.
                        </p>
                        <ul className="space-y-3 text-[10px] font-bold tracking-widest uppercase opacity-40 font-mono">
                            <li className="flex items-center gap-2">► No side-effects</li>
                            <li className="flex items-center gap-2">► Pure transformation</li>
                            <li className="flex items-center gap-2">► Sub-millisecond latent</li>
                        </ul>
                    </div>

                    <div className="p-6 border border-[var(--isc-alert)]/10 bg-[var(--isc-alert)]/5 flex gap-4">
                        <Warning size={20} className="text-[var(--isc-alert)] shrink-0 mt-0.5" weight="fill" />
                        <div>
                             <h4 className="text-[10px] font-bold text-[var(--isc-alert)] uppercase tracking-widest mb-1">Chaos_Warning</h4>
                             <p className="text-[11px] text-[var(--isc-alert)]/60 font-display font-bold leading-tight">
                                Chaos simulation can only be performed on SNAPSHOT data. Production routing is never targeted.
                             </p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
