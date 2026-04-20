import { SignalStreamView } from "@/components/signals/SignalStream";

type Props = {
  params: Promise<{ orgSlug: string; projectId: string }>;
};

export default async function SignalsPage({ params }: Props) {
  const { orgSlug, projectId } = await params;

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
      }}>
        ISC / {orgSlug} / {projectId} / signals
      </div>
      <div style={{ flex: 1, overflow: "hidden" }}>
        <SignalStreamView projectId={projectId} orgId={orgSlug} />
      </div>
    </div>
  );
}
