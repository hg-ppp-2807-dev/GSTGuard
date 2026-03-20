// app/api/webhook/route.ts
// Stripe webhook handler — activates and cancels Pro plan.
//
// SECURITY:
//   • Webhook signature verified with stripe.webhooks.constructEvent()
//   • Raw body read before any parsing (required by Stripe)
//   • Service-role Supabase client used for DB writes
//   • No user-supplied data trusted — userId comes from subscription metadata

import { NextRequest, NextResponse } from "next/server";
import { constructWebhookEvent } from "@/lib/stripe";
import { dbConnect } from "@/lib/mongodb";
import User from "@/lib/models/User";
import type Stripe from "stripe";

export async function POST(req: NextRequest) {
  const sig = req.headers.get("stripe-signature");
  if (!sig) {
    return NextResponse.json({ error: "Missing stripe-signature header" }, { status: 400 });
  }

  // Read raw bytes — must happen before any parsing
  const rawBody = await req.text();

  let event: Stripe.Event;
  try {
    event = constructWebhookEvent(rawBody, sig);
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Signature verification failed";
    return NextResponse.json({ error: msg }, { status: 400 });
  }

  await dbConnect();

  try {
    switch (event.type) {

      // ── Payment succeeded — activate Pro ─────────────────────────────────
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const userId  = session.metadata?.userId;

        if (!userId || session.mode !== "subscription") break;

        await User.findByIdAndUpdate(userId, {
          plan: "PRO",
          stripeCustomerId: session.customer as string,
          stripeSubscriptionId: session.subscription as string,
          creditsLimit: 999999, // Infinite
        });
        break;
      }

      // ── Subscription renewed (monthly) — reset credits ───────────────────
      case "invoice.payment_succeeded": {
        const inv        = event.data.object as Stripe.Invoice;
        const customerId = inv.customer as string;

        await User.findOneAndUpdate(
          { stripeCustomerId: customerId },
          { creditsUsed: 0, subscriptionStatus: "active" }
        );
        break;
      }

      // ── Payment failed — mark past_due ────────────────────────────────────
      case "invoice.payment_failed": {
        const inv        = event.data.object as Stripe.Invoice;
        const customerId = inv.customer as string;

        await User.findOneAndUpdate(
          { stripeCustomerId: customerId },
          { subscriptionStatus: "past_due" }
        );
        break;
      }

      // ── Subscription cancelled / expired ──────────────────────────────────
      case "customer.subscription.deleted": {
        const sub    = event.data.object as Stripe.Subscription;
        const userId = sub.metadata?.userId;

        if (!userId) break;
        
        await User.findByIdAndUpdate(userId, {
          plan: "FREE",
          creditsLimit: 10,
          subscriptionStatus: "canceled"
        });
        break;
      }

      // ── Subscription updated (plan change, pause, etc.) ───────────────────
      case "customer.subscription.updated": {
        const sub    = event.data.object as Stripe.Subscription;
        const userId = sub.metadata?.userId;

        if (!userId) break;

        await User.findByIdAndUpdate(userId, {
          subscriptionStatus: sub.status
        });
        break;
      }

      default:
        // Unrecognised event type — acknowledge and ignore
        break;
    }
  } catch (e) {
    // Log internally but return 200 so Stripe doesn't retry
    console.error("[webhook] handler error:", event.type, e instanceof Error ? e.message : e);
  }

  return NextResponse.json({ received: true }, { status: 200 });
}
