import prisma from "@/lib/prisma";
import { notFound } from "next/navigation";
import { Role } from "@prisma/client";

export default async function MembersPage(props: {
  params: Promise<{ orgSlug: string }>;
}) {
  const { orgSlug } = await props.params;

  const organization = await prisma.organization.findUnique({
    where: { slug: orgSlug },
    include: {
      members: true,
      invites: {
        where: { expiresAt: { gt: new Date() } }
      }
    }
  });

  if (!organization) notFound();

  return (
    <div className="max-w-6xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
      <div className="flex items-center justify-between mb-12">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">Team Members</h1>
          <p className="text-zinc-400">Manage who has access to this organization and their roles.</p>
        </div>
        <button className="px-6 py-2.5 rounded-lg bg-white text-black text-sm font-bold hover:bg-zinc-200 transition-colors">
          Add Member
        </button>
      </div>

      <div className="space-y-8">
        <div className="overflow-hidden rounded-2xl border border-white/5 bg-white/5">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/5 bg-white/[0.02]">
                <th className="px-6 py-4 text-xs font-semibold text-zinc-500 uppercase tracking-wider">User</th>
                <th className="px-6 py-4 text-xs font-semibold text-zinc-500 uppercase tracking-wider">Role</th>
                <th className="px-6 py-4 text-xs font-semibold text-zinc-500 uppercase tracking-wider">Joined</th>
                <th className="px-6 py-4"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {organization.members.map((m) => (
                <tr key={m.id} className="hover:bg-white/[0.01] transition-colors group">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400 font-bold text-xs">
                        {m.userId.slice(0, 2).toUpperCase()}
                      </div>
                      <span className="text-sm text-white font-medium">{m.userId}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider ${
                      m.role === Role.ADMIN ? "bg-indigo-500/10 text-indigo-400 border border-indigo-500/20" : "bg-white/5 text-zinc-400 border border-white/10"
                    }`}>
                      {m.role}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-xs text-zinc-500 font-mono">
                    {m.createdAt.toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button className="text-zinc-600 hover:text-white transition-colors">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" /></svg>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {organization.invites.length > 0 && (
          <div>
            <h2 className="text-lg font-bold text-white mb-4">Pending Invites</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {organization.invites.map((invite) => (
                <div key={invite.id} className="flex items-center justify-between p-4 rounded-xl border border-white/5 bg-white/5">
                  <div>
                    <p className="text-sm text-white font-medium">{invite.email}</p>
                    <p className="text-[10px] text-zinc-500 font-mono">Role: {invite.role} • Expires: {invite.expiresAt.toLocaleDateString()}</p>
                  </div>
                  <button className="text-xs font-bold text-red-500 hover:underline">Revoke</button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
