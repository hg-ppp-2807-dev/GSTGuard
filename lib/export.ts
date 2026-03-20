// lib/export.ts
// Generates downloadable CSV / JSON reports from analysis records.
// Pure client-side — no server round-trip, no file storage.

import { AnalysisRecord } from "@/types";

// ── CSV ───────────────────────────────────────────────────────────────────────

const CSV_HEADERS = [
  "Analysis Date",
  "Invoice Number",
  "Supplier Name",
  "Supplier GSTIN",
  "Invoice Date",
  "Invoice Type",
  "Grand Total (₹)",
  "Total GST (₹)",
  "Eligible ITC (₹)",
  "Blocked ITC (₹)",
  "RCM Pending (₹)",
  "ITC Status",
  "Compliance Errors",
  "Compliance Warnings",
  "Reverse Charge",
];

function escCsv(val: unknown): string {
  const s = val == null ? "" : String(val);
  // Wrap in quotes if contains comma, quote, or newline
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function fmtDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return iso;
  }
}

function fmtInr(n: number): string {
  return n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function recordsToCsv(records: AnalysisRecord[]): string {
  const rows: string[] = [CSV_HEADERS.join(",")];

  for (const r of records) {
    const row = [
      fmtDate(r.processed_at),
      r.invoice_number,
      r.supplier_name,
      r.supplier_gstin,
      fmtDate(r.invoice_date),
      r.invoice_type,
      fmtInr(r.grand_total),
      fmtInr(r.total_gst),
      fmtInr(r.eligible_itc),
      fmtInr(r.blocked_itc),
      fmtInr(r.pending_itc),
      r.itc_status,
      r.flag_errors,
      r.flag_warnings,
      r.reverse_charge ? "Yes" : "No",
    ].map(escCsv);

    rows.push(row.join(","));
  }

  return rows.join("\r\n");
}

// ── Summary row appended at end of CSV ───────────────────────────────────────

export function recordsToCsvWithSummary(records: AnalysisRecord[]): string {
  const base = recordsToCsv(records);

  const totals = records.reduce(
    (acc, r) => ({
      grand_total:  acc.grand_total  + (r.grand_total  ?? 0),
      total_gst:    acc.total_gst    + (r.total_gst    ?? 0),
      eligible_itc: acc.eligible_itc + (r.eligible_itc ?? 0),
      blocked_itc:  acc.blocked_itc  + (r.blocked_itc  ?? 0),
      pending_itc:  acc.pending_itc  + (r.pending_itc  ?? 0),
    }),
    { grand_total: 0, total_gst: 0, eligible_itc: 0, blocked_itc: 0, pending_itc: 0 }
  );

  const summaryRow = [
    "TOTALS",
    `${records.length} invoices`,
    "",
    "",
    "",
    "",
    fmtInr(totals.grand_total),
    fmtInr(totals.total_gst),
    fmtInr(totals.eligible_itc),
    fmtInr(totals.blocked_itc),
    fmtInr(totals.pending_itc),
    "",
    "",
    "",
    "",
  ]
    .map(escCsv)
    .join(",");

  return `${base}\r\n${summaryRow}`;
}

// ── JSON export ───────────────────────────────────────────────────────────────

export function recordsToJson(records: AnalysisRecord[]): string {
  const payload = {
    exported_at: new Date().toISOString(),
    record_count: records.length,
    summary: {
      total_eligible_itc: records.reduce((s, r) => s + r.eligible_itc, 0),
      total_blocked_itc:  records.reduce((s, r) => s + r.blocked_itc,  0),
      total_pending_itc:  records.reduce((s, r) => s + r.pending_itc,  0),
      total_gst_paid:     records.reduce((s, r) => s + r.total_gst,    0),
    },
    records,
  };
  return JSON.stringify(payload, null, 2);
}

// ── Browser download helpers ──────────────────────────────────────────────────

export function downloadFile(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement("a");
  a.href     = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function downloadCsv(records: AnalysisRecord[], filename = "gstguard_export.csv") {
  downloadFile(recordsToCsvWithSummary(records), filename, "text/csv;charset=utf-8;");
}

export function downloadJson(records: AnalysisRecord[], filename = "gstguard_export.json") {
  downloadFile(recordsToJson(records), filename, "application/json");
}

// ── Filename helpers ──────────────────────────────────────────────────────────

export function exportFilename(ext: "csv" | "json"): string {
  const d = new Date();
  const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  return `gstguard_${stamp}.${ext}`;
}
