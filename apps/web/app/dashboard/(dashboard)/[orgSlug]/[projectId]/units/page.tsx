import { PipelineBuilder } from "@/components/pipeline/PipelineBuilder";

type Props = {
    params: Promise<{ orgSlug: string; projectId: string }>;
    searchParams: Promise<{ pipeline?: string }>;
};

export default async function UnitsPage({ params, searchParams }: Props) {
    const { orgSlug, projectId } = await params;
    const { pipeline: pipelineId } = await searchParams;

    if (!pipelineId) {
        return <PipelineListView orgSlug={orgSlug} projectId={projectId} />;
    }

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
                gap: "1rem",
                alignItems: "center",
            }}>
                <a href={`/dashboard/${orgSlug}/${projectId}/units`}
                    style={{ color: "#999", textDecoration: "none" }}>
                    ← pipelines
                </a>
                <span>ISC / {orgSlug} / {projectId} / units / {pipelineId}</span>
            </div>
            <div style={{ flex: 1, overflow: "hidden" }}>
                <PipelineBuilder
                    pipelineId={pipelineId}
                    projectId={projectId}
                    orgId={orgSlug}
                />
            </div>
        </div>
    );
}

function PipelineListView({ orgSlug, projectId }: { orgSlug: string; projectId: string }) {
    return (
        <div style={{
            padding: "2rem",
            fontFamily: "var(--font-display)",
            maxWidth: "800px",
        }}>
            <div style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "1.5rem",
            }}>
                <h1 style={{ fontSize: "1rem", color: "var(--isc-dark-sage)", letterSpacing: "0.04em" }}>
                    pipelines
                </h1>
                <CreatePipelineButton orgSlug={orgSlug} projectId={projectId} />
            </div>
            <p style={{ fontSize: "0.75rem", color: "#999" }}>
                Select a pipeline or create one to open the builder.
            </p>
        </div>
    );
}

function CreatePipelineButton({ orgSlug, projectId }: { orgSlug: string; projectId: string }) {
    return (
        <form action={`/api/orgs/${orgSlug}/projects/${projectId}/pipelines`} method="POST">
            <button type="submit" style={{
                padding: "0.4rem 0.8rem",
                background: "var(--isc-dark-sage)",
                color: "var(--isc-sage)",
                fontFamily: "var(--font-display)",
                fontSize: "0.72rem",
                border: "none",
                cursor: "pointer",
            }}>
                + new_pipeline()
            </button>
        </form>
    );
}
