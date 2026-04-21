"use client";

import { useState, use } from "react";
import { LabSessionList } from "@/components/labs/LabSessionList";
import { ReplayPlayer }   from "@/components/labs/ReplayPlayer";
import { ChaosPanel }     from "@/components/labs/ChaosPanel";
import { SigilEditor }    from "@/components/labs/SigilEditor";
import { DiffViewer }     from "@/components/labs/DiffViewer";
import { CronScheduler }  from "@/components/labs/CronScheduler";

type Props = {
  params: Promise<{ orgSlug: string; projectId: string }>;
};

type Tab = "replay" | "chaos" | "sigil" | "diff" | "schedule";

type Session = {
  id: string;
  name: string;
  status: string;
  pipeline_id: string | null;
  created_at: string;
  share_token: string | null;
};

export default function LabsPage({ params }: Props) {
  const { orgSlug, projectId } = use(params);
  const [session, setSession]  = useState<Session | null>(null);
  const [tab, setTab]          = useState<Tab>("replay");

  const TABS: { key: Tab; label: string }[] = [
    { key: "replay",   label: "replay()" },
    { key: "chaos",    label: "chaos()" },
    { key: "sigil",    label: "sigil()" },
    { key: "diff",     label: "diff()" },
    { key: "schedule", label: "schedule()" },
  ];

  if (!session) {
    return (
      <div style={{ height: "100vh", display: "flex", flexDirection: "column" }}>
        <Header orgSlug={orgSlug} projectId={projectId} label="labs" />
        <LabSessionList
          orgId={orgSlug}
          projectId={projectId}
          onSelect={setSession}
        />
      </div>
    );
  }

  return (
    <div style={{ height: "100vh", display: "flex", flexDirection: "column" }}>
      <Header orgSlug={orgSlug} projectId={projectId} label={`labs / ${session.name}`}>
        <button
          onClick={() => setSession(null)}
          style={{ background: "none", border: "none", cursor: "pointer", color: "#999", fontSize: "0.72rem", fontFamily: "var(--font-display)" }}
        >
          ← sessions
        </button>
      </Header>

      {/* Tab bar */}
      <div style={{
        display: "flex",
        borderBottom: "1px solid var(--isc-sage)",
        background: "var(--isc-surface)",
        fontFamily: "var(--font-display)",
      }}>
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            style={{
              padding: "0.6rem 1rem",
              fontSize: "0.72rem",
              background: tab === t.key ? "rgba(184,201,122,0.12)" : "none",
              border: "none",
              borderBottom: tab === t.key ? "2px solid var(--isc-sage)" : "2px solid transparent",
              cursor: "pointer",
              color: tab === t.key ? "var(--isc-dark-sage)" : "#999",
              fontFamily: "var(--font-display)",
              letterSpacing: "0.03em",
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div style={{ flex: 1, overflow: "hidden" }}>
        {tab === "replay" && (
          <ReplayPlayer sessionId={session.id} projectId={projectId} orgId={orgSlug} />
        )}
        {tab === "chaos" && (
          <div style={{ overflow: "auto", height: "100%" }}>
            <ChaosPanel sessionId={session.id} orgId={orgSlug} projectId={projectId} />
          </div>
        )}
        {tab === "sigil" && (
          <SigilEditor sessionId={session.id} orgId={orgSlug} projectId={projectId} />
        )}
        {tab === "diff" && (
          <div style={{ overflow: "auto", height: "100%" }}>
            <DiffViewer
              sessionId={session.id}
              projectId={projectId}
              orgId={orgSlug}
              pipelineId={session.pipeline_id ?? ""}
            />
          </div>
        )}
        {tab === "schedule" && (
          <div style={{ overflow: "auto", height: "100%" }}>
            <CronScheduler projectId={projectId} orgId={orgSlug} />
          </div>
        )}
      </div>
    </div>
  );
}

function Header({
  orgSlug, projectId, label, children,
}: {
  orgSlug: string; projectId: string; label: string;
  children?: React.ReactNode;
}) {
  return (
    <div style={{
      padding: "1rem 1.5rem",
      borderBottom: "1px solid var(--isc-sage)",
      fontFamily: "var(--font-display)",
      fontSize: "0.8rem",
      color: "var(--isc-dark-sage)",
      background: "var(--isc-surface)",
      letterSpacing: "0.05em",
      display: "flex",
      alignItems: "center",
      gap: "1rem",
    }}>
      {children}
      <span>ISC / {orgSlug} / {projectId} / {label}</span>
    </div>
  );
}
