"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

interface OrgSwitcherProps {
  orgs: { name: string; slug: string }[];
  currentOrg: { name: string; slug: string };
}

export function OrganizationSwitcher({ orgs, currentOrg }: OrgSwitcherProps) {
  const [isOpen, setIsOpen] = useState(false);
  const router = useRouter();

  return (
    <div style={{ position: "relative", marginBottom: "1rem" }}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        style={{
          width: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0.75rem",
          background: "var(--isc-canvas)",
          border: "1px solid var(--isc-sage)",
          cursor: "pointer",
          fontSize: "0.875rem",
          fontWeight: 600,
          color: "var(--isc-dark-sage)",
          textAlign: "left",
        }}
      >
        <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {currentOrg.name}
        </span>
        <span>{isOpen ? "↑" : "↓"}</span>
      </button>

      {isOpen && (
        <>
          <div
            onClick={() => setIsOpen(false)}
            style={{ position: "fixed", inset: 0, zIndex: 40 }}
          />
          <div style={{
            position: "absolute",
            top: "100%",
            left: 0,
            right: 0,
            background: "var(--isc-surface)",
            border: "1px solid var(--isc-sage)",
            boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
            zIndex: 50,
            marginTop: "4px",
            display: "flex",
            flexDirection: "column",
          }}>
            {orgs.map((org, index) => (
              <button
                key={org.slug}
                onClick={() => {
                  setIsOpen(false);
                  router.push(`/dashboard/${org.slug}`);
                }}
                style={{
                  padding: "0.75rem",
                  border: "none",
                  background: org.slug === currentOrg.slug ? "var(--isc-canvas)" : "transparent",
                  textAlign: "left",
                  cursor: "pointer",
                  fontSize: "0.875rem",
                  borderBottom: index === orgs.length - 1 ? "none" : "1px solid var(--isc-sage)",
                }}
              >
                {org.name}
              </button>
            ))}
            <Link
              href="/onboarding"
              onClick={() => setIsOpen(false)}
              style={{
                padding: "0.75rem",
                fontSize: "0.75rem",
                color: "var(--isc-dark-sage)",
                textDecoration: "none",
                fontWeight: "bold",
                background: "var(--isc-canvas)",
                textAlign: "center",
              }}
            >
              + Create Organization
            </Link>
          </div>
        </>
      )}
    </div>
  );
}
