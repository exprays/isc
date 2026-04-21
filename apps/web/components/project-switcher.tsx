"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

interface ProjectSwitcherProps {
  projects: { id: string; name: string }[];
  currentProject?: { id: string; name: string };
  orgSlug: string;
}

export function ProjectSwitcher({ projects, currentProject, orgSlug }: ProjectSwitcherProps) {
  const pathname = usePathname();

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "0.25rem" }}>
      {projects.map((project) => {
        const isActive = currentProject?.id === project.id;
        // Construct the project base URL - preserve the current view if possible
        // e.g. /org/proj1/signals -> /org/proj2/signals
        const pathParts = pathname.split("/");
        const baseView = pathParts[4] || "signals";
        const href = `/dashboard/${orgSlug}/${project.id}/${baseView}`;

        return (
          <Link
            key={project.id}
            href={href}
            style={{
              padding: "0.5rem 0.75rem",
              borderRadius: "4px",
              textDecoration: "none",
              color: isActive ? "var(--isc-dark-sage)" : "var(--isc-near-black)",
              background: isActive ? "var(--isc-sage)" : "transparent",
              fontSize: "0.875rem",
              fontWeight: isActive ? 600 : 400,
              display: "flex",
              alignItems: "center",
              gap: "0.5rem",
            }}
          >
            <span style={{ opacity: 0.5 }}>#</span>
            {project.name}
          </Link>
        );
      })}
      
      <Link
        href={`/dashboard/${orgSlug}/new-project`}
        style={{
          padding: "0.5rem 0.75rem",
          fontSize: "0.75rem",
          color: "var(--isc-dark-sage)",
          textDecoration: "none",
          fontWeight: "bold",
          opacity: 0.6,
          marginTop: "0.25rem",
        }}
      >
        + New Project
      </Link>
    </div>
  );
}
