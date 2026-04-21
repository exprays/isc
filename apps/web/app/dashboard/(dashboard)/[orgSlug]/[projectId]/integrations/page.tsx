"use client"

import { useParams } from "next/navigation";
import { Plug, Plus, GithubLogo, SlackLogo, Globe, Lightning, ArrowsLeftRight, CheckCircle } from "@phosphor-icons/react";

export default function IntegrationsPage() {
    const params = useParams();
    const orgSlug = params.orgSlug as string;
    const projectId = params.projectId as string;

    const integrations = [
        { name: "GitHub", type: "Source", status: "Enabled", icon: GithubLogo, color: "#181717" },
        { name: "HTTP Webhook", type: "Source", status: "Active", icon: Globe, color: "var(--isc-dark-sage)" },
        { name: "Stripe", type: "Source", status: "Disconnected", icon: CreditCard, color: "#6772E5" },
        { name: "Slack", type: "Destination", status: "Enabled", icon: SlackLogo, color: "#4A154B" },
        { name: "Datadog", type: "Destination", status: "Pending", icon: Lightning, color: "#632CA6" },
        { name: "PostgreSQL", type: "Destination", status: "Enabled", icon: ArrowsLeftRight, color: "#336791" },
    ];

    return (
        <div className="space-y-12 animate-in fade-in duration-700">
            {/* Header */}
            <div className="flex justify-between items-end">
                <div>
                    <div className="text-[10px] font-bold text-[var(--isc-dark-sage)]/30 uppercase tracking-[0.3em] mb-2 font-display">
                        Signal_Routing_Matrix
                    </div>
                    <h1 className="text-4xl font-display font-bold text-[var(--isc-dark-sage)] tracking-tight">
                        Integrations
                    </h1>
                </div>
                <button className="flex items-center gap-2 bg-[var(--isc-dark-sage)] text-[var(--isc-sage)] font-display text-[10px] uppercase tracking-widest font-bold px-6 py-3 rounded shadow-xl hover:shadow-[var(--isc-sage)]/20 transition-all hover:-translate-y-0.5">
                    <Plus size={14} weight="bold" /> Configure_New_Node()
                </button>
            </div>

            {/* Patch Panel Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {integrations.map((item) => (
                    <div key={item.name} className="group relative bg-white border border-[var(--isc-dark-sage)]/5 p-8 hover:border-[var(--isc-sage)] transition-all hover:shadow-2xl">
                        <div className="flex justify-between items-start mb-8">
                            <div className="w-12 h-12 rounded-lg bg-[var(--isc-canvas)] flex items-center justify-center text-2xl group-hover:scale-110 transition-transform shadow-inner">
                                <item.icon weight="duotone" style={{ color: item.color }} />
                            </div>
                            <div className={`px-2 py-1 rounded text-[8px] font-bold uppercase tracking-widest ${
                                item.status === "Enabled" || item.status === "Active" 
                                ? "bg-green-500/10 text-green-600 border border-green-500/20" 
                                : item.status === "Disconnected"
                                ? "bg-red-500/10 text-red-600 border border-red-500/20"
                                : "bg-orange-500/10 text-orange-600 border border-orange-500/20"
                            }`}>
                                {item.status}
                            </div>
                        </div>

                        <div>
                            <h3 className="text-xl font-display font-bold text-[var(--isc-dark-sage)] mb-1">{item.name}</h3>
                            <p className="text-[10px] font-bold text-[var(--isc-dark-sage)]/30 uppercase tracking-widest font-mono mb-6 italic">
                                TYPE: {item.type}
                            </p>
                        </div>

                        <div className="pt-6 border-t border-[var(--isc-dark-sage)]/5 flex justify-between items-center opacity-40 group-hover:opacity-100 transition-opacity">
                            <button className="text-[9px] font-bold uppercase tracking-widest text-[var(--isc-dark-sage)] hover:underline">
                                Configure_Port
                            </button>
                            <button className="text-[9px] font-bold uppercase tracking-widest text-[var(--isc-dark-sage)] hover:underline">
                                View_Logs
                            </button>
                        </div>
                        
                        {/* Industrial Detail */}
                        <div className="absolute bottom-2 right-2 flex gap-1 opacity-10">
                            {[1, 2, 3].map(i => <div key={i} className="w-1 h-1 rounded-full bg-[var(--isc-dark-sage)]" />)}
                        </div>
                    </div>
                ))}
            </div>

            {/* Empty State Action */}
            <div className="col-span-full py-16 flex flex-col items-center border-t border-[var(--isc-dark-sage)]/5">
                <div className="w-16 h-16 rounded-full bg-[var(--isc-canvas)] flex items-center justify-center mb-6 border border-[var(--isc-dark-sage)]/10">
                    <Plug size={32} weight="thin" className="text-[var(--isc-dark-sage)]/20" />
                </div>
                <h4 className="font-display font-bold text-[var(--isc-dark-sage)]/40 uppercase tracking-[0.2em] mb-2">Request_Custom_Protocol</h4>
                <p className="text-sm text-[var(--isc-dark-sage)]/30 max-w-xs text-center mb-8">
                    Missing a connector? Our engineering team can deploy custom protocols for scale tier customers.
                </p>
                <button className="text-[10px] font-bold text-[var(--isc-dark-sage)] uppercase border-b border-[var(--isc-dark-sage)]/30 hover:text-[var(--isc-sage)] hover:border-[var(--isc-sage)] transition-all">
                    Inquire_About_Custom_Connectors →
                </button>
            </div>
        </div>
    );
}

// Minimal placeholder component for missing icon
function CreditCard(props: any) {
  return <ArrowsLeftRight {...props} />
}
