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
    <div style={{ display: "flex", flexDirection: "column", gap: "2rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
        <div>
          <h1 style={{ fontSize: "1.5rem", marginBottom: "0.5rem" }}>Integrations_</h1>
          <p style={{ opacity: 0.6, fontSize: "0.875rem" }}>Connect your external services and signals.</p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          style={{
            padding: "0.5rem 1rem",
            background: "var(--isc-dark-sage)",
            color: "var(--isc-sage)",
            fontFamily: "var(--font-display)",
            fontSize: "0.75rem",
            fontWeight: "bold",
            border: "none",
            cursor: "pointer",
          }}
        >
          + NEW_CONNECTOR()
        </button>
      </div>

      <div style={{ background: "var(--isc-surface)", border: "1px solid var(--isc-sage)", minHeight: "400px" }}>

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
