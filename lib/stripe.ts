// lib/stripe.ts
import Stripe from "stripe";

// ── Singleton client ──────────────────────────────────────────────────────────
export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: "2024-06-20",
  typescript: true,
  appInfo: {
    name: "GSTGuard",
    version: "1.0.0",
  },
});

// ── Plan definitions ─────────────────────────────────────────────────────────
export interface Plan {
  id: "FREE" | "PRO";
  name: string;
  price_inr: number;           // ₹ per month
  credits: number;             // analyses per month (999999 = unlimited)
  price_id_monthly: string;    // Stripe Price ID
  features: string[];
}

export const PLANS: Plan[] = [
  {
    id: "FREE",
    name: "Free",
    price_inr: 0,
    credits: 10,
    price_id_monthly: "",
    features: [
      "10 invoice analyses / month",
      "Full ITC eligibility engine",
      "AI extraction (Gemini)",
      "Compliance flags",
      "7-day analysis history",
    ],
  },
  {
    id: "PRO",
    name: "Pro",
    price_inr: 99,
    credits: 999999,
    price_id_monthly: process.env.STRIPE_PRO_PRICE_ID ?? "",
    features: [
      "Unlimited invoice analyses",
      "Everything in Free",
      "Bulk upload (20 invoices)",
      "CSV / Excel export",
      "Full analysis history",
      "Priority email support",
    ],
  },
];

export const PRO_PLAN = PLANS[1];

// ── Checkout ─────────────────────────────────────────────────────────────────
export async function createCheckoutSession({
  customerId,
  priceId,
  userId,
  successUrl,
  cancelUrl,
}: {
  customerId?: string;
  priceId: string;
  userId: string;
  successUrl: string;
  cancelUrl: string;
}): Promise<string> {
  const session = await stripe.checkout.sessions.create({
    ...(customerId ? { customer: customerId } : {}),
    payment_method_types: ["card"],
    billing_address_collection: "auto",
    line_items: [{ price: priceId, quantity: 1 }],
    mode: "subscription",
    success_url: successUrl,
    cancel_url: cancelUrl,
    metadata: { userId },
    subscription_data: {
      metadata: { userId },
    },
    // Prefill currency for Indian customers
    currency: "inr",
  });

  if (!session.url) throw new Error("Stripe did not return a checkout URL");
  return session.url;
}

// ── Customer portal ───────────────────────────────────────────────────────────
export async function createPortalSession({
  customerId,
  returnUrl,
}: {
  customerId: string;
  returnUrl: string;
}): Promise<string> {
  const session = await stripe.billingPortal.sessions.create({
    customer: customerId,
    return_url: returnUrl,
  });
  return session.url;
}

// ── Get or create Stripe customer ─────────────────────────────────────────────
export async function getOrCreateCustomer({
  email,
  userId,
  existingCustomerId,
}: {
  email: string;
  userId: string;
  existingCustomerId?: string | null;
}): Promise<string> {
  if (existingCustomerId) return existingCustomerId;

  const customer = await stripe.customers.create({
    email,
    metadata: { userId },
  });

  return customer.id;
}

// ── Webhook signature verification ───────────────────────────────────────────
export function constructWebhookEvent(
  payload: string | Buffer,
  signature: string
): Stripe.Event {
  return stripe.webhooks.constructEvent(
    payload,
    signature,
    process.env.STRIPE_WEBHOOK_SECRET!
  );
}
