type UnitType = {
  type: string;
  label: string;
  description: string;
  icon: string;
};

const UNIT_TYPES: UnitType[] = [
  { type: "filter",     label: "Filter",     icon: "⊘", description: "CEL expression gate" },
  { type: "transform",  label: "Transform",  icon: "⇄", description: "JSONata transformation" },
  { type: "branch",     label: "Branch",     icon: "⑂", description: "Conditional routing" },
  { type: "enrich",     label: "Enrich",     icon: "⊕", description: "HTTP lookup merge" },
  { type: "aggregate",  label: "Aggregate",  icon: "∑", description: "Window accumulation" },
  { type: "dedupe",     label: "Dedupe",     icon: "◎", description: "Duplicate suppression" },
  { type: "delay",      label: "Delay",      icon: "⏱", description: "Timed buffer" },
  { type: "rate_limit", label: "Rate Limit", icon: "⊙", description: "Throughput control" },
  { type: "log",        label: "Log",        icon: "◈", description: "Signal recording" },
];

type Props = { onDragStart: (type: string) => void };

export function UnitPalette({ onDragStart }: Props) {
  return (
    <div style={{
      width: "180px",
      borderRight: "1px solid var(--isc-sage)",
      background: "var(--isc-surface)",
      overflow: "auto",
      fontFamily: "var(--font-display)",
    }}>
      <div style={{
        padding: "0.75rem",
        borderBottom: "1px solid var(--isc-sage)",
        fontSize: "0.65rem",
        color: "#999",
        letterSpacing: "0.08em",
      }}>
        UNIT_PALETTE
      </div>

      {UNIT_TYPES.map((u) => (
        <div
          key={u.type}
          draggable
          onDragStart={() => onDragStart(u.type)}
          style={{
            padding: "0.6rem 0.75rem",
            borderBottom: "1px solid rgba(184,201,122,0.15)",
            cursor: "grab",
            display: "flex",
            alignItems: "flex-start",
            gap: "8px",
          }}
          onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(184,201,122,0.08)")}
          onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
        >
          <span style={{ fontSize: "1rem", minWidth: "20px" }}>{u.icon}</span>
          <div>
            <div style={{ fontSize: "0.72rem", color: "var(--isc-dark-sage)" }}>{u.label}</div>
            <div style={{ fontSize: "0.6rem", color: "#999" }}>{u.description}</div>
          </div>
        </div>
      ))}
    </div>
  );
}
