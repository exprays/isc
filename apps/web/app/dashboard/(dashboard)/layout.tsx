import type { ReactNode } from "react";
import { Sidebar } from "./sidebar";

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
                    <span style={{ fontSize: "0.8rem", color: "var(--isc-dark-sage)", letterSpacing: "0.06em", fontWeight: "bold" }}>ISC</span>
                </div>
                <Sidebar />
            </nav>
            <main style={{ flex: 1, overflow: "auto", padding: "2rem", background: "var(--isc-canvas)" }}>
                {children}
            </main>
        </div>
    );
}
