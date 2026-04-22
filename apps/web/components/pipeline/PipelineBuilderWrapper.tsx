"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import ReactFlow, {
  addEdge,
  useNodesState,
  useEdgesState,
  Controls,
  Background,
  BackgroundVariant,
  type Connection,
  type Edge,
  type Node,
  MarkerType,
  type ReactFlowInstance,
} from "reactflow";
import "reactflow/dist/style.css";

import { nodeTypes } from "./nodeTypes";
import { UnitPaletteRedesign } from "./UnitPaletteRedesign";
import { UnitConfigPanelRedesign } from "./UnitConfigPanelRedesign";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Save,
  Rocket,
  Eye,
  History,
  Info,
  CheckCircle2,
  AlertTriangle,
  Loader2,
} from "lucide-react";

type Props = {
  pipelineId: string;
  projectId: string;
  orgSlug: string;
  pipelineName: string;
  pipelineStatus: string;
  initialGraph: { nodes: Node[]; edges: Edge[] };
};

let nodeCounter = 100;

export function PipelineBuilderWrapper({
  pipelineId,
  projectId,
  orgSlug,
  pipelineName,
  pipelineStatus,
  initialGraph,
}: Props) {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialGraph.nodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialGraph.edges);
  const [selectedNode, setSelectedNode] = useState<Node | null>(null);
  const [rfInstance, setRfInstance] = useState<ReactFlowInstance | null>(null);
  const [dragType, setDragType] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"saved" | "unsaved" | "saving">("saved");
  const [shadowMode, setShadowMode] = useState(false);
  const [deploying, setDeploying] = useState(false);
  const [deployInfo, setDeployInfo] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const autoSaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const markDirty = useCallback(() => {
    setDirty(true);
    setSaveStatus("unsaved");
    if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    autoSaveTimer.current = setTimeout(() => save(false), 3000);
  }, []);

  useEffect(() => {
    return () => {
      if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    };
  }, []);

  const onConnect = useCallback(
    (params: Connection) => {
      setEdges((eds) =>
        addEdge(
          {
            ...params,
            markerEnd: { type: MarkerType.ArrowClosed },
            style: {
              stroke: params.sourceHandle === "on_error" ? "#FF4D1C" : "#B8C97A",
              strokeWidth: 1.5,
            },
            label:
              params.sourceHandle === "on_error"
                ? "error"
                : params.sourceHandle === "true"
                  ? "true"
                  : params.sourceHandle === "false"
                    ? "false"
                    : "",
            labelStyle: {
              fontFamily: "var(--font-display)",
              fontSize: "10px",
              fill: "#999",
            },
          },
          eds,
        ),
      );
      markDirty();
    },
    [markDirty],
  );

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      if (!dragType || !rfInstance) return;

      const bounds = (e.target as HTMLElement)
        .closest(".react-flow")
        ?.getBoundingClientRect();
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
    },
    [dragType, rfInstance, markDirty],
  );

  const router = useRouter();

  async function save(manual: boolean) {
    if (!dirty && !manual) return;
    setSaving(true);
    setSaveStatus("saving");

    const graph = { nodes, edges };
    try {
      const res = await fetch(
        `/api/orgs/${orgSlug}/projects/${projectId}/pipelines/${pipelineId}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            graph,
            message: manual ? "Manual save" : "Auto-save",
          }),
        },
      );
      
      const data = await res.json();
      if (data.ok) {
        setDirty(false);
        setSaveStatus("saved");
        setLastSaved(new Date());
        if (data.data?.changed) {
          router.refresh();
        }
      } else {
        setSaveStatus("unsaved");
      }
    } catch {
      setSaveStatus("unsaved");
    } finally {
      setSaving(false);
    }
  }

  async function deploy() {
    setDeploying(true);
    try {
      await save(true);
      await fetch(
        `/api/orgs/${orgSlug}/projects/${projectId}/pipelines/${pipelineId}/deploy`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ shadow: shadowMode }),
        },
      );
    } finally {
      setDeploying(false);
    }
  }

  return (
    <div className="h-full flex flex-col">
      {/* Builder Toolbar */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-[var(--isc-dark-sage)]/5 bg-white flex-shrink-0">
        <div className="flex items-center gap-3">
          <span className="text-[10px] font-display font-bold uppercase tracking-[0.2em] text-[var(--isc-dark-sage)]/60">
            Pipeline_Builder
          </span>

          {/* Save Status */}
          <div className="flex items-center gap-1.5">
            <div
              className={`size-2 rounded-full transition-colors ${saveStatus === "saved"
                ? "bg-green-500"
                : saveStatus === "saving"
                  ? "bg-amber-400 animate-pulse"
                  : "bg-red-500"
                }`}
            />
            <span className="text-[9px] font-mono text-[var(--isc-dark-sage)]/40 uppercase">
              {saveStatus}
            </span>
            {lastSaved && (
              <span className="text-[8px] font-mono text-[var(--isc-dark-sage)]/20">
                {lastSaved.toLocaleTimeString([], {
                  hour12: false,
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            onClick={() => save(true)}
            disabled={saving}
            variant="outline"
            size="sm"
            className="h-7 border-[var(--isc-dark-sage)]/10 text-[var(--isc-dark-sage)]/60 font-bold tracking-widest uppercase text-[9px] rounded-lg"
          >
            <Save className="mr-1 size-3" />
            Save
          </Button>

          {/* Shadow Mode Toggle */}
          <button
            onClick={() => setShadowMode(!shadowMode)}
            className={`flex items-center gap-1.5 px-2.5 h-7 rounded-lg text-[9px] font-bold uppercase tracking-widest transition-all ${shadowMode
              ? "bg-blue-500/10 text-blue-700 ring-1 ring-blue-500/20"
              : "text-[var(--isc-dark-sage)]/40 hover:bg-[var(--isc-canvas)]"
              }`}
          >
            <Eye className="size-3" />
            Shadow
          </button>

          <Button
            onClick={() => setDeployInfo(true)}
            size="sm"
            className={`h-7 font-bold tracking-widest uppercase text-[9px] rounded-lg shadow-lg transition-all ${shadowMode
              ? "bg-blue-600 text-white hover:bg-blue-700"
              : "bg-[var(--isc-dark-sage)] text-[var(--isc-sage)] hover:opacity-90"
              }`}
          >
            {deploying ? (
              <Loader2 className="mr-1 size-3 animate-spin" />
            ) : (
              <Rocket className="mr-1 size-3" />
            )}
            {shadowMode ? "Shadow_Deploy" : "Deploy"}
          </Button>
        </div>
      </div>

      {/* Main Builder Area */}
      <div className="flex-1 flex overflow-hidden">
        <UnitPaletteRedesign onDragStart={(type) => setDragType(type)} />

        {/* Canvas */}
        <div
          className="flex-1"
          onDragOver={(e) => e.preventDefault()}
          onDrop={onDrop}
        >
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={(changes) => {
              onNodesChange(changes);
              markDirty();
            }}
            onEdgesChange={(changes) => {
              onEdgesChange(changes);
              markDirty();
            }}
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
            <Controls
              className="!rounded-lg !border-[var(--isc-dark-sage)]/10 !shadow-lg"
              style={{ fontFamily: "var(--font-display)" }}
            />
            <Background variant={BackgroundVariant.Dots} color="rgba(184,201,122,0.15)" gap={20} />
          </ReactFlow>
        </div>

        <UnitConfigPanelRedesign
          node={selectedNode as any}
          onChange={(nodeId, data) => {
            setNodes((nds) =>
              nds.map((n) => (n.id === nodeId ? { ...n, data } : n)),
            );
            markDirty();
          }}
          onClose={() => setSelectedNode(null)}
        />
      </div>

      {/* Deploy Confirmation Dialog */}
      <Dialog open={deployInfo} onOpenChange={setDeployInfo}>
        <DialogContent className="sm:max-w-md bg-white rounded-xl border-none ring-1 ring-[var(--isc-dark-sage)]/10 shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-base font-display font-bold text-[var(--isc-dark-sage)] flex items-center gap-2">
              <Rocket className="size-4" />
              {shadowMode ? "Shadow Deploy Pipeline" : "Deploy Pipeline"}
            </DialogTitle>
            <DialogDescription className="text-sm text-[var(--isc-dark-sage)]/60 font-body leading-relaxed">
              {shadowMode ? (
                <>
                  Shadow mode will run this pipeline version against live traffic <strong>without affecting production output</strong>.
                  Results are recorded for comparison.
                </>
              ) : (
                <>
                  This will activate the pipeline and begin processing live signals.
                  The current version will become the production pipeline.
                </>
              )}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 pt-4 border-t border-[var(--isc-dark-sage)]/5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-display font-bold text-[var(--isc-dark-sage)]/40 uppercase tracking-widest">Pipeline</span>
              <span className="text-[11px] font-display font-bold text-[var(--isc-dark-sage)]">{pipelineName}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-display font-bold text-[var(--isc-dark-sage)]/40 uppercase tracking-widest">Nodes</span>
              <span className="text-[11px] font-mono text-[var(--isc-dark-sage)]">{nodes.length}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-display font-bold text-[var(--isc-dark-sage)]/40 uppercase tracking-widest">Mode</span>
              <Badge variant={shadowMode ? "secondary" : "default"} className={shadowMode ? "bg-blue-500/10 text-blue-700" : "bg-green-500/10 text-green-700"}>
                {shadowMode ? "Shadow" : "Production"}
              </Badge>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-4">
            <Button
              variant="outline"
              onClick={() => setDeployInfo(false)}
              className="h-9 border-[var(--isc-dark-sage)]/10 text-[var(--isc-dark-sage)] font-bold tracking-widest uppercase text-[9px] rounded-lg"
            >
              Cancel
            </Button>
            <Button
              onClick={() => { deploy(); setDeployInfo(false); }}
              className={`h-9 font-bold tracking-widest uppercase text-[9px] rounded-lg ${shadowMode
                ? "bg-blue-600 text-white"
                : "bg-[var(--isc-dark-sage)] text-[var(--isc-sage)]"
                }`}
            >
              <Rocket className="mr-1.5 size-3" />
              Confirm Deploy
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
