"use client";

import { useState } from "react";
import { ConnectorHealthMap } from "@/components/connectors/HealthMap";
import { CreateConnectorModal } from "@/components/connectors/CreateConnectorModal";
import { use } from "react";

type Props = {
  params: Promise<{ orgSlug: string; projectId: string }>;
};

export default function IntegrationsPage({ params }: Props) {
  const { orgSlug, projectId } = use(params);
  const [showCreate, setShowCreate] = useState(false);
  const [refresh, setRefresh]       = useState(0);

  return (
    <div style={{ height: "100vh", display: "flex", flexDirection: "column" }}>
      <div style={{
        padding: "1rem 1.5rem",
        borderBottom: "1px solid var(--isc-sage)",
        fontFamily: "var(--font-display)",
        fontSize: "0.8rem",
        color: "var(--isc-dark-sage)",
        background: "var(--isc-surface)",
        letterSpacing: "0.05em",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
      }}>
        <span>ISC / {orgSlug} / {projectId} / integrations</span>
        <button
          onClick={() => setShowCreate(true)}
          style={{
            padding: "0.4rem 0.8rem",
            background: "var(--isc-dark-sage)",
            color: "var(--isc-sage)",
            fontFamily: "var(--font-display)",
            fontSize: "0.72rem",
            border: "none",
            cursor: "pointer",
            letterSpacing: "0.05em",
          }}
        >
          + new_connector()
        </button>
      </div>

      <div style={{ flex: 1, overflow: "hidden" }}>
        <ConnectorHealthMap
          key={refresh}
          projectId={projectId}
          orgId={orgSlug}
        />
      </div>

      {showCreate && (
        <CreateConnectorModal
          projectId={projectId}
          orgId={orgSlug}
          onCreated={() => setRefresh((r) => r + 1)}
          onClose={() => setShowCreate(false)}
        />
      )}
    </div>
  );
}
