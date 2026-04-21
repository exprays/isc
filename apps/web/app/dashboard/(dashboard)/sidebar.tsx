"use client";

import Link from "next/link";
import { useParams, usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useState } from "react";
import {
  House,
  Waves,
  Flask,
  Plug,
  Cube,
  Buildings,
  Users,
  CreditCard,
  Gear,
  CaretUpDown,
  PlusCircle,
  Power,
} from "@phosphor-icons/react";

type Tenant = {
  id: string;
  name: string;
  slug: string;
  plan: string;
};

type Props = {
  tenants: Tenant[];
  user: any;
};

export function Sidebar({ tenants, user }: Props) {
  const params = useParams();
  const pathname = usePathname();
  const router = useRouter();
  const orgSlug = params.orgSlug as string;
  const projectId = params.projectId as string;
  const supabase = createClient();
  const [isTenantOpen, setIsTenantOpen] = useState(false);

  const currentTenant = tenants.find(t => t.slug === orgSlug) || tenants[0];

  async function handleSignOut() {
    await supabase.auth.signOut();
    router.push("/sign-in");
  }

  const projectNav = projectId ? [
    { name: "Overview", href: `/dashboard/${orgSlug}/${projectId}`, icon: House, exact: true },
    { name: "Signals", href: `/dashboard/${orgSlug}/${projectId}/signals`, icon: Waves },
    { name: "Units", href: `/dashboard/${orgSlug}/${projectId}/units`, icon: Cube },
    { name: "Integrations", href: `/dashboard/${orgSlug}/${projectId}/integrations`, icon: Plug },
    { name: "Labs", href: `/dashboard/${orgSlug}/${projectId}/labs`, icon: Flask },
  ] : [];

  const tenantNav = [
    { name: "Tenant Home", href: `/dashboard/${orgSlug}`, icon: Buildings, exact: true },
    { name: "Members", href: `/dashboard/${orgSlug}/members`, icon: Users },
    { name: "Billing", href: `/dashboard/${orgSlug}/billing`, icon: CreditCard },
    { name: "Settings", href: `/dashboard/${orgSlug}/settings`, icon: Gear },
  ];

  return (
    <div className="flex flex-col h-full bg-white font-display relative">
      {/* Tenant Switcher */}
      <div className="px-4 py-6 border-b border-[var(--isc-dark-sage)]/5">
        <button
          onClick={() => setIsTenantOpen(!isTenantOpen)}
          className="w-full flex items-center justify-between p-2 rounded-lg hover:bg-[var(--isc-canvas)] transition-colors group text-left"
        >
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="w-8 h-8 rounded bg-[var(--isc-dark-sage)] flex-shrink-0 flex items-center justify-center text-[var(--isc-sage)] font-bold text-xs uppercase shadow-inner">
              {currentTenant?.name.charAt(0)}
            </div>
            <div className="overflow-hidden">
              <div className="text-[10px] font-bold text-[var(--isc-dark-sage)]/40 uppercase tracking-widest leading-none mb-1 font-mono">Tenant</div>
              <div className="text-sm font-bold text-[var(--isc-dark-sage)] truncate">{currentTenant?.name}</div>
            </div>
          </div>
          <CaretUpDown size={14} className="text-[var(--isc-dark-sage)]/30 group-hover:text-[var(--isc-dark-sage)] transition-colors" />
        </button>

        {isTenantOpen && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setIsTenantOpen(false)} />
            <div className="absolute top-20 left-4 right-4 bg-white border border-[var(--isc-dark-sage)]/10 shadow-[0_20px_50px_rgba(0,0,0,0.1)] rounded-lg z-50 py-2 animate-in fade-in slide-in-from-top-2">
              <div className="px-3 py-2 text-[10px] font-bold text-[var(--isc-dark-sage)]/30 uppercase tracking-widest font-mono">Context Switch</div>
              {tenants.map(t => (
                <Link
                  key={t.id}
                  href={`/dashboard/${t.slug}`}
                  onClick={() => setIsTenantOpen(false)}
                  className={`flex py-2 px-4 hover:bg-[var(--isc-canvas)] text-sm items-center gap-3 ${t.slug === orgSlug ? "bg-[var(--isc-canvas)] font-bold text-[var(--isc-dark-sage)]" : "text-[var(--isc-near-black)]/60"}`}
                >
                  <div className="w-6 h-6 rounded bg-[var(--isc-near-black)]/5 flex items-center justify-center text-[10px] font-mono">{t.name.charAt(0)}</div>
                  {t.name}
                </Link>
              ))}
              <div className="border-t border-[var(--isc-dark-sage)]/5 mt-2 pt-2 px-2">
                <Link
                  href="/dashboard/new-tenant"
                  className="flex items-center gap-3 p-2 text-[10px] font-bold text-[var(--isc-sage)] bg-[var(--isc-dark-sage)] rounded hover:opacity-90 transition-opacity uppercase tracking-widest font-mono"
                >
                  <PlusCircle size={16} /> Create_New_Tenant
                </Link>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Navigation Sections */}
      <div className="flex-1 overflow-auto p-4 space-y-8 py-8">
        {projectId && (
          <div>
            <div className="text-[10px] font-bold text-[var(--isc-dark-sage)]/30 uppercase tracking-[0.2em] mb-4 px-2 font-mono">Project_Node</div>
            <div className="space-y-1">
              {projectNav.map((item) => (
                <NavItem key={item.name} item={item} pathname={pathname} />
              ))}
            </div>
          </div>
        )}

        <div>
          <div className="text-[10px] font-bold text-[var(--isc-dark-sage)]/30 uppercase tracking-[0.2em] mb-4 px-2 font-mono">Tenant_Scope</div>
          <div className="space-y-1">
            {tenantNav.map((item) => (
              <NavItem key={item.name} item={item} pathname={pathname} />
            ))}
          </div>
        </div>
      </div>

      {/* Footer / User */}
      <div className="p-4 border-t border-[var(--isc-dark-sage)]/5 bg-[var(--isc-canvas)]/30">
        <div className="flex items-center justify-between gap-3 px-2">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-[var(--isc-dark-sage)] to-[var(--isc-sage)] border border-white shadow-sm flex-shrink-0" />
            <div className="overflow-hidden">
              <div className="text-[11px] font-bold text-[var(--isc-dark-sage)] truncate">{user.email.split('@')[0]}</div>
              <div className="text-[9px] text-[var(--isc-dark-sage)]/40 font-bold uppercase tracking-widest font-mono">Operator</div>
            </div>
          </div>

          <button
            onClick={handleSignOut}
            title="Logout Session"
            className="p-2 rounded-lg text-[var(--isc-alert)] hover:bg-[var(--isc-alert)]/10 transition-all active:scale-95 border border-transparent hover:border-[var(--isc-alert)]/20"
          >
            <Power size={18} weight="bold" />
          </button>
        </div>
      </div>
    </div>
  );
}

function NavItem({ item, pathname }: { item: { name: string, href: string, icon: any, exact?: boolean }, pathname: string }) {
  const isActive = item.exact
    ? pathname === item.href
    : pathname.startsWith(item.href);

  const Icon = item.icon;

  return (
    <Link
      href={item.href}
      className={`flex items-center gap-3 p-2.5 rounded-lg text-[13px] font-semibold transition-all duration-200 group relative ${isActive
          ? "bg-[var(--isc-dark-sage)] text-[var(--isc-sage)] shadow-lg shadow-[var(--isc-dark-sage)]/20 z-10"
          : "text-[var(--isc-dark-sage)]/60 hover:bg-[var(--isc-canvas)] hover:text-[var(--isc-dark-sage)]"
        }`}
    >
      <Icon
        size={18}
        weight={isActive ? "fill" : "regular"}
        className={`transition-transform group-hover:scale-110 ${isActive ? "opacity-100" : "opacity-40 group-hover:opacity-100"}`}
      />
      <span className="tracking-tight">{item.name}</span>
      {isActive && <div className="ml-auto w-1 h-3 rounded-full bg-[var(--isc-sage)]/50" />}
    </Link>
  );
}
