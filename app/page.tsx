// app/page.tsx
import Link from "next/link";
import {
  ShieldCheck,
  Zap,
  FileSearch,
  TriangleAlert,
  ArrowRight,
  CheckCircle,
  Lock,
  IndianRupee,
} from "lucide-react";

/* ─── Static data ─────────────────────────────────────────────────────────── */

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Upload invoice",
    body: "Drop any GST invoice — blurry photo, multi-page PDF, handwritten bill. We handle all formats.",
    icon: FileSearch,
  },
  {
    step: "02",
    title: "AI extracts the data",
    body: "Gemini 1.5 Flash reads every field: GSTIN, HSN codes, tax amounts, line items. In seconds.",
    icon: Zap,
  },
  {
    step: "03",
    title: "Rule engine decides ITC",
    body: "A deterministic CGST Act engine — not AI guesswork — tells you exactly what you can claim.",
    icon: ShieldCheck,
  },
];

const BENEFITS = [
  "Section 17(5) blocked credit detection",
  "Supplier GSTIN validation (modulus-36)",
  "Inter-state IGST vs CGST/SGST cross-check",
  "Section 16(4) time-barred ITC alerts",
  "Math integrity check on all tax amounts",
  "GSTR-2B match advisory before filing",
  "RCM invoice payment reminders",
  "e-Invoice IRN verification for ≥₹5L invoices",
];

const PRICING = [
  {
    name: "Free",
    price: "₹0",
    period: "",
    credits: "10 analyses / month",
    features: [
      "Full ITC eligibility check",
      "AI extraction (Gemini)",
      "Compliance flags",
      "7-day history",
    ],
    cta: "Start free",
    href: "/login",
    highlight: false,
  },
  {
    name: "Pro",
    price: "₹99",
    period: "/ month",
    credits: "Unlimited analyses",
    features: [
      "Everything in Free",
      "Bulk upload (20 invoices)",
      "CSV / Excel export",
      "Priority support",
      "Unlimited history",
    ],
    cta: "Upgrade to Pro",
    href: "/login",
    highlight: true,
  },
];

/* ─── Page ────────────────────────────────────────────────────────────────── */

export default function LandingPage() {
  return (
    <div className="relative overflow-x-hidden">

      {/* ── Background layers ─────────────────────────────────────────────── */}
      <div className="pointer-events-none fixed inset-0 bg-grid opacity-100" />
      <div className="pointer-events-none fixed inset-0 bg-vignette" />

      {/* ── Nav ───────────────────────────────────────────────────────────── */}
      <nav className="relative z-10 flex items-center justify-between px-6 py-5 max-w-6xl mx-auto">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#f59e0b] flex items-center justify-center shadow-[0_0_16px_rgba(245,158,11,0.5)]">
            <ShieldCheck size={16} className="text-[#080c14]" />
          </div>
          <span className="font-semibold text-base tracking-tight">GSTGuard</span>
        </div>

        <div className="hidden md:flex items-center gap-8 text-sm text-slate-400">
          <a href="#how" className="hover:text-white transition-colors">How it works</a>
          <a href="#pricing" className="hover:text-white transition-colors">Pricing</a>
          <a href="/privacy" className="hover:text-white transition-colors">Privacy</a>
        </div>

        <div className="flex items-center gap-3">
          <Link href="/login" className="text-sm text-slate-400 hover:text-white transition-colors px-3 py-2">
            Sign in
          </Link>
          <Link href="/login" className="btn-gold text-sm px-4 py-2">
            Try free
          </Link>
        </div>
      </nav>

      {/* ── Hero ──────────────────────────────────────────────────────────── */}
      <section className="relative z-10 max-w-6xl mx-auto px-6 pt-20 pb-28 text-center">

        {/* Status pill */}
        <div className="anim-1 inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-mono text-amber-400 mb-10"
          style={{ borderColor: "rgba(245,158,11,0.25)", background: "rgba(245,158,11,0.06)" }}>
          <span className="w-1.5 h-1.5 rounded-full bg-amber-400 dot-pulse" />
          GST 2026 ITC rules · Section 16 + 17(5) CGST Act
        </div>

        {/* Headline — Fraunces applied via h1 base style */}
        <h1 className="anim-2 text-5xl md:text-[72px] font-black leading-[1.02] tracking-tight mb-6">
          Check GST invoices
          <br />
          <em className="not-italic text-[#f59e0b]">instantly.</em>
        </h1>

        <p className="anim-3 text-slate-400 text-lg md:text-xl max-w-2xl mx-auto mb-10 leading-relaxed">
          Upload any invoice. Our AI extracts every field, then a deterministic
          rule engine tells you exactly what ITC you can claim — and what you can't.
          No guesswork. No penalties.
        </p>

        <div className="anim-4 flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link href="/login" className="btn-gold text-base px-7 py-3 flex items-center gap-2">
            Analyze your first invoice free
            <ArrowRight size={16} />
          </Link>
          <a href="#how" className="btn-outline text-sm">
            See how it works
          </a>
        </div>

        {/* Trust strip */}
        <div className="anim-5 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 mt-14 text-xs text-slate-600 font-mono">
          {[
            "Zero file storage",
            "Memory-only processing",
            "CGST Act 2024 compliant",
            "10 free analyses",
          ].map((t) => (
            <span key={t} className="flex items-center gap-1.5">
              <CheckCircle size={11} className="text-emerald-500" />
              {t}
            </span>
          ))}
        </div>

        {/* Hero card — floating invoice mockup */}
        <div className="mt-20 flex justify-center">
          <div className="card float w-full max-w-sm p-5 text-left"
            style={{ boxShadow: "0 0 60px rgba(0,0,0,0.6), 0 0 1px rgba(255,255,255,0.08)" }}>
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="label mb-0.5">Invoice #GST/2025/1142</p>
                <p className="text-sm font-semibold text-slate-200">Acme Supplies Pvt Ltd</p>
              </div>
              <span className="badge-green text-[11px]">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                ITC Eligible
              </span>
            </div>
            <div className="divider mb-4" />
            <div className="grid grid-cols-2 gap-3 text-xs">
              {[
                ["Grand Total", "₹1,18,000"],
                ["Total GST", "₹18,000"],
                ["Eligible ITC", "₹18,000"],
                ["Blocked [17(5)]", "₹0"],
              ].map(([k, v]) => (
                <div key={k}>
                  <p className="label mb-1">{k}</p>
                  <p className="mono-val text-sm">{v}</p>
                </div>
              ))}
            </div>
            <div className="divider mt-4 mb-3" />
            <p className="text-[11px] text-slate-600 font-mono">
              ✓ Verified in GSTR-2B · Section 16(4) OK · GSTIN valid
            </p>
          </div>
        </div>
      </section>

      {/* ── How it works ──────────────────────────────────────────────────── */}
      <section id="how" className="relative z-10 max-w-6xl mx-auto px-6 py-24">
        <div className="text-center mb-16">
          <p className="label mb-3">How it works</p>
          <h2 className="text-3xl md:text-4xl font-black">
            Three steps to compliance clarity
          </h2>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {HOW_IT_WORKS.map(({ step, title, body, icon: Icon }) => (
            <div key={step} className="card p-6">
              <p className="font-mono text-4xl font-black text-white/5 mb-4 leading-none">{step}</p>
              <div className="w-10 h-10 rounded-lg bg-[#f59e0b]/10 flex items-center justify-center mb-4">
                <Icon size={18} className="text-[#f59e0b]" />
              </div>
              <h3 className="text-base font-bold mb-2">{title}</h3>
              <p className="text-sm text-slate-400 leading-relaxed">{body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Benefits ──────────────────────────────────────────────────────── */}
      <section className="relative z-10 max-w-6xl mx-auto px-6 py-16">
        <div className="card p-8 md:p-12"
          style={{ background: "rgba(245,158,11,0.03)", borderColor: "rgba(245,158,11,0.12)" }}>
          <div className="grid md:grid-cols-2 gap-8 items-center">
            <div>
              <p className="label mb-3">Built on real CGST law</p>
              <h2 className="text-2xl md:text-3xl font-black mb-4">
                Every rule in the engine
                <br />
                <span className="text-[#f59e0b]">cites its section.</span>
              </h2>
              <p className="text-slate-400 text-sm leading-relaxed">
                No black-box AI decisions. Our rule engine is deterministic code that maps
                directly to CGST Act sections. Section 17(5) blocking, Section 16 time limits,
                Rule 36(4) GSTR-2B compliance — all transparent, all auditable.
              </p>
            </div>
            <ul className="grid grid-cols-1 gap-2">
              {BENEFITS.map((b) => (
                <li key={b} className="flex items-center gap-2.5 text-sm text-slate-300">
                  <CheckCircle size={13} className="text-emerald-400 shrink-0" />
                  {b}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* ── Privacy CTA ───────────────────────────────────────────────────── */}
      <section className="relative z-10 max-w-6xl mx-auto px-6 py-10">
        <div className="card p-6 flex flex-col md:flex-row items-start md:items-center gap-5">
          <div className="w-12 h-12 rounded-xl bg-blue-500/10 flex items-center justify-center shrink-0">
            <Lock size={20} className="text-blue-400" />
          </div>
          <div className="flex-1">
            <h3 className="font-bold mb-1 text-sm">Your invoices never touch our storage</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Files are read into server memory, analyzed, and the buffer is immediately garbage-collected.
              Zero bytes of invoice content are written to disk or database.
              Only metadata (invoice number, totals) is stored for your history.
            </p>
          </div>
          <Link href="/privacy" className="text-xs text-blue-400 hover:text-blue-300 transition-colors shrink-0 flex items-center gap-1">
            Read privacy policy <ArrowRight size={11} />
          </Link>
        </div>
      </section>

      {/* ── Pricing ───────────────────────────────────────────────────────── */}
      <section id="pricing" className="relative z-10 max-w-6xl mx-auto px-6 py-24">
        <div className="text-center mb-14">
          <p className="label mb-3">Pricing</p>
          <h2 className="text-3xl md:text-4xl font-black">Simple, honest pricing</h2>
          <p className="text-slate-500 text-sm mt-2">Start free. Upgrade when you need more.</p>
        </div>

        <div className="grid md:grid-cols-2 gap-5 max-w-2xl mx-auto">
          {PRICING.map((plan) => (
            <div
              key={plan.name}
              className="card p-7 flex flex-col"
              style={
                plan.highlight
                  ? { borderColor: "rgba(245,158,11,0.3)", background: "rgba(245,158,11,0.04)" }
                  : {}
              }
            >
              {plan.highlight && (
                <span className="badge-yellow self-start mb-4 text-[11px]">Most popular</span>
              )}
              <h3 className="text-lg font-bold">{plan.name}</h3>
              <div className="mt-2 mb-1 flex items-baseline gap-1">
                <span className="text-3xl font-black font-mono text-[#f59e0b]">{plan.price}</span>
                {plan.period && <span className="text-slate-500 text-sm">{plan.period}</span>}
              </div>
              <p className="text-xs font-mono text-slate-500 mb-6">{plan.credits}</p>

              <ul className="space-y-2 flex-1 mb-7">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-center gap-2 text-sm text-slate-300">
                    <CheckCircle size={12} className="text-emerald-400 shrink-0" />
                    {f}
                  </li>
                ))}
              </ul>

              <Link
                href={plan.href}
                className={plan.highlight ? "btn-gold text-sm justify-center" : "btn-outline text-sm justify-center"}
              >
                {plan.cta}
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* ── CTA strip ─────────────────────────────────────────────────────── */}
      <section className="relative z-10 max-w-6xl mx-auto px-6 py-20">
        <div className="text-center">
          <h2 className="text-3xl md:text-5xl font-black mb-4">
            Stop leaving ITC on the table.
          </h2>
          <p className="text-slate-400 mb-8 text-lg max-w-xl mx-auto">
            10 free analyses. No credit card. See your compliance status in under 10 seconds.
          </p>
          <Link href="/login" className="btn-gold text-base px-8 py-3.5 inline-flex items-center gap-2">
            <IndianRupee size={16} />
            Start saving ITC — it's free
          </Link>
        </div>
      </section>

      {/* ── Footer ────────────────────────────────────────────────────────── */}
      <footer className="relative z-10 max-w-6xl mx-auto px-6 py-8 divider mt-4">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-slate-600">
          <span className="flex items-center gap-1.5">
            <ShieldCheck size={12} className="text-[#f59e0b]/50" />
            GSTGuard © {new Date().getFullYear()} · Built for Indian GST compliance
          </span>
          <div className="flex gap-6">
            <Link href="/privacy" className="hover:text-slate-400 transition-colors">Privacy Policy</Link>
            <a href="mailto:support@gstguard.in" className="hover:text-slate-400 transition-colors">Support</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
