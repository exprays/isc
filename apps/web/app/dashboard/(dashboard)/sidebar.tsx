"use client";

import Link from "next/link";
import { useParams, usePathname } from "next/navigation";

export function Sidebar() {
    const params = useParams();
    const pathname = usePathname();
    const orgSlug = params.orgSlug as string;
    const projectId = params.projectId as string;

    if (!orgSlug || !projectId) {
        return <div style={{ padding: "1rem" }}>Loading...</div>;
    }

    const navItems = [
        { name: "Overview", href: `/dashboard/${orgSlug}/${projectId}` },
        { name: "Signals", href: `/dashboard/${orgSlug}/${projectId}/signals` },
        { name: "Units", href: `/dashboard/${orgSlug}/${projectId}/units` },
        { name: "Integrations", href: `/dashboard/${orgSlug}/${projectId}/integrations` },
        { name: "Lab", href: `/dashboard/${orgSlug}/${projectId}/lab` },
        { name: "Settings", href: `/dashboard/${orgSlug}/${projectId}/settings` },
    ];

    return (
        <div style={{ display: "flex", flexDirection: "column", height: "100%", justifyContent: "space-between" }}>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", padding: "0 1rem" }}>
                {navItems.map((item) => {
                    const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
                    return (
                        <Link
                            key={item.name}
                            href={item.href}
                            style={{
                                textDecoration: "none",
                                padding: "0.5rem 0.75rem",
                                borderRadius: "4px",
                                fontSize: "0.875rem",
                                fontWeight: isActive ? 600 : 400,
                                color: isActive ? "var(--isc-canvas)" : "inherit",
                                background: isActive ? "var(--isc-dark-sage)" : "transparent",
                                transition: "background 0.2s, color 0.2s",
                            }}
                        >
                            {item.name}
                        </Link>
                    );
                })}
            </div>
            
            {/* Bottom section (could add User Profile here later) */}
            <div style={{ padding: "1rem", borderTop: "1px solid var(--isc-sage)", fontSize: "0.75rem", opacity: 0.6 }}>
                Project: {projectId.slice(0, 8)}...
            </div>
        </div>
    );
}
