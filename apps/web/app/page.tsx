import Link from "next/link";

export default function LandingPage() {
  return (
    <div style={{
      minHeight: "100vh",
      background: "var(--isc-canvas)",
      color: "var(--isc-near-black)",
      display: "flex",
      flexDirection: "column",
    }}>
      {/* Navigation */}
      <nav style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        padding: "1.5rem 2rem",
        borderBottom: "1px solid rgba(45, 74, 16, 0.1)",
      }}>
        <div style={{ fontSize: "1.25rem", fontWeight: "bold", color: "var(--isc-dark-sage)", letterSpacing: "-0.02em" }}>
          ISC_
        </div>
        <div style={{ display: "flex", gap: "2rem", alignItems: "center" }}>
          <Link href="/docs" style={{ fontSize: "0.875rem", textDecoration: "none", color: "var(--isc-near-black)", opacity: 0.6 }}>Docs</Link>
          <Link href="/pricing" style={{ fontSize: "0.875rem", textDecoration: "none", color: "var(--isc-near-black)", opacity: 0.6 }}>Pricing</Link>
          <Link href="/sign-in" style={{ fontSize: "0.875rem", textDecoration: "none", color: "var(--isc-near-black)", opacity: 0.6 }}>Login</Link>
          <Link href="/sign-up" style={{
            padding: "0.5rem 1.25rem",
            background: "var(--isc-dark-sage)",
            color: "var(--isc-sage)",
            textDecoration: "none",
            fontSize: "0.875rem",
            fontWeight: "bold",
            borderRadius: "4px",
          }}>
            GET_STARTED()
          </Link>
        </div>
      </nav>

      {/* Hero Section */}
      <main style={{ flex: 1, position: "relative", overflow: "hidden" }}>
        {/* Background Grid Accent */}
        <div style={{
          position: "absolute",
          inset: 0,
          backgroundImage: "radial-gradient(var(--isc-sage) 0.5px, transparent 0.5px)",
          backgroundSize: "32px 32px",
          opacity: 0.2,
          zIndex: 0,
        }} />

        <div style={{
          position: "relative",
          zIndex: 1,
          maxWidth: "1100px",
          margin: "0 auto",
          padding: "8rem 2rem",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          textAlign: "center"
        }}>
          <div style={{
            padding: "0.5rem 1rem",
            background: "white",
            border: "1px solid var(--isc-sage)",
            fontSize: "0.75rem",
            marginBottom: "2rem",
            letterSpacing: "0.1em",
            fontWeight: "bold",
            color: "var(--isc-dark-sage)",
          }}>
            V0.4.0 — NOW_IN_BETA
          </div>

          <h1 style={{
            fontSize: "4.5rem",
            lineHeight: "0.95",
            letterSpacing: "-0.04em",
            marginBottom: "2rem",
            color: "var(--isc-dark-sage)",
          }}>
            Infrastructure FOR <br />
            <span style={{ opacity: 0.3 }}>INTELLIGENT</span> SIGNALS
          </h1>

          <p style={{
            maxWidth: "600px",
            fontSize: "1.25rem",
            lineHeight: "1.6",
            opacity: 0.8,
            marginBottom: "3rem",
          }}>
            Collect, transform, and route signals from across your entire stack. 
            The unified core for compliance, observability, and automation.
          </p>

          <div style={{ display: "flex", gap: "1rem" }}>
            <Link href="/sign-up" style={{
              padding: "1.25rem 2.5rem",
              background: "var(--isc-dark-sage)",
              color: "var(--isc-sage)",
              fontSize: "1rem",
              fontWeight: "bold",
              textDecoration: "none",
              letterSpacing: "0.05em",
            }}>
              INITIALIZE_CORE()
            </Link>
            <Link href="/docs" style={{
              padding: "1.25rem 2.5rem",
              background: "transparent",
              border: "1px solid var(--isc-dark-sage)",
              color: "var(--isc-dark-sage)",
              fontSize: "1rem",
              fontWeight: "bold",
              textDecoration: "none",
            }}>
              VIEW_DOCS
            </Link>
          </div>
        </div>

        {/* Feature Grid */}
        <section style={{
          padding: "4rem 2rem 8rem",
          maxWidth: "1100px",
          margin: "0 auto",
          display: "grid",
          gridTemplateColumns: "repeat(3, 1fr)",
          gap: "1.5rem"
        }}>
          <FeatureCard 
            icon="🔌" 
            title="Connect EVERYTHING" 
            description="GitHub, Slack, Stripe, and custom Webhooks. Unified signal ingestion in minutes."
          />
          <FeatureCard 
            icon="🔗" 
            title="Logic PIPELINES" 
            description="Filter, augment, and route signals using our visual graph engine or local SDK."
          />
          <FeatureCard 
            icon="📡" 
            title="Real-time OBSERVABILITY" 
            description="Trace every signal from source to destination with sub-millisecond latency."
          />
        </section>
      </main>

      {/* Footer */}
      <footer style={{
        padding: "4rem 2rem",
        borderTop: "1px solid rgba(45, 74, 16, 0.1)",
        background: "white",
        textAlign: "center"
      }}>
        <div style={{ fontSize: "0.875rem", opacity: 0.4, fontFamily: "var(--font-display)" }}>
          © 2024 INTEGRATED SIGNAL CORE / ALL RIGHTS RESERVED
        </div>
      </footer>
    </div>
  );
}

function FeatureCard({ icon, title, description }: { icon: string; title: string; description: string }) {
  return (
    <div style={{
      background: "var(--isc-surface)",
      border: "1px solid var(--isc-sage)",
      padding: "2.5rem",
      display: "flex",
      flexDirection: "column",
      gap: "1rem",
      transition: "transform 0.2s, box-shadow 0.2s",
    }} className="feature-card">
      <div style={{ fontSize: "2rem" }}>{icon}</div>
      <h3 style={{ fontSize: "1.25rem", color: "var(--isc-dark-sage)" }}>{title}</h3>
      <p style={{ fontSize: "0.875rem", lineHeight: "1.6", opacity: 0.7 }}>{description}</p>
    </div>
  );
}
