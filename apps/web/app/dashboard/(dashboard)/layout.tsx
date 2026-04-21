import type { ReactNode } from "react";
import { Sidebar } from "./sidebar";
import { createClient } from "@/lib/supabase/server";
import prisma from "@/lib/prisma";
import { redirect } from "next/navigation";

export default async function DashboardLayout({ children }: { children: ReactNode }) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        redirect("/sign-in");
    }

    const members = await prisma.member.findMany({
        where: { userId: user.id },
        include: { org: true }
    });

    const tenants = members.map(m => ({
        id: m.org.id,
        name: m.org.name,
        slug: m.org.slug,
        plan: m.org.plan,
    }));

    return (
        <div className="flex h-screen bg-[var(--isc-canvas)] text-[var(--isc-near-black)] font-body">
            <aside className="w-68 border-r border-[var(--isc-dark-sage)]/10 bg-white flex flex-col flex-shrink-0 relative z-20 shadow-sm">
                <Sidebar tenants={tenants} user={user} />
            </aside>
            <main className="flex-1 overflow-auto relative z-10">
                <div className="absolute inset-0 opacity-[0.03] pointer-events-none z-0">
                  <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
                    <defs>
                      <pattern id="dash-grid" width="40" height="40" patternUnits="userSpaceOnUse">
                        <path d="M 40 0 L 0 0 0 40" fill="none" stroke="var(--isc-dark-sage)" strokeWidth="0.5" />
                      </pattern>
                    </defs>
                    <rect width="100%" height="100%" fill="url(#dash-grid)" />
                  </svg>
                </div>
                <div className="relative z-10 p-8">
                  {children}
                </div>
            </main>
        </div>
    );
}
