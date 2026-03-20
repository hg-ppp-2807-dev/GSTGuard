// components/ResultCard.tsx
"use client";

import { useState } from "react";
import {
  CheckCircle,
  XCircle,
  AlertTriangle,
  Info,
  ChevronDown,
  ChevronUp,
  Copy,
  Check,
  Languages,
  Building2,
  Calendar,
  Hash,
  IndianRupee,
  Download,
} from "lucide-react";
import { ProcessInvoiceResult, ITCStatus, ComplianceFlag, LineItemITCDecision } from "@/types";

/* ─── Translations ─────────────────────────────────────────────────────────── */
const T = {
  en: {
    invoiceDetails:  "Invoice Details",
    itcDecision:     "ITC Decision",
    complianceFlags: "Compliance Flags",
    lineItems:       "Line Item Breakdown",
    eligibleItc:     "Eligible ITC",
    blockedItc:      "Blocked [S.17(5)]",
    rcmPending:      "RCM Pending",
    supplier:        "Supplier",
    buyer:           "Buyer",
    invoiceNo:       "Invoice No.",
    date:            "Date",
    grandTotal:      "Grand Total",
    confidence:      "Extraction confidence",
    copyReport:      "Copy report",
    copied:          "Copied!",
    notes:           "Notes",
    ruleApplied:     "Rule applied",
    noFlags:         "No compliance issues detected.",
    statusLabels: {
      ELIGIBLE:          "ITC Fully Eligible",
      BLOCKED:           "ITC Blocked",
      PARTIALLY_ELIGIBLE:"Partially Eligible",
      RCM_PENDING:       "RCM — Pay First",
      TIME_BARRED:       "Time-Barred",
      INVALID_GSTIN:     "Invalid GSTIN",
    } as Record<ITCStatus, string>,
  },
  hi: {
    invoiceDetails:  "चालान विवरण",
    itcDecision:     "ITC निर्णय",
    complianceFlags: "अनुपालन चेतावनियाँ",
    lineItems:       "लाइन आइटम विवरण",
    eligibleItc:     "पात्र ITC",
    blockedItc:      "अवरुद्ध [धा.17(5)]",
    rcmPending:      "RCM बकाया",
    supplier:        "आपूर्तिकर्ता",
    buyer:           "खरीदार",
    invoiceNo:       "चालान नं.",
    date:            "तारीख",
    grandTotal:      "कुल राशि",
    confidence:      "निष्कर्षण विश्वास",
    copyReport:      "रिपोर्ट कॉपी करें",
    copied:          "कॉपी हो गया!",
    notes:           "नोट्स",
    ruleApplied:     "लागू नियम",
    noFlags:         "कोई अनुपालन समस्या नहीं मिली।",
    statusLabels: {
      ELIGIBLE:          "ITC पूरी तरह पात्र",
      BLOCKED:           "ITC अवरुद्ध",
      PARTIALLY_ELIGIBLE:"आंशिक रूप से पात्र",
      RCM_PENDING:       "RCM — पहले भुगतान करें",
      TIME_BARRED:       "समय-सीमा समाप्त",
      INVALID_GSTIN:     "अमान्य GSTIN",
    } as Record<ITCStatus, string>,
  },
};

/* ─── Helpers ──────────────────────────────────────────────────────────────── */
function inr(n: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n);
}

function statusStyle(s: ITCStatus): { badge: string; icon: React.ReactNode; border: string } {
  const map: Record<ITCStatus, { badge: string; icon: React.ReactNode; border: string }> = {
    ELIGIBLE:          { badge: "badge-green",  icon: <CheckCircle  size={16} className="text-emerald-400" />, border: "rgba(16,185,129,0.2)" },
    BLOCKED:           { badge: "badge-red",    icon: <XCircle      size={16} className="text-red-400" />,     border: "rgba(239,68,68,0.2)" },
    PARTIALLY_ELIGIBLE:{ badge: "badge-yellow", icon: <AlertTriangle size={16} className="text-amber-400" />,  border: "rgba(245,158,11,0.2)" },
    RCM_PENDING:       { badge: "badge-yellow", icon: <Info         size={16} className="text-amber-400" />,   border: "rgba(245,158,11,0.2)" },
    TIME_BARRED:       { badge: "badge-red",    icon: <XCircle      size={16} className="text-red-400" />,     border: "rgba(239,68,68,0.2)" },
    INVALID_GSTIN:     { badge: "badge-red",    icon: <XCircle      size={16} className="text-red-400" />,     border: "rgba(239,68,68,0.2)" },
  };
  return map[s] ?? map.BLOCKED;
}

function flagStyle(s: "ERROR" | "WARNING" | "INFO"): { icon: React.ReactNode; text: string } {
  return {
    ERROR:   { icon: <XCircle      size={12} className="text-red-400 shrink-0 mt-0.5"    />, text: "text-red-300"   },
    WARNING: { icon: <AlertTriangle size={12} className="text-amber-400 shrink-0 mt-0.5" />, text: "text-amber-300" },
    INFO:    { icon: <Info         size={12} className="text-sky-400 shrink-0 mt-0.5"    />, text: "text-slate-400" },
  }[s];
}

/* ─── Collapsible section ──────────────────────────────────────────────────── */
function Section({ title, badge, children, defaultOpen = true }: {
  title: string;
  badge?: React.ReactNode;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="card overflow-hidden">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-5 py-4 hover:bg-white/[0.02] transition-colors"
      >
        <div className="flex items-center gap-2.5">
          <span className="label">{title}</span>
          {badge}
        </div>
        {open
          ? <ChevronUp   size={14} className="text-slate-600" />
          : <ChevronDown size={14} className="text-slate-600" />}
      </button>
      {open && <div className="px-5 pb-5">{children}</div>}
    </div>
  );
}

/* ─── Main component ───────────────────────────────────────────────────────── */
export function ResultCard({ result }: { result: ProcessInvoiceResult }) {
  const [lang, setLang] = useState<"en" | "hi">("en");
  const [copied, setCopied] = useState(false);
  const t = T[lang];

  const { invoice: inv, itc, flags, extraction_confidence } = result;
  const style = statusStyle(itc.status);

  const errors   = flags.filter((f) => f.severity === "ERROR");
  const warnings = flags.filter((f) => f.severity === "WARNING");
  const infos    = flags.filter((f) => f.severity === "INFO");

  /* Copy plain-text report */
  function copyReport() {
    const lines = [
      `GSTGuard Analysis Report`,
      `ID: ${result.analysis_id}`,
      `Processed: ${new Date(result.processed_at).toLocaleString("en-IN")}`,
      ``,
      `INVOICE`,
      `  Number:   ${inv.invoice_number}`,
      `  Date:     ${inv.invoice_date}`,
      `  Supplier: ${inv.supplier_name} (${inv.supplier_gstin})`,
      `  Buyer:    ${inv.buyer_name} (${inv.buyer_gstin})`,
      `  Total:    ${inr(inv.grand_total)}`,
      ``,
      `ITC DECISION: ${itc.status}`,
      `  Eligible ITC: ${inr(itc.eligible_itc)}`,
      `  Blocked ITC:  ${inr(itc.blocked_itc)}`,
      `  RCM Pending:  ${inr(itc.pending_itc)}`,
      `  Rule: ${itc.rule_applied}`,
      ``,
      `NOTES`,
      ...itc.notes.map((n) => `  • ${n}`),
      ``,
      `FLAGS (${flags.length})`,
      ...flags.map((f) => `  [${f.severity}] ${f.message}`),
    ];
    navigator.clipboard.writeText(lines.join("\n")).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  /* Export CSV of line items */
  function exportCSV() {
    const header = ["#", "Description", "HSN/SAC", "Total GST", "Eligible ITC", "Status", "Rule"];
    const rows = itc.line_items.map((li, i) => [
      i + 1,
      `"${li.description}"`,
      li.hsn_sac,
      li.total_gst,
      li.eligible_itc,
      li.status,
      `"${li.rule ?? ""}"`,
    ]);
    const csv = [header.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement("a");
    a.href     = url;
    a.download = `gstguard_${inv.invoice_number || result.analysis_id}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-3">

      {/* ── Header bar ── */}
      <div
        className="card p-5"
        style={{ borderColor: style.border, background: `${style.border.replace("0.2", "0.04")}` }}
      >
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              {style.icon}
              <span className={style.badge}>{t.statusLabels[itc.status]}</span>
              <span className="text-[10px] font-mono text-slate-600 ml-1">
                {extraction_confidence}% confidence
              </span>
            </div>
            <p className="text-xs text-slate-500 font-mono">{itc.rule_applied}</p>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Lang toggle */}
            <button
              onClick={() => setLang(lang === "en" ? "hi" : "en")}
              className="flex items-center gap-1.5 text-xs border rounded-lg px-3 py-1.5 text-slate-400 hover:text-slate-200 transition-colors"
              style={{ borderColor: "rgba(255,255,255,0.1)" }}
            >
              <Languages size={12} />
              {lang === "en" ? "हिंदी" : "English"}
            </button>
            {/* Copy */}
            <button
              onClick={copyReport}
              className="flex items-center gap-1.5 text-xs border rounded-lg px-3 py-1.5 text-slate-400 hover:text-slate-200 transition-colors"
              style={{ borderColor: "rgba(255,255,255,0.1)" }}
            >
              {copied ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
              {copied ? t.copied : t.copyReport}
            </button>
          </div>
        </div>

        {/* ITC amounts */}
        <div className="grid grid-cols-3 gap-3 mt-5">
          {[
            { label: t.eligibleItc, value: itc.eligible_itc, color: "text-emerald-400", bg: "bg-emerald-500/8",   border: "rgba(16,185,129,0.2)"  },
            { label: t.blockedItc,  value: itc.blocked_itc,  color: "text-red-400",     bg: "bg-red-500/8",       border: "rgba(239,68,68,0.2)"    },
            { label: t.rcmPending,  value: itc.pending_itc,  color: "text-amber-400",   bg: "bg-amber-500/8",     border: "rgba(245,158,11,0.2)"   },
          ].map(({ label, value, color, bg, border }) => (
            <div key={label} className={`${bg} rounded-xl p-3.5 border`} style={{ borderColor: border }}>
              <p className="label mb-1">{label}</p>
              <p className={`${color} font-mono font-bold text-base`}>{inr(value)}</p>
            </div>
          ))}
        </div>

        {/* Notes */}
        {itc.notes.length > 0 && (
          <ul className="mt-4 space-y-1.5">
            {itc.notes.map((n, i) => (
              <li key={i} className="flex items-start gap-2 text-xs text-slate-500">
                <span className="w-1 h-1 rounded-full bg-[#f59e0b]/50 mt-1.5 shrink-0" />
                {n}
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* ── Invoice Details ── */}
      <Section title={t.invoiceDetails}>
        <div className="grid grid-cols-2 gap-x-6 gap-y-3 text-xs">
          {[
            { icon: Hash,      label: t.invoiceNo,  value: inv.invoice_number  || "—" },
            { icon: Calendar,  label: t.date,        value: inv.invoice_date    || "—" },
            { icon: Building2, label: t.supplier,   value: `${inv.supplier_name} · ${inv.supplier_gstin || "No GSTIN"}` },
            { icon: Building2, label: t.buyer,      value: inv.buyer_gstin ? `${inv.buyer_name} · ${inv.buyer_gstin}` : (inv.buyer_name || "—") },
            { icon: IndianRupee, label: t.grandTotal, value: inr(inv.grand_total) },
            { icon: Hash,      label: "Type",        value: `${inv.invoice_type}${inv.reverse_charge ? " · RCM" : ""}` },
          ].map(({ icon: Icon, label, value }) => (
            <div key={label} className="flex items-start gap-2">
              <Icon size={11} className="text-slate-600 mt-0.5 shrink-0" />
              <div>
                <p className="label">{label}</p>
                <p className="text-slate-300 font-mono text-xs mt-0.5 break-all">{value}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Tax summary row */}
        <div className="mt-5 pt-4 divider grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: "CGST", value: inv.total_cgst },
            { label: "SGST", value: inv.total_sgst },
            { label: "IGST", value: inv.total_igst },
            { label: "CESS", value: inv.total_cess },
          ].map(({ label, value }) => (
            <div key={label}>
              <p className="label mb-0.5">{label}</p>
              <p className="font-mono text-xs text-slate-300">{inr(value)}</p>
            </div>
          ))}
        </div>
      </Section>

      {/* ── Compliance Flags ── */}
      <Section
        title={t.complianceFlags}
        badge={
          <div className="flex gap-1.5">
            {errors.length   > 0 && <span className="badge-red    text-[10px] px-1.5 py-0">{errors.length}e</span>}
            {warnings.length > 0 && <span className="badge-yellow text-[10px] px-1.5 py-0">{warnings.length}w</span>}
            {infos.length    > 0 && <span className="badge-pending text-[10px] px-1.5 py-0 bg-sky-500/10 text-sky-400 border-sky-500/25">{infos.length}i</span>}
          </div>
        }
      >
        {flags.length === 0 ? (
          <p className="text-xs text-emerald-400 font-mono">{t.noFlags}</p>
        ) : (
          <div className="space-y-0">
            {flags.map((flag, i) => {
              const { icon, text } = flagStyle(flag.severity);
              return (
                <div key={i} className="flex items-start gap-2.5 py-2.5 border-b border-white/[0.04] last:border-none">
                  {icon}
                  <div>
                    <p className={`text-xs ${text}`}>{flag.message}</p>
                    {flag.code && (
                      <span className="text-[10px] font-mono text-slate-700">[{flag.code}]</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Section>

      {/* ── Line Items ── */}
      {itc.line_items.length > 0 && (
        <Section
          title={`${t.lineItems} (${itc.line_items.length})`}
          defaultOpen={false}
          badge={
            <button
              onClick={(e) => { e.stopPropagation(); exportCSV(); }}
              className="flex items-center gap-1 text-[10px] text-slate-500 hover:text-[#f59e0b] border rounded px-2 py-0.5 transition-colors"
              style={{ borderColor: "rgba(255,255,255,0.08)" }}
            >
              <Download size={9} /> CSV
            </button>
          }
        >
          <div className="-mx-1 overflow-x-auto">
            <table className="w-full text-xs min-w-[600px]">
              <thead>
                <tr className="border-b border-white/[0.06]">
                  {["#", "Description", "HSN/SAC", "Total GST", "Eligible", "Status"].map((h) => (
                    <th key={h} className="px-2 py-2 text-left label font-normal whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {itc.line_items.map((li: LineItemITCDecision, i: number) => (
                  <tr key={i} className="border-b border-white/[0.03] hover:bg-white/[0.015] last:border-none">
                    <td className="px-2 py-2.5 font-mono text-slate-700">{i + 1}</td>
                    <td className="px-2 py-2.5 text-slate-400 max-w-[180px] truncate" title={li.description}>{li.description || "—"}</td>
                    <td className="px-2 py-2.5 font-mono text-slate-500 whitespace-nowrap">{li.hsn_sac || "—"}</td>
                    <td className="px-2 py-2.5 font-mono text-slate-300 whitespace-nowrap">{inr(li.total_gst)}</td>
                    <td className="px-2 py-2.5 font-mono text-emerald-400 whitespace-nowrap">{inr(li.eligible_itc)}</td>
                    <td className="px-2 py-2.5 whitespace-nowrap">
                      {li.status === "ELIGIBLE"
                        ? <CheckCircle  size={12} className="text-emerald-400" />
                        : li.status === "BLOCKED"
                        ? <XCircle      size={12} className="text-red-400" />
                        : <AlertTriangle size={12} className="text-amber-400" />}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
      )}
    </div>
  );
}
