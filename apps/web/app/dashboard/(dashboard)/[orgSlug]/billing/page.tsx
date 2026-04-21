import prisma from "@/lib/prisma";
import { notFound } from "next/navigation";
import { Plan } from "@prisma/client";

export default async function BillingPage(props: {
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
        <h1 className="text-3xl font-bold text-white mb-2">Billing & Plan</h1>
        <p className="text-zinc-400">Manage your subscription, invoices, and payment methods.</p>
      </div>

      <div className="space-y-8">
        <section className="p-8 rounded-2xl border border-indigo-500/20 bg-indigo-500/5 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-8 opacity-10">
            <svg className="w-32 h-32 text-indigo-500" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/></svg>
          </div>
          
          <div className="relative z-10">
            <h2 className="text-xs font-bold text-indigo-400 uppercase tracking-tighter mb-4">Current Plan</h2>
            <div className="flex items-baseline gap-2 mb-2">
              <span className="text-4xl font-extrabold text-white">{organization.plan}</span>
              <span className="text-zinc-500">Plan</span>
            </div>
            <p className="text-zinc-400 text-sm mb-8 max-w-sm">
              Your organization is currently on the {organization.plan} plan. 
              {organization.plan === Plan.FREE ? " Upgrade to unlock higher ingest limits and premium features." : " Enjoy premium processing and extended historical data."}
            </p>
            <button className="px-6 py-3 rounded-xl bg-white text-black font-bold text-sm hover:hover:scale-105 transition-all">
              Change Plan
            </button>
          </div>
        </section>

        <section className="p-8 rounded-2xl border border-white/5 bg-white/5">
          <h2 className="text-xl font-bold text-white mb-6">Payment Method</h2>
          <div className="flex items-center justify-between p-4 rounded-xl border border-white/10 bg-black/20">
            <div className="flex items-center gap-4">
              <div className="w-12 h-8 bg-zinc-800 rounded flex items-center justify-center">
                <span className="text-[10px] font-bold text-zinc-500">VISA</span>
              </div>
              <div>
                <p className="text-sm text-white font-medium">Visa ending in 4242</p>
                <p className="text-xs text-zinc-500">Expires 12/28</p>
              </div>
            </div>
            <button className="text-sm font-bold text-indigo-400 hover:underline">Update</button>
          </div>
        </section>

        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-white">Billing History</h2>
            <button className="text-xs font-bold text-zinc-500 hover:text-white uppercase tracking-wider">Download All</button>
          </div>
          <div className="rounded-2xl border border-white/5 bg-white/5 overflow-hidden">
            <table className="w-full text-left">
              <tbody className="divide-y divide-white/5">
                {[1, 2, 3].map((i) => (
                  <tr key={i} className="hover:bg-white/[0.01] transition-colors">
                    <td className="px-6 py-4">
                      <p className="text-sm text-white font-medium">Invoice #ISC-{3400 + i}</p>
                      <p className="text-xs text-zinc-500 font-mono">Dec {i}, 2025</p>
                    </td>
                    <td className="px-6 py-4 text-sm text-white font-mono">$49.00</td>
                    <td className="px-6 py-4">
                      <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-500 text-[10px] font-bold uppercase tracking-wider">Paid</span>
                    </td>
                    <td className="px-6 py-4 text-right text-indigo-400 hover:underline text-sm font-medium cursor-pointer">
                      View
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
