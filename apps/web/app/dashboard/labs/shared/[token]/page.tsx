import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

type Props = { params: Promise<{ token: string }> };

export default async function SharedLabPage({ params }: Props) {
  const { token } = await params;

  // Require ISC account
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/sign-in?next=/labs/shared/${token}`);

  const res = await fetch(
    `${process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080"}/v1/labs/shared/${token}`,
    { headers: { Authorization: `Bearer ${user.id}` } }
  );
  const data = await res.json();

  if (!data.ok) {
    return (
      <div style={{ padding: "2rem", fontFamily: "var(--font-display)", color: "var(--isc-near-black)" }}>
        <h1 style={{ color: "var(--isc-dark-sage)" }}>Session not found</h1>
        <p style={{ color: "#999" }}>This shared Lab session doesn't exist or has expired.</p>
      </div>
    );
  }

  const { session_id, name, signals } = data.data;

  return (
    <div style={{ minHeight: "100vh", background: "var(--isc-canvas)", fontFamily: "var(--font-display)" }}>
      <div style={{
        padding: "1rem 1.5rem",
        borderBottom: "1px solid var(--isc-sage)",
        background: "var(--isc-surface)",
        display: "flex", justifyContent: "space-between", alignItems: "center",
      }}>
        <span style={{ fontSize: "0.8rem", color: "var(--isc-dark-sage)", letterSpacing: "0.05em" }}>
          ISC / labs / shared / {name}
        </span>
        <span style={{
          fontSize: "0.65rem", padding: "2px 8px",
          border: "1px solid var(--isc-sage)", color: "#999",
          letterSpacing: "0.05em",
        }}>
          READ_ONLY
        </span>
      </div>

      <div style={{ padding: "1.5rem" }}>
        <p style={{ fontSize: "0.75rem", color: "#999", marginBottom: "1.25rem" }}>
          {(signals ?? []).length} signals — read-only view
        </p>

        {(signals ?? []).map((sig: any) => (
          <div key={sig.id} style={{
            padding: "0.6rem 0.85rem",
            borderBottom: "1px solid rgba(184,201,122,0.15)",
            display: "flex", alignItems: "center", gap: "0.75rem",
            fontSize: "0.72rem",
          }}>
            <span style={{ color: "#999", minWidth: "75px" }}>
              {new Date(sig.ingested_at).toISOString().split("T")[1]?.slice(0, 8)}
            </span>
            <span style={{
              padding: "2px 5px",
              background: "rgba(184,201,122,0.2)", color: "var(--isc-dark-sage)", fontSize: "0.65rem",
            }}>{sig.source}</span>
            <span style={{
              padding: "2px 5px",
              border: "1px solid var(--isc-sage)", fontSize: "0.65rem",
            }}>{sig.type}</span>
            <span style={{ color: "#999", flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {JSON.stringify(sig.payload)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
