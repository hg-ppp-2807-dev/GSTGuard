// components/BillingClient.tsx
"use client";

import { useState } from "react";
import { CheckCircle, Loader2, ExternalLink, Zap, ArrowRight } from "lucide-react";
import type { Plan } from "@/lib/stripe";

interface Props {
  plans: Plan[];
  currentPlan: string;
  hasStripeSubscription: boolean;
}

export function BillingClient({ plans, currentPlan, hasStripeSubscription }: Props) {
  const [loading, setLoading] = useState<string | null>(null);

  async function handleUpgrade(planId: string) {
    setLoading(planId);
    try {
      const res  = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId }),
      });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        alert(data.error ?? "Checkout error — please try again");
      }
    } catch {
      alert("Network error — please try again");
    } finally {
      setLoading(null);
    }
  }

  async function handlePortal() {
    setLoading("portal");
    try {
      const res  = await fetch("/api/portal", { method: "POST" });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        alert(data.error ?? "Portal error — please try again");
      }
    } catch {
      alert("Network error — please try again");
    } finally {
      setLoading(null);
    }
  }

  const paidPlans = plans.filter((p) => p.id !== "FREE");

  return (
    <div className="space-y-4">
      <p className="label">Plans</p>

      <div className="grid sm:grid-cols-2 gap-4">
        {plans.map((plan) => {
          const isCurrent    = currentPlan === plan.id;
          const isPro        = plan.id === "PRO";
          const isLoadingThis = loading === plan.id;

          return (
            <div
              key={plan.id}
              className="card p-6 flex flex-col"
              style={
                isPro
                  ? { borderColor: "rgba(245,158,11,0.3)", background: "rgba(245,158,11,0.04)" }
                  : {}
              }
            >
              {/* Badge */}
              {isPro && (
                <div className="flex items-center gap-1.5 mb-3">
                  <span className="badge-yellow text-[11px]">
                    <Zap size={9} />
                    Most popular
                  </span>
                  {isCurrent && (
                    <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 rounded-full px-2 py-0.5">
                      Active
                    </span>
                  )}
                </div>
              )}

              <h3 className="text-lg font-bold">{plan.name}</h3>

              <div className="mt-1.5 mb-1 flex items-baseline gap-1">
                <span className="text-2xl font-black font-mono text-[#f59e0b]">
                  {plan.price_inr === 0 ? "₹0" : `₹${plan.price_inr}`}
                </span>
                {plan.price_inr > 0 && (
                  <span className="text-slate-500 text-sm">/ month</span>
                )}
              </div>

              <p className="text-[11px] font-mono text-slate-500 mb-5">
                {plan.credits >= 999999 ? "Unlimited analyses" : `${plan.credits} analyses / month`}
              </p>

              <ul className="space-y-2 flex-1 mb-6">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-center gap-2 text-xs text-slate-400">
                    <CheckCircle size={11} className="text-emerald-400 shrink-0" />
                    {f}
                  </li>
                ))}
              </ul>

              {/* CTA */}
              {isCurrent ? (
                <div className="text-center text-xs font-mono text-slate-600 border rounded-lg py-2.5"
                  style={{ borderColor: "rgba(255,255,255,0.08)" }}>
                  Current plan
                </div>
              ) : isPro ? (
                <button
                  onClick={() => handleUpgrade(plan.id)}
                  disabled={!!loading}
                  className="btn-gold justify-center disabled:cursor-not-allowed"
                >
                  {isLoadingThis ? (
                    <><Loader2 size={14} className="animate-spin" /> Opening Stripe…</>
                  ) : (
                    <>Upgrade to Pro <ArrowRight size={13} /></>
                  )}
                </button>
              ) : (
                <div className="text-center text-xs font-mono text-slate-600 border rounded-lg py-2.5"
                  style={{ borderColor: "rgba(255,255,255,0.08)" }}>
                  Always free
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Manage existing subscription */}
      {hasStripeSubscription && (
        <div className="card p-4 flex items-center justify-between gap-4 flex-wrap">
          <div>
            <p className="text-sm font-semibold">Manage subscription</p>
            <p className="text-xs text-slate-500 mt-0.5">
              Update payment method, download invoices, or cancel
            </p>
          </div>
          <button
            onClick={handlePortal}
            disabled={!!loading}
            className="btn-outline text-xs flex items-center gap-1.5 disabled:cursor-not-allowed"
          >
            {loading === "portal" ? (
              <><Loader2 size={12} className="animate-spin" /> Opening…</>
            ) : (
              <><ExternalLink size={12} /> Stripe Portal</>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
