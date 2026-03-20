// app/api/checkout/route.ts
// Creates a Stripe Checkout session for Pro plan upgrade.
// Rate limited: 5 attempts per user per 10 minutes.

import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { dbConnect } from "@/lib/mongodb";
import User from "@/lib/models/User";
import {
  stripe,
  PRO_PLAN,
  createCheckoutSession,
  getOrCreateCustomer,
} from "@/lib/stripe";
import { checkoutLimit } from "@/lib/rate-limit";
import { CheckoutBodySchema } from "@/lib/validations";

export async function POST(req: NextRequest) {
  // ── Auth ──────────────────────────────────────────────────────────────────
  const sessionUser = await getSessionUser();
  if (!sessionUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // ── Rate limit ────────────────────────────────────────────────────────────
  const rl = checkoutLimit(sessionUser.id);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Wait a moment before trying again." },
      { status: 429 }
    );
  }

  // ── Validate body ─────────────────────────────────────────────────────────
  let body: unknown;
  try { body = await req.json(); } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = CheckoutBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Bad request" }, { status: 400 });
  }

  // Only PRO plan exists
  if (!PRO_PLAN.price_id_monthly) {
    return NextResponse.json({ error: "Stripe price ID not configured" }, { status: 503 });
  }

  // ── Get/create Stripe customer ────────────────────────────────────────────
  await dbConnect();
  const dbUser = await User.findById(sessionUser.id);
  if (!dbUser) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const customerId = await getOrCreateCustomer({
    email: dbUser.email,
    userId: sessionUser.id,
    existingCustomerId: dbUser.stripeCustomerId,
  });

  // Persist the customer ID if it's new
  if (!dbUser.stripeCustomerId) {
    dbUser.stripeCustomerId = customerId;
    await dbUser.save();
  }

  // ── Create checkout session ────────────────────────────────────────────────
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  try {
    const url = await createCheckoutSession({
      customerId,
      priceId:    PRO_PLAN.price_id_monthly,
      userId:     sessionUser.id,
      successUrl: `${appUrl}/dashboard/billing?success=1`,
      cancelUrl:  `${appUrl}/dashboard/billing?canceled=1`,
    });

    return NextResponse.json({ url });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Stripe error";
    return NextResponse.json({ error: msg }, { status: 502 });
  }
}
