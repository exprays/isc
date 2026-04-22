import prisma from "@/lib/prisma";
import { createClient } from "@/lib/supabase/server";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Cpu,
  Info,
  Package,
  Check,
  Download,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

const UNIT_CATALOG = [
  { type: "filter", label: "Filter", icon: "⊘", description: "CEL expression gate — evaluates a boolean condition and drops signals that don't match.", color: "#B8C97A", category: "Routing" },
  { type: "transform", label: "Transform", icon: "⇄", description: "JSONata transformation — reshapes signal payloads using JSONata expressions.", color: "#7AB8C9", category: "Processing" },
  { type: "branch", label: "Branch", icon: "⑂", description: "Conditional routing — splits signal flow into true/false paths based on CEL conditions.", color: "#C9A87A", category: "Routing" },
  { type: "enrich", label: "Enrich", icon: "⊕", description: "HTTP lookup enrichment — merges external API response data into signal payloads.", color: "#A87AC9", category: "Processing" },
  { type: "aggregate", label: "Aggregate", icon: "∑", description: "Window accumulation — groups signals by key and accumulates values over tumbling or sliding windows.", color: "#7AC9A8", category: "Processing" },
  { type: "dedupe", label: "Dedupe", icon: "◎", description: "Duplicate suppression — prevents duplicate signals from passing through within a configurable time window.", color: "#C97A9A", category: "Control" },
  { type: "delay", label: "Delay", icon: "⏱", description: "Timed buffer — holds signals for a configured duration before forwarding to the next unit.", color: "#9AC97A", category: "Control" },
  { type: "rate_limit", label: "Rate Limit", icon: "⊙", description: "Throughput control — limits the number of signals passing through per time window.", color: "#C9C97A", category: "Control" },
  { type: "log", label: "Log", icon: "◈", description: "Signal recording — captures signals for debugging, audit trails, and monitoring dashboards.", color: "#999", category: "Observability" },
];

export default async function UnitDefinitionsPage(props: {
  params: Promise<{ orgSlug: string; projectId: string }>;
}) {
  const { orgSlug, projectId } = await props.params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/sign-in");

  // Load unit definitions from DB to see which are customized
  const unitDefs = await prisma.unitDefinition.findMany({
    orderBy: { name: "asc" },
  });

  const categories = [...new Set(UNIT_CATALOG.map(u => u.category))];

  return (
    <div className="max-w-5xl mx-auto space-y-10 pb-20 animate-in fade-in duration-500">
      {/* Header */}
      <section className="space-y-3">
        <Link
          href={`/dashboard/${orgSlug}/${projectId}/units`}
          className="inline-flex items-center gap-2 text-[10px] font-bold text-[var(--isc-dark-sage)]/40 hover:text-[var(--isc-dark-sage)] uppercase tracking-[0.3em] transition-colors font-display"
        >
          <ArrowLeft className="size-3" />
          Back to Pipelines
        </Link>

        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-display font-bold text-[var(--isc-dark-sage)] tracking-tighter">
              Unit Registry
            </h1>
            <p className="text-sm text-[var(--isc-dark-sage)]/50 font-body mt-1 max-w-lg">
              Browse and manage the processing units available for pipeline composition. Each unit is a composable building block.
            </p>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="grid grid-cols-3 gap-4">
        <Card className="border-none bg-white shadow-sm ring-1 ring-[var(--isc-dark-sage)]/5 overflow-hidden">
          <CardContent className="p-5 flex items-center gap-4">
            <div className="size-10 rounded-lg bg-[var(--isc-canvas)] flex items-center justify-center">
              <Package className="size-5 text-[var(--isc-dark-sage)]/40" />
            </div>
            <div>
              <div className="text-xl font-display font-bold text-[var(--isc-dark-sage)]">{UNIT_CATALOG.length}</div>
              <div className="text-[8px] font-bold text-[var(--isc-dark-sage)]/30 uppercase tracking-widest">Available Units</div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-none bg-white shadow-sm ring-1 ring-[var(--isc-dark-sage)]/5 overflow-hidden">
          <CardContent className="p-5 flex items-center gap-4">
            <div className="size-10 rounded-lg bg-green-500/10 flex items-center justify-center">
              <Check className="size-5 text-green-500" />
            </div>
            <div>
              <div className="text-xl font-display font-bold text-[var(--isc-dark-sage)]">{UNIT_CATALOG.length}</div>
              <div className="text-[8px] font-bold text-[var(--isc-dark-sage)]/30 uppercase tracking-widest">Built-in</div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-none bg-white shadow-sm ring-1 ring-[var(--isc-dark-sage)]/5 overflow-hidden">
          <CardContent className="p-5 flex items-center gap-4">
            <div className="size-10 rounded-lg bg-[var(--isc-sage)]/10 flex items-center justify-center">
              <Cpu className="size-5 text-[var(--isc-dark-sage)]/40" />
            </div>
            <div>
              <div className="text-xl font-display font-bold text-[var(--isc-dark-sage)]">{unitDefs.length}</div>
              <div className="text-[8px] font-bold text-[var(--isc-dark-sage)]/30 uppercase tracking-widest">Registered in DB</div>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Unit Catalog */}
      {categories.map(cat => (
        <section key={cat} className="space-y-4">
          <h2 className="text-[10px] font-display font-bold uppercase tracking-[0.3em] text-[var(--isc-dark-sage)]/40">
            {cat}_Units
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {UNIT_CATALOG.filter(u => u.category === cat).map(unit => {
              const dbDef = unitDefs.find(d => d.type === unit.type);

              return (
                <Card key={unit.type} className="border-none bg-white shadow-sm ring-1 ring-[var(--isc-dark-sage)]/5 overflow-hidden group hover:ring-[var(--isc-sage)] hover:shadow-md transition-all">
                  <CardContent className="p-5">
                    <div className="flex items-start gap-3 mb-4">
                      <div
                        className="size-12 rounded-xl flex items-center justify-center text-xl shrink-0 transition-all group-hover:scale-110"
                        style={{ backgroundColor: `${unit.color}12`, color: unit.color }}
                      >
                        {unit.icon}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="text-sm font-display font-bold text-[var(--isc-dark-sage)]">
                            {unit.label}
                          </h3>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="border-[var(--isc-dark-sage)]/10 text-[var(--isc-dark-sage)]/40 text-[8px] uppercase tracking-widest font-bold py-0">
                            {unit.type}
                          </Badge>
                          <Badge variant="secondary" className="bg-green-500/10 text-green-700 text-[7px] uppercase tracking-widest font-bold py-0 border-none">
                            Built-in
                          </Badge>
                        </div>
                      </div>
                    </div>

                    <p className="text-[10px] text-[var(--isc-dark-sage)]/50 font-body leading-relaxed mb-4">
                      {unit.description}
                    </p>

                    <Separator className="bg-[var(--isc-dark-sage)]/5 mb-3" />

                    <div className="flex items-center justify-between">
                      <span className="text-[8px] font-bold text-[var(--isc-dark-sage)]/20 uppercase tracking-widest">
                        v{dbDef?.version ?? "1.0.0"}
                      </span>
                      {dbDef ? (
                        <Badge variant="outline" className="border-green-500/20 text-green-600 text-[7px] uppercase tracking-widest font-bold py-0">
                          <Check className="mr-1 size-2" />
                          Registered
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="border-amber-300/30 text-amber-600 text-[7px] uppercase tracking-widest font-bold py-0">
                          Not Registered
                        </Badge>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
