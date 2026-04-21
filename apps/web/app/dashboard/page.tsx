import { createClient } from "@/lib/supabase/server";
import prisma from "@/lib/prisma";
import { redirect } from "next/navigation";

export default async function DashboardPage() {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        redirect("/sign-in");
    }

    // Check if user has any organizations
    const member = await prisma.member.findFirst({
        where: { userId: user.id },
        include: { org: true },
        orderBy: { org: { createdAt: "desc" } }
    });

    if (!member) {
        redirect("/onboarding");
    }

    // Check if they have any projects in that organization
    const project = await prisma.project.findFirst({
        where: { orgId: member.orgId },
        orderBy: { name: "asc" }
    });

    if (!project) {
        // If no projects, redirect to org root
        redirect(`/dashboard/${member.org.slug}`);
    }

    redirect(`/dashboard/${member.org.slug}/${project.id}/signals`);
}
