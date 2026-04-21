import prisma from "@/lib/prisma";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { SignalsDashboard } from "@/components/signals/SignalsDashboard";

export default async function SignalsPage(props: {
  params: Promise<{ orgSlug: string; projectId: string }>;
}) {
  const { orgSlug, projectId } = await props.params;

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/sign-in");

  // Fetch project with org membership check
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: {
      org: {
        include: {
          members: { where: { userId: user.id } },
        },
      },
    },
  });

  if (!project || project.org.members.length === 0) {
    redirect(`/dashboard/${orgSlug}`);
  }

  // Fetch initial data server-side for fast load
  const [recentSignals, signalConfig, schemaCount, ruleCount, totalSignals] = await Promise.all([
    prisma.signal.findMany({
      where: { projectId },
      take: 50,
      orderBy: { ingestedAt: "desc" },
    }),
    prisma.signalConfig.findUnique({ where: { projectId } }),
    prisma.signalSchema.count({ where: { projectId } }),
    prisma.signalRule.count({ where: { projectId } }),
    prisma.signal.count({ where: { projectId } }),
  ]);

  return (
    <SignalsDashboard
      projectId={projectId}
      orgSlug={orgSlug}
      orgId={project.orgId}
      projectName={project.name}
      ingestKey={project.ingestKey}
      memberRole={project.org.members[0]!.role}
      initialSignals={JSON.parse(JSON.stringify(recentSignals))}
      hasConfig={!!signalConfig}
      schemaCount={schemaCount}
      ruleCount={ruleCount}
      totalSignals={totalSignals}
    />
  );
}
