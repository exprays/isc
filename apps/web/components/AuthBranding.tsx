import Link from "next/link";
import { Zap, Activity, Database, GitCommit } from "lucide-react";

export function AuthBranding({ type }: { type: "sign-in" | "sign-up" }) {
  const isSignIn = type === "sign-in";

  return (
    <div className="hidden md:flex md:w-1/2 lg:w-[55%] bg-[var(--isc-dark-sage)] text-[var(--isc-canvas)] p-8 lg:p-16 flex-col justify-between relative overflow-hidden group">
      
      {/* Background Decorative Elements */}
      <div className="absolute inset-0 opacity-[0.03] pointer-events-none bg-[url('https://noise.npoint.io/noise.svg')] mix-blend-overlay" />
      <div className="absolute -left-32 -bottom-32 w-[600px] h-[600px] bg-[var(--isc-sage)]/5 rounded-full blur-[120px] pointer-events-none transition-all duration-1000 group-hover:bg-[var(--isc-sage)]/15 group-hover:scale-125" />

      {/* Grid Pattern */}
      <div className="absolute inset-0 opacity-[0.05] pointer-events-none">
        <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="auth-grid-pattern" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M 40 0 L 0 0 0 40" fill="none" stroke="var(--isc-sage)" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#auth-grid-pattern)" />
        </svg>
      </div>

      {/* Top Bar */}
      <div className="relative z-10 flex items-center justify-between">
        <Link href="/" className="inline-flex items-center gap-3">
          <div className="w-10 h-10 bg-[var(--isc-sage)] text-[var(--isc-dark-sage)] flex items-center justify-center font-bold text-lg hover:rotate-90 hover:scale-110 hover:shadow-lg hover:shadow-[var(--isc-sage)]/20 transition-all duration-300">I</div>
          <span className="font-display font-black tracking-tighter text-2xl text-[var(--isc-sage)]">ISC_CORE</span>
        </Link>
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 bg-[var(--isc-sage)] animate-pulse" />
          <span className="text-[10px] font-bold uppercase tracking-[0.3em] text-[var(--isc-sage)]/40">SYS_ONLINE</span>
        </div>
      </div>

      {/* Main Content */}
      <div className="relative z-10 mt-12 mb-auto">
        <div className="text-[10px] font-bold uppercase tracking-[0.4em] text-[var(--isc-sage)]/50 mb-6 flex items-center gap-4">
          <span className="w-12 h-px bg-[var(--isc-sage)]/30" />
          {isSignIn ? "AUTHENTICATION_PORTAL" : "REGISTRATION_NODE"}
        </div>
        
        <h2 className="font-display text-5xl xl:text-[72px] font-black leading-[0.85] tracking-tighter text-[var(--isc-canvas)] mb-8 uppercase">
          {isSignIn ? (
            <>LOG_IN <br /> <span className="text-[var(--isc-sage)]/60">TO CORE.</span></>
          ) : (
            <>JOIN <br /> <span className="text-[var(--isc-sage)]/60">NETWORK.</span></>
          )}
        </h2>

        <p className="text-[var(--isc-sage)]/80 text-xl font-medium leading-relaxed max-w-md">
          {isSignIn 
            ? "Resume your signal intelligence operations. Access your pipelines, monitors, and causal traces." 
            : "Start collecting, processing, and routing system signals at scale. Deploy your first pipeline in minutes."}
        </p>

        {/* Dynamic feature row */}
        <div className="mt-12 flex gap-4">
          {[Zap, Activity, Database, GitCommit].map((Icon, i) => (
            <div key={i} className="w-12 h-12 border border-[var(--isc-sage)]/20 bg-white/5 backdrop-blur-sm flex items-center justify-center text-[var(--isc-sage)] shadow-sm hover:bg-[var(--isc-sage)] hover:text-[var(--isc-dark-sage)] hover:border-[var(--isc-sage)] hover:scale-110 hover:-translate-y-1 transition-all duration-300 cursor-pointer">
              <Icon className="w-5 h-5 opacity-90" />
            </div>
          ))}
        </div>
      </div>

      {/* Bottom Footer block */}
      <div className="relative z-10 mt-12">
        <div className="bg-[var(--isc-canvas)]/5 border border-[var(--isc-sage)]/10 p-6 text-[var(--isc-sage)] max-w-md border-l-4 border-l-[var(--isc-sage)] shadow-2xl backdrop-blur-md">
          <blockquote className="text-sm font-medium leading-relaxed mb-4">
            "The capacity to reason with signals in real-time is the definitive edge of modern engineering systems."
          </blockquote>
          <footer className="text-[10px] uppercase tracking-[0.2em] font-bold opacity-60 flex items-center justify-between">
            <span>// ISC_ENGINEERING_DOC</span>
            <span className="font-mono">{isSignIn ? "v1.4.2" : "v0.9.0"}</span>
          </footer>
        </div>
      </div>
    </div>
  );
}
