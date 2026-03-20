// lib/gst-rules.ts
// Deterministic GST ITC eligibility engine
// References: CGST Act 2017, Section 16, 17(5); CGST Rules 2017, Rule 36(4)
// Up to date with Finance Act 2024 amendments (effective FY 2025-26)

import {
  ExtractedInvoice,
  ITCDecision,
  ITCStatus,
  LineItem,
  LineItemITCDecision,
  ComplianceFlag,
} from "@/types";

// ─── Section 17(5) Blocked HSN ranges ────────────────────────────────────────
// Motor vehicles (≤13 passengers) — 17(5)(a)
const MOTOR_VEHICLE_HSN = { min: 8701, max: 8716 };

// Aircraft & vessels — 17(5)(a)(ii)
const AIRCRAFT_HSN = [
  { min: 8801, max: 8806 },
  { min: 8901, max: 8908 },
];

// Food & beverages HSN — 17(5)(b)(i)
const FOOD_HSN = [
  { min: 401, max: 410 },   // Dairy
  { min: 1601, max: 1605 }, // Prepared meats
  { min: 1701, max: 1704 }, // Sugar/confectionery
  { min: 1901, max: 1905 }, // Bakery
  { min: 2001, max: 2009 }, // Preserved veg/fruit
  { min: 2101, max: 2106 }, // Misc food
  { min: 2201, max: 2209 }, // Beverages
  { min: 2401, max: 2403 }, // Tobacco
];

// Personal care HSN — 17(5)(b)(iii)
const PERSONAL_CARE_HSN = [
  { min: 3301, max: 3307 }, // Perfumery, cosmetics
  { min: 3401, max: 3402 }, // Soap
];

// SAC blocked codes — 17(5) services
const BLOCKED_SAC_PREFIXES: Record<string, string> = {
  "9963": "Accommodation / outdoor catering [S.17(5)(b)(ii)]",
  "9972": "Real estate construction [S.17(5)(c)/(d)]",
  "9996": "Club, fitness, recreational [S.17(5)(b)(iv)]",
  "9997": "Personal grooming / beauty [S.17(5)(b)(iii)]",
  "9993": "Health & social services [S.17(5)(b)(iii)]",
  "9987": "Maintenance/repair of personal vehicles [S.17(5)(a)]",
};

// ─── GSTIN Validator ──────────────────────────────────────────────────────────
export function validateGSTIN(gstin: string): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  if (!gstin) return { valid: false, errors: ["GSTIN is empty"] };

  const g = gstin.toUpperCase().trim();
  if (g.length !== 15) {
    errors.push(`GSTIN must be 15 characters (got ${g.length})`);
    return { valid: false, errors };
  }

  const pattern = /^[0-3][0-9][A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
  if (!pattern.test(g)) {
    errors.push("GSTIN format invalid");
  }

  const stateCode = parseInt(g.slice(0, 2), 10);
  if (stateCode < 1 || stateCode > 38) {
    errors.push(`Invalid state code: ${g.slice(0, 2)}`);
  }

  // Modulus-36 check digit
  const charset = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  let sum = 0;
  for (let i = 0; i < 14; i++) {
    const v = charset.indexOf(g[i]);
    const f = i % 2 === 0 ? 1 : 2;
    const p = v * f;
    sum += Math.floor(p / 36) + (p % 36);
  }
  const expected = charset[(36 - (sum % 36)) % 36];
  if (g[14] !== expected) {
    errors.push(`Check digit invalid: expected ${expected}, got ${g[14]}`);
  }

  return { valid: errors.length === 0, errors };
}

// ─── Financial Year helpers ───────────────────────────────────────────────────
function getFY(date: Date): number {
  return date.getMonth() >= 3 ? date.getFullYear() : date.getFullYear() - 1;
}

function getCurrentFY(): number {
  return getFY(new Date());
}

// ─── HSN helpers ─────────────────────────────────────────────────────────────
function hsnNum(hsn: string): number {
  return parseInt(hsn.replace(/\s/g, "").slice(0, 4), 10) || 0;
}

function inRange(n: number, ranges: { min: number; max: number }[]): boolean {
  return ranges.some((r) => n >= r.min && n <= r.max);
}

function isService(hsn: string): boolean {
  const n = hsnNum(hsn);
  return n >= 9900 && n <= 9999;
}

// ─── Section 16 invoice-level checks ─────────────────────────────────────────
function runSection16Checks(inv: ExtractedInvoice): ComplianceFlag[] {
  const flags: ComplianceFlag[] = [];
  const today = new Date();

  // 16(2)(a) — invoice must exist
  if (!inv.invoice_number?.trim()) {
    flags.push({
      severity: "ERROR",
      code: "S16_2A",
      message: "Invoice number missing — ITC cannot be claimed [Section 16(2)(a)]",
      field: "invoice_number",
    });
  }

  // 16(2)(aa) — supplier GSTIN must be valid
  if (inv.supplier_gstin) {
    const { valid, errors } = validateGSTIN(inv.supplier_gstin);
    if (!valid) {
      flags.push({
        severity: "ERROR",
        code: "S16_2AA",
        message: `Supplier GSTIN invalid: ${errors.join("; ")} [Section 16(2)(aa)]`,
        field: "supplier_gstin",
      });
    }
  } else {
    flags.push({
      severity: "ERROR",
      code: "S16_2AA_MISSING",
      message: "Supplier GSTIN missing — required for ITC claim [Section 16(2)(aa)]",
      field: "supplier_gstin",
    });
  }

  // 16(4) — time limit: 30 Nov of next FY or due date of annual return
  const invDate = new Date(inv.invoice_date);
  const invFY = getFY(invDate);
  const curFY = getCurrentFY();
  const fyGap = curFY - invFY;

  if (fyGap > 1) {
    flags.push({
      severity: "ERROR",
      code: "S16_4_TIME_BARRED",
      message: `ITC time-barred: invoice from FY ${invFY}-${invFY + 1}. Deadline was 30 Nov ${invFY + 1} [Section 16(4)]`,
      field: "invoice_date",
    });
  } else if (fyGap === 1) {
    const deadline = new Date(`${invFY + 1}-11-30`);
    if (today > deadline) {
      flags.push({
        severity: "ERROR",
        code: "S16_4_DEADLINE_PASSED",
        message: `ITC claim deadline passed (30 Nov ${invFY + 1}) for this invoice [Section 16(4)]`,
        field: "invoice_date",
      });
    } else {
      const daysLeft = Math.ceil((deadline.getTime() - today.getTime()) / 86400000);
      flags.push({
        severity: "WARNING",
        code: "S16_4_DEADLINE_APPROACHING",
        message: `ITC deadline: 30 Nov ${invFY + 1} (${daysLeft} days left) [Section 16(4)]`,
        field: "invoice_date",
      });
    }
  }

  // Future-dated invoice
  if (invDate > today) {
    flags.push({
      severity: "WARNING",
      code: "S16_2B_FUTURE",
      message: "Invoice is future-dated — ITC only after goods/services received [Section 16(2)(b)]",
      field: "invoice_date",
    });
  }

  // 16(2)(c) — tax payment advisory (cannot verify from invoice)
  flags.push({
    severity: "INFO",
    code: "S16_2C_GSTR2B",
    message: "Verify invoice appears in GSTR-2B before claiming ITC — supplier must have paid tax [Section 16(2)(c), Rule 36(4)]",
  });

  return flags;
}

// ─── Cross-checks ─────────────────────────────────────────────────────────────
function runCrossChecks(inv: ExtractedInvoice): ComplianceFlag[] {
  const flags: ComplianceFlag[] = [];

  // IGST vs CGST+SGST based on inter/intra state
  const isInterState =
    inv.supplier_state_code &&
    inv.place_of_supply &&
    inv.supplier_state_code !== inv.place_of_supply;

  const hasIGST = inv.total_igst > 0;
  const hasCGSTSGST = inv.total_cgst > 0 || inv.total_sgst > 0;

  if (isInterState && hasCGSTSGST && !hasIGST) {
    flags.push({
      severity: "ERROR",
      code: "TAX_INTERSTATE_SHOULD_BE_IGST",
      message: `Inter-state supply (${inv.supplier_state_code}→${inv.place_of_supply}) must use IGST, not CGST/SGST [Section 7-9 IGST Act]`,
    });
  }

  if (!isInterState && hasIGST && !hasCGSTSGST) {
    flags.push({
      severity: "ERROR",
      code: "TAX_INTRASTATE_SHOULD_BE_CGSTSGST",
      message: `Intra-state supply should use CGST+SGST, not IGST [Section 8 IGST Act]`,
    });
  }

  // Math integrity (₹2 tolerance for rounding)
  const TOL = 2;
  const compTotal =
    inv.subtotal + inv.total_cgst + inv.total_sgst + inv.total_igst + inv.total_cess + (inv.round_off ?? 0);
  if (Math.abs(compTotal - inv.grand_total) > TOL) {
    flags.push({
      severity: "WARNING",
      code: "MATH_GRAND_TOTAL",
      message: `Grand total mismatch: computed ₹${compTotal.toFixed(2)}, invoice shows ₹${inv.grand_total.toFixed(2)}`,
    });
  }

  // RCM advisory
  if (inv.reverse_charge) {
    flags.push({
      severity: "INFO",
      code: "RCM_PAYMENT_REQUIRED",
      message: "RCM invoice: pay GST in cash via GSTR-3B first, then claim ITC in same tax period [Section 9(3)/(4)]",
    });
  }

  // e-Invoice IRN missing for large taxpayers
  if (!inv.e_invoice_irn && inv.grand_total >= 500000) {
    flags.push({
      severity: "WARNING",
      code: "E_INVOICE_MISSING",
      message: "Invoice ≥₹5L should have e-Invoice IRN — verify supplier is below e-invoicing threshold",
    });
  }

  return flags;
}

// ─── Per-line-item Section 17(5) check ───────────────────────────────────────
function evaluateLineItem(item: LineItem, idx: number, inv: ExtractedInvoice): LineItemITCDecision {
  const totalGST = item.cgst_amount + item.sgst_amount + item.igst_amount + item.cess_amount;
  const hsn = (item.hsn_sac ?? "").trim();
  const n = hsnNum(hsn);
  const svc = isService(hsn);

  // ── Motor vehicles 17(5)(a) ──────────────────────────────────────────────
  if (!svc && n >= MOTOR_VEHICLE_HSN.min && n <= MOTOR_VEHICLE_HSN.max) {
    return blocked(idx, item, totalGST, "Section 17(5)(a) CGST Act",
      "Motor vehicle (HSN 87xx) ITC blocked unless: (i) resale, (ii) passenger transportation business, (iii) driving training");
  }

  // ── Aircraft / Vessels 17(5)(a)(ii) ─────────────────────────────────────
  if (!svc && inRange(n, AIRCRAFT_HSN)) {
    return blocked(idx, item, totalGST, "Section 17(5)(a)(ii) CGST Act",
      "Aircraft/vessel ITC blocked unless used for specific purposes in 17(5)(a)(ii)");
  }

  // ── Food & Beverages 17(5)(b)(i) ─────────────────────────────────────────
  if (!svc && inRange(n, FOOD_HSN)) {
    return blocked(idx, item, totalGST, "Section 17(5)(b)(i) CGST Act",
      "Food & beverages ITC blocked unless making outward supply of same category or composite/mixed supply");
  }

  // ── Personal Care 17(5)(b)(iii) ─────────────────────────────────────────
  if (!svc && inRange(n, PERSONAL_CARE_HSN)) {
    return blocked(idx, item, totalGST, "Section 17(5)(b)(iii) CGST Act",
      "Cosmetics/beauty/personal care ITC blocked");
  }

  // ── SAC-based blocking (services) ────────────────────────────────────────
  if (svc) {
    for (const [prefix, reason] of Object.entries(BLOCKED_SAC_PREFIXES)) {
      if (hsn.startsWith(prefix)) {
        return blocked(idx, item, totalGST, `Section 17(5) CGST Act [SAC ${prefix}]`, reason);
      }
    }
  }

  // ── Construction / immovable property 17(5)(c)(d) ────────────────────────
  const descLower = (item.description ?? "").toLowerCase();
  const constructionKeywords = ["construction", "civil work", "building", "concrete", "rcc", "steel structure", "immovable"];
  if (constructionKeywords.some((k) => descLower.includes(k))) {
    return blocked(idx, item, totalGST, "Section 17(5)(c)/(d) CGST Act",
      "Construction of immovable property (other than plant & machinery) — ITC blocked");
  }

  // ── RCM — eligible after cash payment ────────────────────────────────────
  if (inv.reverse_charge) {
    return {
      index: idx,
      description: item.description,
      hsn_sac: hsn,
      total_gst: totalGST,
      eligible_itc: totalGST,
      blocked_itc: 0,
      status: "RCM_PENDING",
      reason: "RCM: eligible after payment of tax in cash via GSTR-3B",
    };
  }

  // ── Default: ELIGIBLE ─────────────────────────────────────────────────────
  return {
    index: idx,
    description: item.description,
    hsn_sac: hsn,
    total_gst: totalGST,
    eligible_itc: totalGST,
    blocked_itc: 0,
    status: "ELIGIBLE",
    reason: "No Section 17(5) restriction applicable",
  };
}

function blocked(
  idx: number,
  item: LineItem,
  totalGST: number,
  rule: string,
  reason: string
): LineItemITCDecision {
  return {
    index: idx,
    description: item.description,
    hsn_sac: item.hsn_sac ?? "",
    total_gst: totalGST,
    eligible_itc: 0,
    blocked_itc: totalGST,
    status: "BLOCKED",
    rule,
    reason,
  };
}

// ─── Main entry point ─────────────────────────────────────────────────────────
export function analyzeITC(inv: ExtractedInvoice): {
  itc: ITCDecision;
  flags: ComplianceFlag[];
} {
  const flags: ComplianceFlag[] = [
    ...runSection16Checks(inv),
    ...runCrossChecks(inv),
  ];

  const isTimeBarred = flags.some((f) =>
    f.code === "S16_4_TIME_BARRED" || f.code === "S16_4_DEADLINE_PASSED"
  );
  const hasInvalidGSTIN = flags.some((f) =>
    f.code === "S16_2AA" || f.code === "S16_2AA_MISSING"
  );

  // Evaluate each line item
  const lineDecisions: LineItemITCDecision[] = inv.line_items.map((item, i) => {
    if (isTimeBarred) {
      const gst = item.cgst_amount + item.sgst_amount + item.igst_amount + item.cess_amount;
      return { ...blocked(i, item, gst, "Section 16(4) CGST Act", "Invoice time-barred"), status: "TIME_BARRED" as ITCStatus };
    }
    if (hasInvalidGSTIN) {
      const gst = item.cgst_amount + item.sgst_amount + item.igst_amount + item.cess_amount;
      return { ...blocked(i, item, gst, "Section 16(2)(aa) CGST Act", "Invalid supplier GSTIN"), status: "INVALID_GSTIN" as ITCStatus };
    }
    return evaluateLineItem(item, i, inv);
  });

  // Aggregate
  let eligible = 0, blocked_amt = 0, pending = 0;
  for (const d of lineDecisions) {
    if (d.status === "ELIGIBLE") eligible += d.eligible_itc;
    else if (d.status === "BLOCKED" || d.status === "TIME_BARRED" || d.status === "INVALID_GSTIN") blocked_amt += d.blocked_itc;
    else if (d.status === "RCM_PENDING") pending += d.eligible_itc;
    else if (d.status === "PARTIALLY_ELIGIBLE") {
      eligible += d.eligible_itc;
      blocked_amt += d.blocked_itc;
    }
  }

  // Overall status
  let status: ITCStatus = "ELIGIBLE";
  const notes: string[] = [];

  if (isTimeBarred) {
    status = "TIME_BARRED";
    notes.push("All ITC blocked — invoice is time-barred under Section 16(4)");
  } else if (hasInvalidGSTIN) {
    status = "INVALID_GSTIN";
    notes.push("ITC blocked — supplier GSTIN is invalid under Section 16(2)(aa)");
  } else if (blocked_amt > 0 && eligible === 0 && pending === 0) {
    status = "BLOCKED";
  } else if (blocked_amt > 0 && (eligible > 0 || pending > 0)) {
    status = "PARTIALLY_ELIGIBLE";
    notes.push(`₹${r2(blocked_amt)} blocked under Section 17(5)`);
  } else if (pending > 0 && eligible === 0 && blocked_amt === 0) {
    status = "RCM_PENDING";
  }

  // Standard notes
  notes.push("Verify in GSTR-2B before claiming ITC in GSTR-3B");
  if (inv.reverse_charge) notes.push("Pay RCM tax in GSTR-3B cash ledger first, then claim ITC");

  const ruleMap: Record<ITCStatus, string> = {
    ELIGIBLE: "Section 16 CGST Act — Full ITC eligible",
    BLOCKED: "Section 17(5) CGST Act — Credit blocked",
    PARTIALLY_ELIGIBLE: "Section 16 + 17(5) CGST Act — Partial ITC",
    RCM_PENDING: "Section 9(3)/(4) CGST Act — RCM, ITC after payment",
    TIME_BARRED: "Section 16(4) CGST Act — Time-barred",
    INVALID_GSTIN: "Section 16(2)(aa) CGST Act — Invalid GSTIN",
  };

  return {
    itc: {
      eligible_itc: r2(eligible),
      blocked_itc: r2(blocked_amt),
      pending_itc: r2(pending),
      status,
      rule_applied: ruleMap[status],
      notes,
      line_items: lineDecisions,
    },
    flags,
  };
}

function r2(n: number) {
  return Math.round(n * 100) / 100;
}
