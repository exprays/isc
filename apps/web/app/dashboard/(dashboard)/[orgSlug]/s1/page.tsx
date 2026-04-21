"use client";

import { useState, use } from "react";
import { ProvisioningViewer } from "@/components/s1/ProvisioningViewer";
import { ComplianceChecklist } from "@/components/s1/ComplianceChecklist";
import { PiiRulesManager }    from "@/components/s1/PiiRulesManager";
import { AuditChainViewer }   from "@/components/s1/AuditChainViewer";
import { SLADashboard }       from "@/components/s1/SLADashboard";

type Props = { params: Promise<{ orgSlug: string }> };
type Tab = "provision" | "compliance" | "pii" | "audit" | "sla";

export default function S1Page({ params }: Props) {
  const { orgSlug } = use(params);
  const [tab, setTab] = useState<Tab>("compliance");

  const TABS: { key: Tab; label: string }[] = [
    { key: "compliance", label: "compliance()" },
    { key: "provision",  label: "provision()"  },
    { key: "pii",        label: "pii_rules()"  },
    { key: "audit",      label: "audit()"      },
    { key: "sla",        label: "sla()"        },
  ];

  return (
    <div style={{ height: "100vh", display: "flex", flexDirection: "column" }}>
      {/* Header */}
      <div style={{
        padding: "1rem 1.5rem",
        borderBottom: "1px solid var(--isc-sage)",
        fontFamily: "var(--font-display)",
        fontSize: "0.8rem",
        color: "var(--isc-dark-sage)",
        background: "var(--isc-surface)",
        letterSpacing: "0.05em",
        display: "flex", justifyContent: "space-between", alignItems: "center",
      }}>
        <span>ISC / {orgSlug} / s1</span>
        <span style={{
          fontSize: "0.65rem", padding: "2px 8px",
          border: "1px solid var(--isc-sage)", color: "#B8C97A",
          letterSpacing: "0.08em",
        }}>
          S1_ENTERPRISE
        </span>
      </div>

      {/* Tabs */}
      <div style={{
        display: "flex", borderBottom: "1px solid var(--isc-sage)",
        background: "var(--isc-surface)", fontFamily: "var(--font-display)",
      }}>
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            style={{
              padding: "0.6rem 1rem", fontSize: "0.72rem",
              background: tab === t.key ? "rgba(184,201,122,0.12)" : "none",
              border: "none",
              borderBottom: tab === t.key ? "2px solid var(--isc-sage)" : "2px solid transparent",
              cursor: "pointer",
              color: tab === t.key ? "var(--isc-dark-sage)" : "#999",
              fontFamily: "var(--font-display)", letterSpacing: "0.03em",
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div style={{ flex: 1, overflow: "auto", padding: "2rem" }}>
        {tab === "compliance" && <ComplianceChecklist orgId={orgSlug} />}
        {tab === "provision"  && <ProvisioningViewer  orgId={orgSlug} />}
        {tab === "pii"        && <PiiRulesManager     orgId={orgSlug} />}
        {tab === "audit"      && <AuditChainViewer    orgId={orgSlug} />}
        {tab === "sla"        && <SLADashboard        orgId={orgSlug} />}
      </div>
    </div>
  );
}
