// app/api/portal/route.ts
// Opens the Stripe billing portal so users can manage/cancel their subscription.

import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { dbConnect } from "@/lib/mongodb";
import User from "@/lib/models/User";
import { createPortalSession } from "@/lib/stripe";
import { checkoutLimit } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  // ── Auth ──────────────────────────────────────────────────────────────────
  const sessionUser = await getSessionUser();
  if (!sessionUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // ── Rate limit ────────────────────────────────────────────────────────────
  if (!checkoutLimit(sessionUser.id).allowed) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  // ── Get Stripe customer ID ────────────────────────────────────────────────
  await dbConnect();
  const dbUser = await User.findById(sessionUser.id).lean();

  if (!dbUser?.stripeCustomerId) {
    return NextResponse.json(
      { error: "No billing account found. Subscribe first." },
      { status: 404 }
    );
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  try {
    const url = await createPortalSession({
      customerId: dbUser.stripeCustomerId,
      returnUrl:  `${appUrl}/dashboard/billing`,
    });
    return NextResponse.json({ url });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Stripe error";
    return NextResponse.json({ error: msg }, { status: 502 });
  }
}
