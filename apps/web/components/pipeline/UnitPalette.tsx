import { UNIT_CATALOG } from "@/lib/unit-catalog";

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

      {UNIT_CATALOG.map((u) => (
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
          <span style={{ fontSize: "1rem", minWidth: "20px", display: "inline-flex" }}>
            <u.icon size={16} weight="duotone" />
          </span>
          <div>
            <div style={{ fontSize: "0.72rem", color: "var(--isc-dark-sage)" }}>{u.label}</div>
            <div style={{ fontSize: "0.6rem", color: "#999" }}>{u.description}</div>
          </div>
        </div>
      ))}
    </div>
  );
}
