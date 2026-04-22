"use client";

import { JSX, memo } from "react";
import { Handle, Position, type NodeProps } from "reactflow";
import { UNIT_CATALOG } from "@/lib/unit-catalog";

const unitColors: Record<string, string> = {
  filter: "#B8C97A",
  transform: "#7AB8C9",
  branch: "#C9A87A",
  enrich: "#A87AC9",
  aggregate: "#7AC9A8",
  dedupe: "#C97A9A",
  delay: "#9AC97A",
  rate_limit: "#C9C97A",
  log: "#999",
};

const unitIcons = Object.fromEntries(
  UNIT_CATALOG.map((unit) => [unit.type, unit.icon]),
) as Record<string, (props: { size?: number | string; className?: string; weight?: string }) => JSX.Element>;

function UnitNode({ data, selected }: NodeProps) {
  const color = unitColors[data.type] ?? "#ccc";
  const Icon = unitIcons[data.type];

  return (
    <div style={{
      background: selected ? "#fff" : "var(--isc-surface)",
      borderTop: `2px solid ${selected ? color : "rgba(184,201,122,0.4)"}`,
      borderRight: `2px solid ${selected ? color : "rgba(184,201,122,0.4)"}`,
      borderBottom: `2px solid ${selected ? color : "rgba(184,201,122,0.4)"}`,
      borderLeft: `4px solid ${color}`,
      padding: "10px 14px",
      minWidth: "160px",
      fontFamily: "var(--font-display)",
      fontSize: "0.72rem",
      boxShadow: selected ? `0 0 0 2px ${color}33` : "none",
      cursor: "grab",
      position: "relative",
    }}>
      <Handle type="target" position={Position.Left}
        style={{ background: color, width: 8, height: 8, border: "2px solid #fff" }}>
        <span style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)", fontSize: "7px", color: "var(--isc-dark-sage)", opacity: 0.4, fontWeight: "bold", textTransform: "uppercase", pointerEvents: "none" }}>in</span>
      </Handle>

      <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "4px" }}>
        <span style={{ color, fontSize: "1rem", display: "inline-flex" }}>
          {Icon ? <Icon size={16} weight="duotone" /> : "?"}
        </span>
        <span style={{ color: "var(--isc-dark-sage)", fontWeight: 600, letterSpacing: "0.03em" }}>
          {data.type}
        </span>
      </div>

      <div style={{ color: "#666", fontSize: "0.65rem", letterSpacing: "0.02em" }}>
        {data.label || data.id.slice(-6)}
      </div>

      {/* Default output handle */}
      <Handle type="source" position={Position.Right} id="default"
        style={{ background: color, width: 8, height: 8, border: "2px solid #fff", top: "35%" }}>
        <span style={{ position: "absolute", right: "12px", top: "50%", transform: "translateY(-50%)", fontSize: "7px", color: "var(--isc-dark-sage)", opacity: 0.4, fontWeight: "bold", textTransform: "uppercase", pointerEvents: "none" }}>out</span>
      </Handle>

      {/* on_error handle */}
      <Handle type="source" position={Position.Right} id="on_error"
        style={{ background: "#FF4D1C", width: 8, height: 8, border: "2px solid #fff", top: "65%" }}>
        <span style={{ position: "absolute", right: "12px", top: "50%", transform: "translateY(-50%)", fontSize: "7px", color: "#FF4D1C", opacity: 0.6, fontWeight: "bold", textTransform: "uppercase", pointerEvents: "none" }}>err</span>
      </Handle>

      {/* Branch true/false handles */}
      {data.type === "branch" && (
        <>
          <Handle type="source" position={Position.Bottom} id="true"
            style={{ background: "#B8C97A", width: 8, height: 8, border: "2px solid #fff", left: "35%" }}>
            <span style={{ position: "absolute", bottom: "10px", left: "50%", transform: "translateX(-50%)", fontSize: "6px", color: "#B8C97A", opacity: 0.8, fontWeight: "bold", textTransform: "uppercase", pointerEvents: "none" }}>true</span>
          </Handle>
          <Handle type="source" position={Position.Bottom} id="false"
            style={{ background: "#FF4D1C", width: 8, height: 8, border: "2px solid #fff", left: "65%" }}>
            <span style={{ position: "absolute", bottom: "10px", left: "50%", transform: "translateX(-50%)", fontSize: "6px", color: "#FF4D1C", opacity: 0.8, fontWeight: "bold", textTransform: "uppercase", pointerEvents: "none" }}>false</span>
          </Handle>
        </>
      )}
    </div>
  );
}

export const nodeTypes = {
  unit: memo(UnitNode),
};
