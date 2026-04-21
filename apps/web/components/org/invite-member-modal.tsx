"use client";

import { useState } from "react";
import { Role } from "@isc/schema";

interface InviteMemberModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSend: (email: string, role: Role) => void;
}

export function InviteMemberModal({ isOpen, onClose, onSend }: InviteMemberModalProps) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>(Role.DEVELOPER);
  const [sending, setSending] = useState(false);

  if (!isOpen) return null;

  const handleSend = async () => {
    if (!email) return;
    setSending(true);
    // Simulate Supabase/Email invite
    setTimeout(() => {
      onSend(email, role);
      setSending(false);
      setEmail("");
      onClose();
    }, 1000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-300">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#0d0d0d] p-6 shadow-2xl">
        <h2 className="text-xl font-bold text-white mb-1">Invite Member</h2>
        <p className="text-zinc-400 text-sm mb-6">Add someone to your workspace to collaborate on signals and pipelines.</p>

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-zinc-500 uppercase tracking-wider mb-2">Email Address</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="jane@example.com"
              className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all font-mono text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-500 uppercase tracking-wider mb-2">Role</label>
            <div className="grid grid-cols-2 gap-2">
              {[Role.OWNER, Role.ADMIN, Role.DEVELOPER, Role.VIEWER].map((r) => (
                <button
                  key={r}
                  onClick={() => setRole(r)}
                  className={`px-4 py-2 rounded-lg border text-sm font-medium transition-all ${role === r
                      ? "border-indigo-500 bg-indigo-500/10 text-white"
                      : "border-white/5 bg-white/5 text-zinc-500 hover:border-white/10"
                    }`}
                >
                  {r.charAt(0) + r.slice(1).toLowerCase()}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex gap-3 mt-8">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2.5 rounded-lg border border-white/10 text-sm font-medium text-white hover:bg-white/5 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSend}
            disabled={!email || sending}
            className="flex-1 px-4 py-2.5 rounded-lg bg-indigo-500 text-sm font-medium text-white hover:bg-indigo-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {sending ? "Sending..." : "Send Invite"}
          </button>
        </div>
      </div>
    </div>
  );
}
