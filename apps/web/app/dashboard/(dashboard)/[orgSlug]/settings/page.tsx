import prisma from "@/lib/prisma";
import { notFound } from "next/navigation";

export default async function SettingsPage(props: {
  params: Promise<{ orgSlug: string }>;
}) {
  const { orgSlug } = await props.params;

  const organization = await prisma.organization.findUnique({
    where: { slug: orgSlug },
  });

  if (!organization) notFound();

  return (
    <div className="max-w-4xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
      <div className="mb-12">
        <h1 className="text-3xl font-bold text-white mb-2">Organization Settings</h1>
        <p className="text-zinc-400">Manage your workspace's identity and general preferences.</p>
      </div>

      <div className="space-y-12">
        <section className="p-8 rounded-2xl border border-white/5 bg-white/5">
          <h2 className="text-xl font-bold text-white mb-6">General Information</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-zinc-500 uppercase tracking-wider mb-2">Organization Name</label>
              <input 
                type="text" 
                defaultValue={organization.name}
                className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-500 uppercase tracking-wider mb-2">Organization Slug</label>
              <div className="flex items-center gap-2">
                <span className="text-zinc-500 font-mono text-sm">isc.dev/dashboard/</span>
                <input 
                  type="text" 
                  defaultValue={organization.slug}
                  className="flex-1 bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all font-mono text-sm"
                />
              </div>
            </div>
          </div>
          <div className="mt-8 flex justify-end">
            <button className="px-6 py-2.5 rounded-lg bg-indigo-500 text-sm font-semibold text-white hover:bg-indigo-600 transition-colors shadow-lg shadow-indigo-500/20">
              Save Changes
            </button>
          </div>
        </section>

        <section className="p-8 rounded-2xl border border-red-500/20 bg-red-500/5">
          <h2 className="text-xl font-bold text-red-500 mb-2">Danger Zone</h2>
          <p className="text-zinc-400 text-sm mb-6">Permanently delete this organization and all its data. This action cannot be undone.</p>
          <button className="px-6 py-2.5 rounded-lg border border-red-500/50 text-red-500 text-sm font-bold hover:bg-red-500 hover:text-white transition-all">
            Delete Organization
          </button>
        </section>
      </div>
    </div>
  );
}
