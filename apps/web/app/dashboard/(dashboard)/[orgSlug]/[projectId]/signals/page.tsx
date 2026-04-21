import prisma from "@/lib/prisma";
import { Signal } from "@isc/schema";

export default async function SignalsPage(props: {
  params: Promise<{ orgSlug: string; projectId: string }>;
}) {
  const { projectId } = await props.params;

  const signals = await prisma.signal.findMany({
    where: { projectId },
    take: 50,
    orderBy: { ingestedAt: "desc" },
  });

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: "2rem" }}>
        <div>
          <h1 style={{ fontSize: "1.5rem", marginBottom: "0.5rem" }}>Signals_</h1>
          <p style={{ opacity: 0.6, fontSize: "0.875rem" }}>Live incoming events from your connectors.</p>
        </div>
        <div style={{ display: "flex", gap: "0.5rem" }}>
          <button style={{ padding: "0.5rem 1rem", background: "var(--isc-surface)", border: "1px solid var(--isc-sage)", fontSize: "0.75rem", fontWeight: "bold" }}>REFRESH</button>
          <button style={{ padding: "0.5rem 1rem", background: "var(--isc-dark-sage)", color: "var(--isc-sage)", border: "none", fontSize: "0.75rem", fontWeight: "bold" }}>PAUSE_STREAM</button>
        </div>
      </div>

      <div style={{ background: "var(--isc-surface)", border: "1px solid var(--isc-sage)", overflow: "hidden" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.875rem" }}>
          <thead>
            <tr style={{ background: "var(--isc-canvas)", borderBottom: "1px solid var(--isc-sage)" }}>
              <th style={{ textAlign: "left", padding: "0.75rem 1rem", fontWeight: 600 }}>SOURCE</th>
              <th style={{ textAlign: "left", padding: "0.75rem 1rem", fontWeight: 600 }}>TYPE</th>
              <th style={{ textAlign: "left", padding: "0.75rem 1rem", fontWeight: 600 }}>ID</th>
              <th style={{ textAlign: "right", padding: "0.75rem 1rem", fontWeight: 600 }}>INGESTED_AT</th>
            </tr>
          </thead>
          <tbody>
            {signals.length === 0 ? (
              <tr>
                <td colSpan={4} style={{ padding: "4rem 1rem", textAlign: "center", opacity: 0.4 }}>
                  No signals detected yet. Start by connecting a source.
                </td>
              </tr>
            ) : (
              signals.map((signal: Signal) => (
                <tr key={signal.id} style={{ borderBottom: "1px solid var(--isc-sage)", opacity: 0.8 }}>
                  <td style={{ padding: "0.75rem 1rem" }}>{signal.source}</td>
                  <td style={{ padding: "0.75rem 1rem" }}><code style={{ background: "var(--isc-canvas)", padding: "0.2rem 0.4rem" }}>{signal.type}</code></td>
                  <td style={{ padding: "0.75rem 1rem", fontFamily: "var(--font-mono)", fontSize: "0.75rem" }}>{signal.id}</td>
                  <td style={{ padding: "0.75rem 1rem", textAlign: "right" }}>{new Date(signal.ingestedAt).toLocaleTimeString()}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
