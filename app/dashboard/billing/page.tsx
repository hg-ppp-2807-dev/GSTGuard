// app/dashboard/billing/page.tsx
import { Metadata } from "next";
import { getSessionUser } from "@/lib/auth";
import { dbConnect } from "@/lib/mongodb";
import User from "@/lib/models/User";
import { redirect } from "next/navigation";
import { PLANS } from "@/lib/stripe";
import { BillingClient } from "@/components/BillingClient";
import { CheckCircle, AlertTriangle } from "lucide-react";

export const metadata: Metadata = { title: "Billing" };

interface Props {
  searchParams: { success?: string; canceled?: string };
}

export default async function BillingPage({ searchParams }: Props) {
  const sessionUser = await getSessionUser();
  if (!sessionUser) redirect("/login");

  await dbConnect();
  const dbUser = await User.findById(sessionUser.id).lean();
  if (!dbUser) redirect("/login");

  const creditsUsed  = dbUser.creditsUsed  ?? 0;
  const creditsLimit = dbUser.creditsLimit ?? 10;
  const currentPlan  = dbUser.plan         ?? "FREE";
  const hasSub       = !!dbUser.stripeCustomerId;


  return (
    <div className="max-w-3xl space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-black mb-1">Billing</h1>
        <p className="text-slate-500 text-sm">Manage your plan and usage</p>
      </div>

      {/* Success banner */}
      {searchParams.success && (
        <div className="card p-4 flex items-center gap-3"
          style={{ borderColor: "rgba(16,185,129,0.25)", background: "rgba(16,185,129,0.05)" }}>
          <CheckCircle size={16} className="text-emerald-400 shrink-0" />
          <p className="text-sm text-emerald-300">
            Pro plan activated! Your credits have been reset to unlimited.
          </p>
        </div>
      )}

      {/* Canceled banner */}
      {searchParams.canceled && (
        <div className="card p-4 flex items-center gap-3"
          style={{ borderColor: "rgba(245,158,11,0.25)", background: "rgba(245,158,11,0.04)" }}>
          <AlertTriangle size={16} className="text-amber-400 shrink-0" />
          <p className="text-sm text-amber-300">Checkout canceled — no changes made.</p>
        </div>
      )}

      {/* Current plan card */}
      <div className="card p-6">
        <p className="label mb-4">Current plan</p>
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            <p className="text-xl font-black">{currentPlan}</p>
            <p className="text-sm text-slate-500 mt-0.5 font-mono">
              {creditsUsed} / {currentPlan === "PRO" ? "∞" : creditsLimit} analyses used this month
            </p>
            {dbUser?.subscriptionStatus && dbUser.subscriptionStatus !== "active" && (
              <p className="text-xs text-red-400 font-mono mt-1">
                Status: {dbUser.subscriptionStatus}
              </p>
            )}
          </div>

          {/* Usage bar */}
          <div className="flex-1 min-w-[140px] max-w-xs">
            <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
              <div
                className="h-1.5 rounded-full transition-all"
                style={{
                  width: `${currentPlan === "PRO" ? 5 : Math.min((creditsUsed / creditsLimit) * 100, 100)}%`,
                  background: currentPlan === "PRO" ? "#10b981" : "#f59e0b",
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Billing actions — client component for Stripe redirects */}
      <BillingClient
        plans={PLANS}
        currentPlan={currentPlan}
        hasStripeSubscription={hasSub}
      />

      {/* FAQ */}
      <div className="space-y-3">
        <p className="label">FAQ</p>
        {[
          {
            q: "When do credits reset?",
            a: "Credits reset on the 1st of each calendar month, regardless of when you subscribed.",
          },
          {
            q: "Can I cancel anytime?",
            a: "Yes. Cancel from the billing portal and you'll keep Pro access until the end of the billing period.",
          },
          {
            q: "What payment methods are accepted?",
            a: "All major credit/debit cards via Stripe. UPI and net banking coming soon.",
          },
          {
            q: "Is my payment information stored?",
            a: "No. All payment processing is handled by Stripe. We never see or store your card details.",
          },
        ].map(({ q, a }) => (
          <div key={q} className="card p-4">
            <p className="text-sm font-semibold mb-1">{q}</p>
            <p className="text-xs text-slate-500 leading-relaxed">{a}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
