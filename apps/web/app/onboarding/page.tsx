"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function OnboardingPage() {
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);

    const slug = name.toLowerCase().replace(/ /g, "-").replace(/[^\w-]/g, "");

    const res = await fetch("/api/orgs", {
      method: "POST",
      body: JSON.stringify({ name, slug }),
      headers: { "Content-Type": "application/json" },
    });

    if (res.ok) {
      const { org } = await res.json();
      router.push(`/dashboard/${org.slug}`);
    } else {
      setLoading(false);
      alert("Failed to create organization");
    }
  }

  return (
    <div style={{
      minHeight: "100vh",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      background: "var(--isc-canvas)",
    }}>
      <form onSubmit={handleSubmit} style={{
        background: "var(--isc-surface)",
        border: "1px solid var(--isc-sage)",
        padding: "3rem",
        width: "100%",
        maxWidth: "480px",
      }}>
        <h1 style={{
          fontSize: "1.5rem",
          color: "var(--isc-dark-sage)",
          marginBottom: "1rem",
          letterSpacing: "-0.02em",
        }}>
          Welcome TO ISC_
        </h1>
        <p style={{
          fontSize: "0.875rem",
          color: "var(--isc-near-black)",
          opacity: 0.7,
          marginBottom: "2.5rem",
          lineHeight: "1.5",
        }}>
          Let's start by creating an organization for your projects.
          You can invite teammates later.
        </p>

        <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
            <label style={{ fontSize: "0.75rem", fontWeight: "bold", textTransform: "uppercase", letterSpacing: "0.05em" }}>
              Organization Name
            </label>
            <input
              type="text"
              placeholder="e.g. Acme Corp"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              autoFocus
              style={{
                padding: "0.875rem",
                border: "1px solid var(--isc-sage)",
                background: "var(--isc-canvas)",
                fontSize: "1rem",
                outline: "none",
              }}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            style={{
              padding: "1rem",
              background: "var(--isc-dark-sage)",
              color: "var(--isc-sage)",
              fontSize: "0.875rem",
              fontWeight: "bold",
              border: "none",
              cursor: loading ? "not-allowed" : "pointer",
              letterSpacing: "0.05em",
              marginTop: "1rem",
            }}
          >
            {loading ? "INITIALIZING..." : "CREATE_ORGANIZATION()"}
          </button>
        </div>
      </form>
    </div>
  );
}
