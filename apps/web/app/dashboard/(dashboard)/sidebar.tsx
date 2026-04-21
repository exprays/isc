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

    const projectNav = [
        { name: "Overview",     href: `/dashboard/${orgSlug}/${projectId}` },
        { name: "Signals",      href: `/dashboard/${orgSlug}/${projectId}/signals` },
        { name: "Pipelines",    href: `/dashboard/${orgSlug}/${projectId}/pipelines` },
        { name: "Lab",          href: `/dashboard/${orgSlug}/${projectId}/lab` },
        { name: "S1 Enterprise", href: `/dashboard/${orgSlug}/s1` },
    ];

    const orgNav = [
        { name: "Members",  href: `/dashboard/${orgSlug}/members` },
        { name: "Billing",  href: `/dashboard/${orgSlug}/billing` },
        { name: "Settings", href: `/dashboard/${orgSlug}/settings` },
    ];

    return (
        <div style={{ display: "flex", flexDirection: "column", height: "100%", padding: "1.5rem 1rem" }}>
            <div style={{ marginBottom: "2rem" }}>
                <div style={{ fontSize: "0.6rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--isc-dark-sage)", opacity: 0.5, marginBottom: "0.5rem", paddingLeft: "0.75rem" }}>Project</div>
                <div style={{ display: "flex", flexDirection: "column", gap: "0.25rem" }}>
                    {projectNav.map((item) => (
                        <NavItem key={item.name} item={item} pathname={pathname} />
                    ))}
                </div>
            </div>

            <div style={{ marginBottom: "2rem" }}>
                <div style={{ fontSize: "0.6rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--isc-dark-sage)", opacity: 0.5, marginBottom: "0.5rem", paddingLeft: "0.75rem" }}>Organization</div>
                <div style={{ display: "flex", flexDirection: "column", gap: "0.25rem" }}>
                    {orgNav.map((item) => (
                        <NavItem key={item.name} item={item} pathname={pathname} />
                    ))}
                </div>
            </div>
            
            <div style={{ marginTop: "auto", padding: "1rem", borderRadius: "12px", background: "rgba(0,0,0,0.02)", border: "1px border var(--isc-sage)" }}>
                <div style={{ fontSize: "0.7rem", opacity: 0.4 }}>WORKSPACE</div>
                <div style={{ fontSize: "0.8rem", fontWeight: 600 }}>{orgSlug}</div>
            </div>
        </div>
    );
}

function NavItem({ item, pathname }: { item: { name: string, href: string }, pathname: string }) {
    const isActive = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href));
    return (
        <Link
            href={item.href}
            style={{
                textDecoration: "none",
                padding: "0.5rem 0.75rem",
                borderRadius: "8px",
                fontSize: "0.875rem",
                fontWeight: isActive ? 600 : 500,
                color: isActive ? "var(--isc-canvas)" : "var(--isc-dark-sage)",
                background: isActive ? "var(--isc-dark-sage)" : "transparent",
                transition: "all 0.2s cubic-bezier(0.4, 0, 0.2, 1)",
                display: "flex",
                alignItems: "center",
                gap: "0.75rem",
            }}
        >
            {item.name}
        </Link>
    );
}
