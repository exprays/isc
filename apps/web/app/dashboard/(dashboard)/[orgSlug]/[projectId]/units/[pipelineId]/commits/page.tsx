"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  GitCommit,
  History,
  RefreshCw,
  User,
  Calendar,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

type Commit = {
  id: string;
  version: number;
  message: string | null;
  author_id: string;
  created_at: string;
};

export default function PipelineCommitsPage() {
  const params = useParams<{ orgSlug: string; projectId: string; pipelineId: string }>();
  const [commits, setCommits] = useState<Commit[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadCommits();
  }, []);

  async function loadCommits() {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/orgs/${params.orgSlug}/projects/${params.projectId}/pipelines/${params.pipelineId}/commits`
      );
      const data = await res.json();
      setCommits(data.data ?? []);
    } catch {
      setCommits([]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-20 animate-in fade-in duration-500">
      {/* Header */}
      <section className="space-y-3">
        <Link
          href={`/dashboard/${params.orgSlug}/${params.projectId}/units/${params.pipelineId}`}
          className="inline-flex items-center gap-2 text-[10px] font-bold text-[var(--isc-dark-sage)]/40 hover:text-[var(--isc-dark-sage)] uppercase tracking-[0.3em] transition-colors font-display"
        >
          <ArrowLeft className="size-3" />
          Back to Builder
        </Link>

        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-display font-bold text-[var(--isc-dark-sage)] tracking-tighter">
              Version History
            </h1>
            <p className="text-sm text-[var(--isc-dark-sage)]/50 font-body mt-1">
              Commit log of all pipeline changes and version updates.
            </p>
          </div>
          <Button
            onClick={loadCommits}
            variant="outline"
            className="h-10 border-[var(--isc-dark-sage)]/10 text-[var(--isc-dark-sage)] font-bold tracking-widest uppercase text-[10px] px-6 rounded-xl"
          >
            <RefreshCw className={`mr-2 size-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>
      </section>

      {/* Timeline */}
      <Card className="border-none bg-white/60 shadow-sm ring-1 ring-[var(--isc-dark-sage)]/5 overflow-hidden">
        <CardContent className="p-0">
          {loading ? (
            <div className="py-20 text-center">
              <div className="size-8 border-2 border-[var(--isc-dark-sage)]/10 border-t-[var(--isc-sage)] rounded-full animate-spin mx-auto mb-4" />
              <p className="text-[11px] text-[var(--isc-dark-sage)]/40 font-display uppercase tracking-widest">Loading history...</p>
            </div>
          ) : commits.length === 0 ? (
            <div className="py-20 text-center space-y-3">
              <History className="size-8 text-[var(--isc-dark-sage)]/20 mx-auto" />
              <p className="text-[11px] text-[var(--isc-dark-sage)]/40 font-display uppercase tracking-widest">
                No commits yet
              </p>
              <p className="text-[10px] text-[var(--isc-dark-sage)]/30 font-body">
                Commits are created automatically when you save pipeline changes.
              </p>
            </div>
          ) : (
            <div className="relative">
              {/* Timeline line */}
              <div className="absolute left-8 top-0 bottom-0 w-px bg-[var(--isc-dark-sage)]/10" />

              {commits.map((commit, i) => (
                <div
                  key={commit.id}
                  className="relative flex gap-6 px-5 py-5 hover:bg-[var(--isc-sage)]/5 transition-colors"
                >
                  {/* Timeline dot */}
                  <div className="relative z-10 flex-shrink-0 mt-0.5">
                    <div className={`size-7 rounded-full flex items-center justify-center ${
                      i === 0
                        ? "bg-[var(--isc-dark-sage)] text-[var(--isc-sage)] shadow-lg shadow-[var(--isc-dark-sage)]/20"
                        : "bg-white ring-2 ring-[var(--isc-dark-sage)]/10 text-[var(--isc-dark-sage)]/40"
                    }`}>
                      <GitCommit className="size-3" />
                    </div>
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-1.5">
                      <Badge
                        variant={i === 0 ? "default" : "outline"}
                        className={
                          i === 0
                            ? "bg-[var(--isc-dark-sage)] text-[var(--isc-sage)] text-[9px] uppercase tracking-widest font-bold py-0"
                            : "border-[var(--isc-dark-sage)]/10 text-[var(--isc-dark-sage)]/40 text-[9px] uppercase tracking-widest font-bold py-0"
                        }
                      >
                        v{commit.version}
                      </Badge>
                      {i === 0 && (
                        <Badge variant="secondary" className="bg-green-500/10 text-green-700 text-[8px] uppercase tracking-widest font-bold py-0 border-none">
                          Latest
                        </Badge>
                      )}
                    </div>

                    <p className="text-sm font-display text-[var(--isc-dark-sage)] mb-2">
                      {commit.message || "No commit message"}
                    </p>

                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-1.5 text-[9px] text-[var(--isc-dark-sage)]/30 font-mono">
                        <User className="size-3" />
                        {commit.author_id === "system" ? "auto-save" : commit.author_id.slice(0, 8)}
                      </div>
                      <div className="flex items-center gap-1.5 text-[9px] text-[var(--isc-dark-sage)]/30 font-mono">
                        <Calendar className="size-3" />
                        {new Date(commit.created_at).toLocaleString([], {
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
