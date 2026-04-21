import type { ReactNode } from "react";

export default function DashboardLayout({ children }: { children: ReactNode }) {
    return (
        <div style={{ display: "flex", height: "100vh", fontFamily: "var(--font-display)" }}>
            <nav style={{
                width: "200px",
                borderRight: "1px solid var(--isc-sage)",
                background: "var(--isc-surface)",
                display: "flex",
                flexDirection: "column",
                padding: "1rem 0",
                flexShrink: 0,
            }}>
                <div style={{ padding: "0 1rem 1rem", borderBottom: "1px solid var(--isc-sage)", marginBottom: "0.5rem" }}>
                    <span style={{ fontSize: "0.8rem", color: "var(--isc-dark-sage)", letterSpacing: "0.06em" }}>ISC</span>
                </div>
                {/* Nav links rendered per-org/project via URL — kept minimal for Phase 3 */}
            </nav>
            <main style={{ flex: 1, overflow: "auto" }}>
                {children}
            </main>
        </div>
    );
}
