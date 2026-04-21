import { createClient } from "@/lib/supabase/server";
import prisma from "@/lib/prisma";
import { notFound, redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard-shell";

export default async function OrgLayout(props: {
  children: React.ReactNode;
  params: Promise<{ orgSlug: string; projectId?: string }>;
}) {
  const { orgSlug, projectId } = await props.params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect("/sign-in");
  }

  // Fetch all organizations user is a member of
  const members = await prisma.member.findMany({
    where: { userId: user.id },
    include: { org: true },
  });

  const orgs = members.map((m: any) => m.org);
  const currentOrg = orgs.find((o: any) => o.slug === orgSlug);

  if (!currentOrg) {
    // If user is not part of this org, or it doesn't exist
    // Check if it exists at all
    const exists = await prisma.organization.findUnique({ where: { slug: orgSlug } });
    if (exists) {
      return new Response("Forbidden", { status: 403 });
    }
    notFound();
  }

  // Fetch projects for this organization
  const projects = await prisma.project.findMany({
    where: { orgId: currentOrg.id },
    orderBy: { name: "asc" },
  });

  // If no projectId is provided in the URL, redirect to the first project
  if (!projectId && projects.length > 0) {
    redirect(`/${orgSlug}/${projects[0].id}/signals`);
  }

  const currentProject = projects.find((p: any) => p.id === projectId);

  return (
    <DashboardShell
      orgs={orgs}
      currentOrg={currentOrg}
      projects={projects}
      currentProject={currentProject}
    >
      {props.children}
    </DashboardShell>
  );
}
