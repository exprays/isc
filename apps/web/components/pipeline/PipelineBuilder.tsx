"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import ReactFlow, {
  addEdge,
  useNodesState,
  useEdgesState,
  Controls,
  Background,
  type Connection,
  type Edge,
  type Node,
  MarkerType,
  type ReactFlowInstance,
} from "reactflow";
import "reactflow/dist/style.css";

import { nodeTypes } from "./nodeTypes";
import { UnitPalette } from "./UnitPalette";
import { UnitConfigPanel } from "./UnitConfigPanel";

type Props = {
  pipelineId: string;
  projectId: string;
  orgId: string;
  initialGraph?: { nodes: Node[]; edges: Edge[] };
};

let nodeCounter = 0;

export function PipelineBuilder({ pipelineId, projectId, orgId, initialGraph }: Props) {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialGraph?.nodes ?? []);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialGraph?.edges ?? []);
  const [selectedNode, setSelectedNode]  = useState<Node | null>(null);
  const [rfInstance, setRfInstance]      = useState<ReactFlowInstance | null>(null);
  const [dragType, setDragType]          = useState<string | null>(null);
  const [dirty, setDirty]               = useState(false);
  const [saving, setSaving]             = useState(false);
  const [saveStatus, setSaveStatus]     = useState<"saved" | "unsaved" | "saving">("saved");
  const [shadowMode, setShadowMode]     = useState(false);
  const [showCommits, setShowCommits]   = useState(false);
  const [commits, setCommits]           = useState<any[]>([]);
  const autoSaveTimer                   = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Mark dirty on any change
  const markDirty = useCallback(() => {
    setDirty(true);
    setSaveStatus("unsaved");
    // Auto-save after 3s of inactivity
    if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    autoSaveTimer.current = setTimeout(() => save(false), 3000);
  }, []);

  useEffect(() => {
    return () => { if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current); };
  }, []);

  const onConnect = useCallback((params: Connection) => {
    setEdges((eds) => addEdge({
      ...params,
      markerEnd: { type: MarkerType.ArrowClosed },
      style: { stroke: params.sourceHandle === "on_error" ? "#FF4D1C" : "#B8C97A", strokeWidth: 1.5 },
      label: params.sourceHandle === "on_error" ? "error" :
             params.sourceHandle === "true"     ? "true"  :
             params.sourceHandle === "false"    ? "false" : "",
      labelStyle: { fontFamily: "var(--font-display)", fontSize: "10px", fill: "#999" },
    }, eds));
    markDirty();
  }, [markDirty]);

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    if (!dragType || !rfInstance) return;

    const bounds = (e.target as HTMLElement).closest(".react-flow")?.getBoundingClientRect();
    if (!bounds) return;

    const pos = rfInstance.project({
      x: e.clientX - bounds.left,
      y: e.clientY - bounds.top,
    });

    nodeCounter++;
    const id = `node_${nodeCounter}_${dragType}`;
    const newNode: Node = {
      id,
      type: "unit",
      position: pos,
      data: { type: dragType, label: "", config: {}, id },
    };

    setNodes((nds) => [...nds, newNode]);
    markDirty();
    setDragType(null);
  }, [dragType, rfInstance, markDirty]);

  async function save(manual: boolean) {
    if (!dirty && !manual) return;
    setSaving(true);
    setSaveStatus("saving");

    const graph = { nodes, edges };
    try {
      await fetch(`/api/orgs/${orgId}/projects/${projectId}/pipelines/${pipelineId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          graph,
          message: manual ? "manual save" : "auto-save",
        }),
      });
      setDirty(false);
      setSaveStatus("saved");
    } catch {
      setSaveStatus("unsaved");
    } finally {
      setSaving(false);
    }
  }

  async function deploy() {
    await fetch(`/api/orgs/${orgId}/projects/${projectId}/pipelines/${pipelineId}/deploy`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ shadow: shadowMode }),
    });
  }

  async function loadCommits() {
    const res = await fetch(`/api/orgs/${orgId}/projects/${projectId}/pipelines/${pipelineId}/commits`);
    const data = await res.json();
    setCommits(data.data ?? []);
    setShowCommits(true);
  }

  const statusColor = saveStatus === "saved" ? "#B8C97A" : saveStatus === "saving" ? "#f5a623" : "#FF4D1C";
  const statusLabel = saveStatus === "saved" ? "saved" : saveStatus === "saving" ? "saving..." : "unsaved";

  return (
    <div style={{ height: "100%", display: "flex", flexDirection: "column" }}>
      {/* Toolbar */}
      <div style={{
        padding: "0.6rem 1rem",
        borderBottom: "1px solid var(--isc-sage)",
        background: "var(--isc-surface)",
        display: "flex",
        alignItems: "center",
        gap: "0.75rem",
        fontFamily: "var(--font-display)",
        fontSize: "0.72rem",
      }}>
        <span style={{ color: "var(--isc-dark-sage)", letterSpacing: "0.04em" }}>
          pipeline_builder
        </span>

        <span style={{ color: statusColor, marginLeft: "auto" }}>● {statusLabel}</span>

        <button onClick={() => save(true)} disabled={saving}
          style={{ ...toolbarBtn, background: "var(--isc-canvas)", color: "var(--isc-dark-sage)", border: "1px solid var(--isc-sage)" }}>
          save
        </button>

        <button onClick={loadCommits}
          style={{ ...toolbarBtn, background: "transparent", color: "#999", border: "1px solid rgba(184,201,122,0.3)" }}>
          history
        </button>

        <label style={{ display: "flex", alignItems: "center", gap: "6px", cursor: "pointer", color: shadowMode ? "#B8C97A" : "#999" }}>
          <input type="checkbox" checked={shadowMode} onChange={(e) => setShadowMode(e.target.checked)}
            style={{ accentColor: "var(--isc-sage)" }} />
          shadow_mode
        </label>

        <button onClick={deploy}
          style={{ ...toolbarBtn, background: shadowMode ? "#7AB8C9" : "var(--isc-dark-sage)", color: "var(--isc-sage)" }}>
          {shadowMode ? "shadow_deploy()" : "deploy()"}
        </button>
      </div>

      <div style={{ flex: 1, display: "flex", overflow: "hidden" }}>
        <UnitPalette onDragStart={(type) => setDragType(type)} />

        {/* Canvas */}
        <div style={{ flex: 1 }}
          onDragOver={(e) => e.preventDefault()}
          onDrop={onDrop}>
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={(changes) => { onNodesChange(changes); markDirty(); }}
            onEdgesChange={(changes) => { onEdgesChange(changes); markDirty(); }}
            onConnect={onConnect}
            onInit={setRfInstance}
            onNodeClick={(_, node) => setSelectedNode(node)}
            onPaneClick={() => setSelectedNode(null)}
            nodeTypes={nodeTypes}
            fitView
            snapToGrid
            snapGrid={[16, 16]}
            style={{ background: "var(--isc-canvas)" }}
          >
            <Controls style={{ fontFamily: "var(--font-display)" }} />
            <Background color="rgba(184,201,122,0.15)" gap={16} />
          </ReactFlow>
        </div>

        <UnitConfigPanel
          node={selectedNode as any}
          onChange={(nodeId, data) => {
            setNodes((nds) => nds.map((n) => n.id === nodeId ? { ...n, data } : n));
            markDirty();
          }}
          onClose={() => setSelectedNode(null)}
        />
      </div>

      {/* Commit history drawer */}
      {showCommits && (
        <div style={{
          position: "fixed", inset: 0, background: "rgba(26,31,14,0.5)",
          display: "flex", justifyContent: "flex-end", zIndex: 50,
        }} onClick={() => setShowCommits(false)}>
          <div style={{
            width: "360px", background: "var(--isc-surface)",
            borderLeft: "1px solid var(--isc-sage)",
            padding: "1.25rem", overflow: "auto",
            fontFamily: "var(--font-display)",
          }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "1rem" }}>
              <span style={{ fontSize: "0.8rem", color: "var(--isc-dark-sage)" }}>version_history</span>
              <button onClick={() => setShowCommits(false)}
                style={{ background: "none", border: "none", cursor: "pointer", color: "#999" }}>✕</button>
            </div>
            {commits.length === 0 && (
              <p style={{ fontSize: "0.72rem", color: "#999" }}>no commits yet</p>
            )}
            {commits.map((c) => (
              <div key={c.id} style={{
                padding: "0.6rem 0",
                borderBottom: "1px solid rgba(184,201,122,0.2)",
                fontSize: "0.72rem",
              }}>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: "var(--isc-dark-sage)" }}>v{c.version}</span>
                  <span style={{ color: "#999" }}>
                    {new Date(c.created_at).toLocaleString()}
                  </span>
                </div>
                <div style={{ color: "#777", marginTop: "2px" }}>{c.message ?? "no message"}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

const toolbarBtn: React.CSSProperties = {
  padding: "0.35rem 0.7rem",
  fontFamily: "var(--font-display)",
  fontSize: "0.7rem",
  border: "none",
  cursor: "pointer",
  letterSpacing: "0.03em",
};
