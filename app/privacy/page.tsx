// app/privacy/page.tsx
import { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck, ArrowLeft } from "lucide-react";

export const metadata: Metadata = { title: "Privacy Policy" };

const SECTIONS = [
  {
    title: "What we collect",
    body: `When you sign up, we collect your email address. When you analyze an invoice, we store only metadata: invoice number, supplier name, supplier GSTIN, invoice date, grand total, tax amounts, and ITC decision. We never store the invoice file itself.`,
  },
  {
    title: "What we never store",
    body: `Invoice files (images or PDFs) are processed entirely in server memory. The file buffer is zeroed and garbage-collected immediately after analysis. We do not store raw OCR output, extracted line-item text, supplier addresses, buyer details beyond GSTIN, or any content that could reconstruct the original document.`,
  },
  {
    title: "How analysis works",
    body: `Your invoice file is transmitted over TLS 1.3 to our server, read into a Node.js Buffer in memory, and sent to Google's Gemini 1.5 Flash API for field extraction. The extracted structured data is then processed by our deterministic rule engine. After the API call returns, the in-memory buffer is explicitly zeroed. Google's data handling is governed by their API Terms of Service.`,
  },
  {
    title: "Authentication",
    body: `We use Supabase Auth with magic links (passwordless email). We do not store passwords. Session tokens are stored as HTTP-only cookies.`,
  },
  {
    title: "Credits and billing",
    body: `Credit balances and usage counts are stored in our Supabase database. If you upgrade to Pro, payment is processed by Stripe. We never see or store your payment card details.`,
  },
  {
    title: "Data retention",
    body: `Analysis metadata records are retained for your account history. You can request deletion of your account and all associated records by emailing support@gstguard.in. We will process deletion within 7 working days.`,
  },
  {
    title: "Third-party services",
    body: `We use: Supabase (auth + database, hosted on AWS ap-south-1), Google Gemini API (invoice field extraction), Stripe (payments). We do not use analytics tracking, advertising SDKs, or social media pixels.`,
  },
  {
    title: "Security",
    body: `All data in transit is encrypted with TLS 1.3. Supabase Row-Level Security (RLS) ensures users can only access their own records. API routes are protected with JWT-based Supabase session verification. File upload size is capped at 5 MB.`,
  },
  {
    title: "Your rights",
    body: `You have the right to access, correct, or delete your data. Contact support@gstguard.in for any data requests. We will respond within 7 working days.`,
  },
  {
    title: "Contact",
    body: `For privacy questions or data requests: support@gstguard.in`,
  },
];

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-[#080c14] relative">
      <div className="pointer-events-none fixed inset-0 bg-grid opacity-100" />

      {/* Nav */}
      <div className="relative z-10 max-w-3xl mx-auto px-6 py-6">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-300 transition-colors"
        >
          <ArrowLeft size={14} />
          Back to home
        </Link>
      </div>

      {/* Content */}
      <main className="relative z-10 max-w-3xl mx-auto px-6 pb-24">
        {/* Header */}
        <div className="flex items-center gap-3 mb-3">
          <div className="w-9 h-9 rounded-xl bg-[#f59e0b] flex items-center justify-center shadow-[0_0_16px_rgba(245,158,11,0.4)]">
            <ShieldCheck size={16} className="text-[#080c14]" />
          </div>
          <span className="font-semibold text-base">GSTGuard</span>
        </div>

        <h1 className="text-3xl md:text-4xl font-black mb-2">Privacy Policy</h1>
        <p className="text-slate-500 text-sm mb-10 font-mono">
          Last updated: January 2026 · Effective immediately
        </p>

        {/* TL;DR box */}
        <div className="card p-5 mb-10"
          style={{ borderColor: "rgba(16,185,129,0.2)", background: "rgba(16,185,129,0.03)" }}>
          <p className="text-xs font-mono text-emerald-400 mb-2 uppercase tracking-widest">TL;DR</p>
          <ul className="space-y-1.5 text-sm text-slate-300">
            {[
              "Your invoice files are never stored — processed in memory only",
              "We store only invoice metadata (numbers, totals) for your history",
              "No advertising. No tracking. No selling your data.",
              "You can delete your account and all data at any time",
            ].map((t) => (
              <li key={t} className="flex items-start gap-2">
                <span className="text-emerald-400 mt-0.5 shrink-0">✓</span>
                {t}
              </li>
            ))}
          </ul>
        </div>

        {/* Sections */}
        <div className="space-y-8">
          {SECTIONS.map(({ title, body }, i) => (
            <div key={title} className="card p-6">
              <h2 className="text-base font-bold mb-3 flex items-center gap-2">
                <span className="font-mono text-xs text-slate-600">{String(i + 1).padStart(2, "0")}</span>
                {title}
              </h2>
              <p className="text-sm text-slate-400 leading-relaxed">{body}</p>
            </div>
          ))}
        </div>

        <p className="text-center text-xs text-slate-700 mt-12 font-mono">
          GSTGuard is not affiliated with the Government of India or GSTN.
        </p>
      </main>
    </div>
  );
}
