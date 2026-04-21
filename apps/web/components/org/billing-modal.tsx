"use client";

import { useState } from "react";
import { Plan } from "@prisma/client";

interface BillingModalProps {
  isOpen:    boolean;
  onClose:   () => void;
  currentPlan: Plan;
  onUpgrade: (plan: Plan) => void;
}

export function BillingModal({ isOpen, onClose, currentPlan, onUpgrade }: BillingModalProps) {
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const plans = [
    {
      name: Plan.FREE,
      price: "$0",
      features: ["1,000 signals/day", "3 pipelines", "1 day retention"],
      button: "Current Plan",
      disabled: currentPlan === Plan.FREE,
    },
    {
      name: Plan.PRO,
      price: "$49",
      features: ["100,000 signals/day", "Unlimited pipelines", "30 day retention", "Priority support"],
      button: "Upgrade to Pro",
      disabled: currentPlan === Plan.PRO || currentPlan === Plan.SCALE || currentPlan === Plan.S1,
      popular: true,
    },
    {
      name: Plan.SCALE,
      price: "$199",
      features: ["1M signals/day", "Dedicated runner", "90 day retention", "SLA guarantee"],
      button: "Upgrade to Scale",
      disabled: currentPlan === Plan.SCALE || currentPlan === Plan.S1,
    },
    {
      name: Plan.S1,
      price: "Enterprise",
      features: ["Unlimited signals", "Self-hosted clusters", "Unlimited retention", "Custom compliance"],
      button: "Contact Sales",
      disabled: currentPlan === Plan.S1,
    },
  ];

  const handleUpgrade = async (plan: string) => {
    if (plan === "S1") {
      window.location.href = "mailto:sales@isc.dev";
      return;
    }
    setLoading(true);
    // Simulate Razorpay or Payment Flow
    setTimeout(() => {
      onUpgrade(plan as Plan);
      setLoading(false);
      onClose();
    }, 1500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-300">
      <div className="w-full max-w-5xl rounded-2xl border border-white/10 bg-[#0d0d0d] p-8 shadow-2xl shadow-indigo-500/10">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-3xl font-bold text-white mb-2">Upgrade your Workspace</h2>
            <p className="text-zinc-400">Scale your ingestion and processing capabilities with ISC premium plans.</p>
          </div>
          <button onClick={onClose} className="p-2 text-zinc-500 hover:text-white transition-colors">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {plans.map((plan) => (
            <div 
              key={plan.name} 
              className={`relative flex flex-col p-6 rounded-xl border transition-all duration-300 ${
                plan.popular 
                  ? "border-indigo-500 bg-indigo-500/5 ring-1 ring-indigo-500" 
                  : "border-white/5 bg-white/5 hover:border-white/10"
              }`}
            >
              {plan.popular && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full bg-indigo-500 text-[10px] font-bold text-white uppercase tracking-wider">
                  Popular
                </div>
              )}
              <h3 className="text-lg font-semibold text-white mb-1">{plan.name}</h3>
              <div className="flex items-baseline gap-1 mb-4">
                <span className="text-2xl font-bold text-white">{plan.price}</span>
                {plan.price !== "Enterprise" && <span className="text-zinc-500 text-sm">/mo</span>}
              </div>
              <ul className="flex-1 space-y-3 mb-6">
                {plan.features.map(f => (
                  <li key={f} className="flex items-start gap-2 text-xs text-zinc-400">
                    <svg className="w-4 h-4 text-emerald-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                    {f}
                  </li>
                ))}
              </ul>
              <button 
                onClick={() => handleUpgrade(plan.name)}
                disabled={plan.disabled || loading}
                className={`w-full py-2.5 rounded-lg text-sm font-semibold transition-all ${
                  plan.disabled 
                    ? "bg-zinc-800 text-zinc-500 cursor-not-allowed" 
                    : plan.popular
                      ? "bg-indigo-500 text-white hover:bg-indigo-600 shadow-lg shadow-indigo-500/25"
                      : "bg-white text-black hover:bg-zinc-200"
                }`}
              >
                {loading ? "Processing..." : plan.disabled ? "Current" : plan.button}
              </button>
            </div>
          ))}
        </div>

        <div className="mt-8 pt-8 border-t border-white/5 text-center">
          <p className="text-zinc-500 text-sm">
            Need a custom plan or high-volume discounts? <a href="#" className="text-indigo-400 hover:underline">Talk to an expert</a>
          </p>
        </div>
      </div>
    </div>
  );
}
