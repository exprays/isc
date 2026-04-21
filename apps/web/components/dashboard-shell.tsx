import Link from "next/link";
import { OrganizationSwitcher } from "./org-switcher";
import { ProjectSwitcher } from "./project-switcher";

interface DashboardShellProps {
  children: React.ReactNode;
  orgs: { name: string; slug: string }[];
  currentOrg: { name: string; slug: string };
  projects: { id: string; name: string }[];
  currentProject?: { id: string; name: string };
}

export function DashboardShell({
  children,
  orgs,
  currentOrg,
  projects,
  currentProject,
}: DashboardShellProps) {
  return (
    <div style={{ display: "flex", minHeight: "100vh", background: "var(--isc-canvas)" }}>
      {/* Sidebar */}
      <aside style={{
        width: "260px",
        borderRight: "1px solid var(--isc-sage)",
        display: "flex",
        flexDirection: "column",
        background: "var(--isc-surface)",
      }}>
        <div style={{ padding: "1.5rem", borderBottom: "1px solid var(--isc-sage)" }}>
          <Link href="/dashboard" style={{
            fontSize: "1.25rem",
            fontWeight: "bold",
            color: "var(--isc-dark-sage)",
            textDecoration: "none",
            letterSpacing: "-0.02em",
          }}>
            ISC_
          </Link>
        </div>

        <nav style={{ flex: 1, padding: "1rem", display: "flex", flexDirection: "column", gap: "0.25rem" }}>
          <OrganizationSwitcher orgs={orgs} currentOrg={currentOrg} />
          
          <div style={{ margin: "1.5rem 0 0.5rem 0.5rem", fontSize: "0.65rem", fontWeight: "bold", opacity: 0.4, letterSpacing: "0.1em" }}>
            PROJECTS
          </div>
          <ProjectSwitcher projects={projects} currentProject={currentProject} orgSlug={currentOrg.slug} />

          <div style={{ margin: "1.5rem 0 0.5rem 0.5rem", fontSize: "0.65rem", fontWeight: "bold", opacity: 0.4, letterSpacing: "0.1em" }}>
            RESOURCES
          </div>
          <SidebarItem href={`/dashboard/${currentOrg.slug}/${currentProject?.id}/signals`} icon="📡">Signals</SidebarItem>
          <SidebarItem href={`/dashboard/${currentOrg.slug}/${currentProject?.id}/pipelines`} icon="🔗">Pipelines</SidebarItem>
          <SidebarItem href={`/dashboard/${currentOrg.slug}/${currentProject?.id}/integrations`} icon="🔌">Integrations</SidebarItem>
          <SidebarItem href={`/dashboard/${currentOrg.slug}/${currentProject?.id}/lab`} icon="🧪">Lab</SidebarItem>
        </nav>

        <div style={{ padding: "1rem", borderTop: "1px solid var(--isc-sage)", display: "flex", flexDirection: "column", gap: "0.5rem" }}>
          <SidebarItem href="/settings" icon="⚙️">Settings</SidebarItem>
          <SidebarItem href="/docs" icon="📚">Docs</SidebarItem>
        </div>
      </aside>

      {/* Main Content */}
      <main style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
        <header style={{
          height: "64px",
          borderBottom: "1px solid var(--isc-sage)",
          background: "var(--isc-surface)",
          display: "flex",
          alignItems: "center",
          padding: "0 2rem",
          justifyContent: "space-between"
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
            <span style={{ fontSize: "0.875rem", opacity: 0.4 }}>{currentOrg.name}</span>
            <span style={{ opacity: 0.2 }}>/</span>
            <span style={{ fontSize: "0.875rem", fontWeight: 500 }}>{currentProject?.name}</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
            <div style={{
              width: "32px",
              height: "32px",
              borderRadius: "50%",
              background: "var(--isc-sage)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "0.75rem",
              fontWeight: "bold",
              color: "var(--isc-dark-sage)"
            }}>
              U
            </div>
          </div>
        </header>

        <div style={{ flex: 1, overflowY: "auto", padding: "2rem" }}>
          {children}
        </div>
      </main>
    </div>
  );
}

function SidebarItem({ href, icon, children }: { href: string; icon: string; children: React.ReactNode }) {
  return (
    <Link href={href} style={{
      display: "flex",
      alignItems: "center",
      gap: "0.75rem",
      padding: "0.625rem 0.75rem",
      borderRadius: "4px",
      textDecoration: "none",
      color: "var(--isc-near-black)",
      fontSize: "0.875rem",
      transition: "background 0.2s",
    }} className="sidebar-item">
      <span style={{ fontSize: "1rem" }}>{icon}</span>
      {children}
    </Link>
  );
}
