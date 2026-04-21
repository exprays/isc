import { createClient } from "@/lib/supabase/server";
import prisma from "@/lib/prisma";
import { notFound, redirect } from "next/navigation";
import { TenantOverviewClient } from "@/components/dashboard/TenantOverviewClient";

export default async function TenantOverview(props: {
  params: Promise<{ orgSlug: string }>;
}) {
  const { orgSlug } = await props.params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect("/sign-in");
  }

  const tenant = await prisma.organization.findUnique({
    where: { slug: orgSlug },
    include: {
      projects: {
        include: {
          _count: {
            select: { signals: true, pipelines: true }
          }
        },
        orderBy: { name: "asc" }
      },
      members: {
        where: { userId: user.id }
      }
    }
  });

  if (!tenant || tenant.members.length === 0) {
    notFound();
  }

  return <TenantOverviewClient tenant={tenant} orgSlug={orgSlug} />;
}
