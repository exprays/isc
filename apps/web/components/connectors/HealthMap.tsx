"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import * as d3 from "d3";

type ConnectorNode = {
  id: string;
  name: string;
  type: string;
  kind: string;
  healthStatus: string;
  circuitState: string;
} & d3.SimulationNodeDatum;

type ConnectorLink = {
  source: string | ConnectorNode;
  target: string | ConnectorNode;
  latencyMs: number;
  volume: number;
} & d3.SimulationLinkDatum<ConnectorNode>;

type GraphData = {
  nodes: ConnectorNode[];
  links: ConnectorLink[];
};

type Props = { projectId: string; orgId: string };

const POLL_INTERVAL = 30_000;

export function ConnectorHealthMap({ projectId, orgId }: Props) {
  const svgRef   = useRef<SVGSVGElement>(null);
  const [data, setData]     = useState<GraphData>({ nodes: [], links: [] });
  const [selected, setSelected] = useState<ConnectorNode | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const fetchData = useCallback(async () => {
    const res = await fetch(`/api/v1/orgs/${orgId}/projects/${projectId}/connectors`);
    const json = await res.json();
    if (!json.ok) return;

    const nodes: ConnectorNode[] = (json.data ?? []).map((c: any) => ({
      id: c.id,
      name: c.name,
      type: c.type,
      kind: c.kind,
      healthStatus: c.health_status,
      circuitState: c.circuit_state,
    }));

    // Synthetic links: source connectors → ISC hub → destination connectors
    const sources = nodes.filter((n) => n.kind === "SOURCE");
    const dests   = nodes.filter((n) => n.kind === "DESTINATION");
    const hubNode: ConnectorNode = {
      id: "__isc_hub__", name: "ISC Hub", type: "hub",
      kind: "HUB", healthStatus: "HEALTHY", circuitState: "CLOSED",
    };

    const allNodes = sources.length || dests.length
      ? [hubNode, ...nodes]
      : nodes;

    const links: ConnectorLink[] = [
      ...sources.map((s) => ({
        source: s.id, target: "__isc_hub__",
        latencyMs: Math.random() * 200,
        volume: Math.floor(Math.random() * 100) + 1,
      })),
      ...dests.map((d) => ({
        source: "__isc_hub__", target: d.id,
        latencyMs: Math.random() * 500,
        volume: Math.floor(Math.random() * 50) + 1,
      })),
    ];

    setData({ nodes: allNodes, links });
    setLastUpdated(new Date());
  }, [projectId, orgId]);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, POLL_INTERVAL);
    return () => clearInterval(interval);
  }, [fetchData]);

  useEffect(() => {
    if (!svgRef.current || data.nodes.length === 0) return;

    const svg    = d3.select(svgRef.current);
    const width  = svgRef.current.clientWidth || 800;
    const height = svgRef.current.clientHeight || 500;

    svg.selectAll("*").remove();
    svg.attr("viewBox", `0 0 ${width} ${height}`);

    const g = svg.append("g");

    // Zoom + pan
    svg.call(
      d3.zoom<SVGSVGElement, unknown>()
        .scaleExtent([0.3, 3])
        .on("zoom", (event) => g.attr("transform", event.transform))
    );

    // Links
    const edgeColor = (d: ConnectorLink) => {
      if (d.latencyMs < 100) return "#B8C97A";
      if (d.latencyMs < 500) return "#f5a623";
      return "#FF4D1C";
    };
    const edgeWidth = (d: ConnectorLink) =>
      Math.max(1, Math.log2(d.volume + 1));

    const link = g.selectAll("line")
      .data(data.links)
      .join("line")
      .attr("stroke", edgeColor as any)
      .attr("stroke-width", edgeWidth)
      .attr("stroke-opacity", 0.7);

    // Nodes
    const nodeColor = (d: ConnectorNode) => {
      if (d.id === "__isc_hub__") return "#2D4A10";
      if (d.healthStatus === "HEALTHY") return "#B8C97A";
      if (d.healthStatus === "DEGRADED") return "#f5a623";
      if (d.healthStatus === "DOWN") return "#FF4D1C";
      return "#ccc";
    };

    const nodeRadius = (d: ConnectorNode) =>
      d.id === "__isc_hub__" ? 24 : 16;

    const node = g.selectAll("g.node")
      .data(data.nodes)
      .join("g")
      .attr("class", "node")
      .style("cursor", "pointer")
      .on("click", (_, d) => setSelected(d));

    node.append("circle")
      .attr("r", nodeRadius)
      .attr("fill", nodeColor)
      .attr("stroke", "#fff")
      .attr("stroke-width", 2);

    node.append("text")
      .text((d) => d.name.length > 10 ? d.name.slice(0, 10) + "…" : d.name)
      .attr("text-anchor", "middle")
      .attr("dy", (d) => nodeRadius(d) + 14)
      .attr("fill", "#1A1F0E")
      .attr("font-size", "10px")
      .attr("font-family", "var(--font-display)");

    // Circuit state ring
    node.filter((d) => d.circuitState === "OPEN")
      .append("circle")
      .attr("r", (d) => nodeRadius(d) + 4)
      .attr("fill", "none")
      .attr("stroke", "#FF4D1C")
      .attr("stroke-width", 2)
      .attr("stroke-dasharray", "4 2");

    // Force simulation
    const sim = d3.forceSimulation<ConnectorNode>(data.nodes)
      .force("link", d3.forceLink<ConnectorNode, ConnectorLink>(data.links)
        .id((d) => d.id)
        .distance(120))
      .force("charge", d3.forceManyBody().strength(-300))
      .force("center", d3.forceCenter(width / 2, height / 2))
      .force("collision", d3.forceCollide(40))
      .on("tick", () => {
        link
          .attr("x1", (d: any) => d.source.x)
          .attr("y1", (d: any) => d.source.y)
          .attr("x2", (d: any) => d.target.x)
          .attr("y2", (d: any) => d.target.y);

        node.attr("transform", (d: any) => `translate(${d.x},${d.y})`);
      });

    // Drag
    node.call(
      d3.drag<SVGGElement, ConnectorNode>()
        .on("start", (event, d: any) => {
          if (!event.active) sim.alphaTarget(0.3).restart();
          d.fx = d.x; d.fy = d.y;
        })
        .on("drag", (event, d: any) => { d.fx = event.x; d.fy = event.y; })
        .on("end", (event, d: any) => {
          if (!event.active) sim.alphaTarget(0);
          d.fx = null; d.fy = null;
        }) as any
    );

    return () => { sim.stop(); };
  }, [data]);

  return (
    <div style={{ height: "100%", display: "flex", flexDirection: "column", fontFamily: "var(--font-display)" }}>
      {/* Toolbar */}
      <div style={{
        padding: "0.75rem 1rem",
        borderBottom: "1px solid var(--isc-sage)",
        background: "var(--isc-surface)",
        display: "flex",
        alignItems: "center",
        gap: "1rem",
        fontSize: "0.75rem",
      }}>
        <span style={{ color: "var(--isc-dark-sage)", letterSpacing: "0.05em" }}>
          connector_health_map
        </span>
        <span style={{ color: "#999", marginLeft: "auto" }}>
          {lastUpdated ? `updated ${lastUpdated.toLocaleTimeString()}` : "loading..."}
        </span>
        <span style={{ color: "#aaa" }}>auto-refresh 30s</span>
      </div>

      <div style={{ flex: 1, position: "relative", overflow: "hidden" }}>
        {/* Legend */}
        <div style={{
          position: "absolute", top: 12, left: 12, zIndex: 10,
          background: "rgba(255,255,255,0.9)",
          border: "1px solid var(--isc-sage)",
          padding: "0.5rem 0.75rem",
          fontSize: "0.65rem",
          display: "flex", flexDirection: "column", gap: "4px",
        }}>
          <LegendRow color="#B8C97A" label="healthy / latency <100ms" />
          <LegendRow color="#f5a623" label="degraded / latency <500ms" />
          <LegendRow color="#FF4D1C" label="down / latency >500ms" />
          <LegendRow color="#FF4D1C" label="── ── circuit OPEN" dashed />
        </div>

        <svg ref={svgRef} style={{ width: "100%", height: "100%", background: "var(--isc-canvas)" }} />

        {/* Node detail panel */}
        {selected && (
          <div style={{
            position: "absolute", top: 12, right: 12,
            width: "240px",
            background: "var(--isc-surface)",
            border: "1px solid var(--isc-sage)",
            padding: "1rem",
            fontSize: "0.72rem",
          }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.75rem" }}>
              <span style={{ color: "var(--isc-dark-sage)", fontWeight: 600 }}>{selected.name}</span>
              <button
                onClick={() => setSelected(null)}
                style={{ background: "none", border: "none", cursor: "pointer", color: "#999" }}
              >✕</button>
            </div>
            <InfoRow label="type"    value={selected.type} />
            <InfoRow label="kind"    value={selected.kind} />
            <InfoRow label="health"  value={selected.healthStatus} />
            <InfoRow label="circuit" value={selected.circuitState} />
          </div>
        )}
      </div>
    </div>
  );
}

function LegendRow({ color, label, dashed }: { color: string; label: string; dashed?: boolean }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
      <div style={{
        width: 20, height: 3,
        background: dashed ? "none" : color,
        borderTop: dashed ? `2px dashed ${color}` : "none",
      }} />
      <span style={{ color: "#555" }}>{label}</span>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ display: "flex", gap: "0.5rem", marginBottom: "0.3rem" }}>
      <span style={{ color: "#999", minWidth: "60px" }}>{label}</span>
      <span style={{ color: "var(--isc-near-black)" }}>{value}</span>
    </div>
  );
}
