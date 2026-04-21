import { createClient } from "@/lib/supabase/server";
import prisma from "@/lib/prisma";
import { notFound, redirect } from "next/navigation";

export default async function OrgPage(props: {
  params: Promise<{ orgSlug: string }>;
}) {
  const { orgSlug } = await props.params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect("/sign-in");
  }

  // Find the organization
  const organization = await prisma.organization.findUnique({
    where: { slug: orgSlug },
    include: {
      members: {
        where: { userId: user.id }
      },
      projects: {
        orderBy: { name: "asc" },
        take: 1
      }
    }
  });

  if (!organization) {
    notFound();
  }

  if (organization.members.length === 0) {
    return <div>Forbidden - You do not have access to this organization.</div>;
  }

  const project = organization.projects[0];

  if (!project) {
    // If no projects, we could redirect to a project creation page
    // For now, let's just stay here or redirect to dashboard
    redirect("/onboarding");
  }

  redirect(`/dashboard/${orgSlug}/${project.id}/signals`);
}
