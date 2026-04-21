"use client";

import { useState, useEffect, useCallback } from "react";
import { TreeStructure, Eye, ArrowsClockwise, CaretDown, CaretRight } from "@phosphor-icons/react";

type SchemaField = {
  [key: string]: string;
};

type SignalSchema = {
  id: string;
  projectId: string;
  source: string;
  type: string;
  shape: SchemaField;
  version: number;
  sampleCount: number;
  lastSeenAt: string;
  createdAt: string;
};

type Props = {
  projectId: string;
};

export function SignalSchemasPanel({ projectId }: Props) {
  const [schemas, setSchemas] = useState<SignalSchema[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");

  const fetchSchemas = useCallback(async () => {
    setLoading(true);
    const res = await fetch(`/api/signals/schemas?projectId=${projectId}`);
    const data = await res.json();
    if (data.ok) setSchemas(data.data);
    setLoading(false);
  }, [projectId]);

  useEffect(() => {
    fetchSchemas();
  }, [fetchSchemas]);

  const filtered = schemas.filter(
    (s) =>
      s.source.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.type.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="w-5 h-5 border-2 border-[var(--isc-sage)] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-[var(--isc-dark-sage)] rounded-lg flex items-center justify-center">
            <TreeStructure size={20} className="text-[var(--isc-sage)]" weight="fill" />
          </div>
          <div>
            <h2 className="text-lg font-display font-bold text-[var(--isc-dark-sage)]">Signal_Schemas</h2>
            <p className="text-[10px] uppercase tracking-widest text-[var(--isc-dark-sage)]/40 font-display font-bold">
              {schemas.length} Inferred Shape{schemas.length !== 1 ? "s" : ""} Detected
            </p>
          </div>
        </div>
        <button
          onClick={fetchSchemas}
          className="p-2 rounded-lg border border-[var(--isc-dark-sage)]/10 text-[var(--isc-dark-sage)]/60 hover:bg-[var(--isc-canvas)] transition-all"
          title="Refresh schemas"
        >
          <ArrowsClockwise size={16} />
        </button>
      </div>

      {/* Search */}
      <input
        type="text"
        placeholder="Search schemas by source or type..."
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        className="w-full px-4 py-3 bg-white border border-[var(--isc-dark-sage)]/10 focus:border-[var(--isc-sage)] outline-none font-display text-sm"
      />

      {/* Schema List */}
      {filtered.length === 0 ? (
        <div className="py-16 text-center border-2 border-dashed border-[var(--isc-dark-sage)]/10 bg-white/40">
          <div className="text-[var(--isc-dark-sage)]/30 font-display font-bold uppercase tracking-[0.2em] mb-2">
            {searchTerm ? "No_Matching_Schemas" : "No_Schemas_Inferred"}
          </div>
          <p className="text-[11px] text-[var(--isc-dark-sage)]/40 font-display">
            {searchTerm
              ? "Try a different search term"
              : "Schemas are automatically inferred after 3+ signals of the same source+type pair"}
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((schema) => {
            const isExpanded = expanded === schema.id;
            const fieldCount = Object.keys(schema.shape || {}).length;
            const timeSince = getTimeSince(schema.lastSeenAt);

            return (
              <div key={schema.id} className="bg-white border border-[var(--isc-dark-sage)]/5 overflow-hidden hover:border-[var(--isc-sage)]/30 transition-all">
                <button
                  onClick={() => setExpanded(isExpanded ? null : schema.id)}
                  className="w-full flex items-center gap-4 p-4 text-left group"
                >
                  <span className="text-[var(--isc-dark-sage)]/30 group-hover:text-[var(--isc-sage)] transition-colors">
                    {isExpanded ? <CaretDown size={14} weight="bold" /> : <CaretRight size={14} weight="bold" />}
                  </span>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-[10px] font-bold px-2 py-0.5 bg-[var(--isc-sage)]/15 text-[var(--isc-dark-sage)] rounded font-display tracking-wider">
                        {schema.source}
                      </span>
                      <span className="text-[var(--isc-dark-sage)]/20">→</span>
                      <span className="text-[10px] font-bold px-2 py-0.5 border border-[var(--isc-dark-sage)]/10 text-[var(--isc-dark-sage)] rounded font-display tracking-wider">
                        {schema.type}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 text-[10px] font-display font-bold text-[var(--isc-dark-sage)]/40 tracking-wider shrink-0">
                    <span title="Schema version">v{schema.version}</span>
                    <span title="Field count">{fieldCount} field{fieldCount !== 1 ? "s" : ""}</span>
                    <span title="Sample count">{schema.sampleCount.toLocaleString()} samples</span>
                    <span title="Last seen">{timeSince}</span>
                  </div>
                </button>

                {isExpanded && (
                  <div className="border-t border-[var(--isc-dark-sage)]/5 bg-[var(--isc-canvas)]/50 p-4 animate-in slide-in-from-top-2 duration-200">
                    <div className="text-[10px] font-display font-bold text-[var(--isc-dark-sage)]/30 uppercase tracking-widest mb-3 flex items-center gap-2">
                      <Eye size={12} /> Payload_Shape
                    </div>
                    {fieldCount > 0 ? (
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-1">
                        {Object.entries(schema.shape as Record<string, string>).map(([key, type]) => (
                          <div key={key} className="flex items-center gap-2 p-2 bg-white rounded border border-[var(--isc-dark-sage)]/5">
                            <span className="text-[11px] font-mono text-[var(--isc-dark-sage)] font-bold truncate">{key}</span>
                            <span className={`text-[9px] font-mono px-1.5 py-0.5 rounded ml-auto shrink-0 ${typeColor(type)}`}>
                              {type}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[11px] text-[var(--isc-dark-sage)]/40 italic font-display">Shape not yet inferred (need {3} samples)</p>
                    )}
                    <div className="mt-3 flex items-center gap-4 text-[9px] font-mono text-[var(--isc-dark-sage)]/30">
                      <span>CREATED: {new Date(schema.createdAt).toLocaleString()}</span>
                      <span>LAST_SEEN: {new Date(schema.lastSeenAt).toLocaleString()}</span>
                      <span>ID: {schema.id}</span>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function typeColor(type: string): string {
  switch (type) {
    case "string":  return "bg-blue-50 text-blue-600";
    case "number":  return "bg-amber-50 text-amber-600";
    case "boolean": return "bg-purple-50 text-purple-600";
    case "object":  return "bg-green-50 text-green-600";
    case "array":   return "bg-teal-50 text-teal-600";
    case "null":    return "bg-gray-50 text-gray-400";
    default:        return "bg-gray-50 text-gray-500";
  }
}

function getTimeSince(date: string): string {
  const diff = Date.now() - new Date(date).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}
