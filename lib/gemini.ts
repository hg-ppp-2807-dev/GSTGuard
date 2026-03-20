// lib/gemini.ts
// Invoice data extraction via Ollama (local)
// SECURITY: file buffer is passed in-memory to local AI, never written to disk

import { ExtractedInvoice } from "@/types";

const EXTRACTION_PROMPT = `
You are an invoice data extraction engine for Indian GST compliance.
Extract all data from this invoice and return ONLY a valid JSON object.
No markdown, no backticks, no explanations — raw JSON only.

JSON schema:
{
  "supplier_name": "string",
  "supplier_gstin": "string (15-char or empty)",
  "supplier_address": "string",
  "supplier_state_code": "string (2-digit Indian state code)",
  "buyer_name": "string",
  "buyer_gstin": "string (15-char or empty)",
  "buyer_address": "string",
  "buyer_state_code": "string (2-digit)",
  "invoice_number": "string",
  "invoice_date": "string (YYYY-MM-DD)",
  "invoice_type": "B2B|B2C|RCM|IMPORT|CREDIT_NOTE|DEBIT_NOTE",
  "place_of_supply": "string (2-digit state code)",
  "line_items": [
    {
      "description": "string",
      "hsn_sac": "string",
      "quantity": number,
      "unit": "string",
      "unit_price": number,
      "taxable_amount": number,
      "cgst_rate": number, "sgst_rate": number, "igst_rate": number, "cess_rate": number,
      "cgst_amount": number, "sgst_amount": number, "igst_amount": number, "cess_amount": number,
      "total_amount": number
    }
  ],
  "subtotal": number,
  "total_cgst": number,
  "total_sgst": number,
  "total_igst": number,
  "total_cess": number,
  "total_tax": number,
  "grand_total": number,
  "round_off": number,
  "reverse_charge": boolean,
  "e_invoice_irn": "string or null",
  "e_way_bill_number": "string or null",
  "currency": "INR"
}

Rules:
- All amounts in INR as plain numbers (no commas, no ₹)
- Dates in YYYY-MM-DD
- invoice_type = "B2B" if buyer has GSTIN, "B2C" if no buyer GSTIN, "RCM" if reverse_charge=true
- State codes: 29=Karnataka, 27=Maharashtra, 07=Delhi, 33=Tamil Nadu, 24=Gujarat, 36=Telangana, etc.
- Missing values: use "" for strings, 0 for numbers, null for optional strings, false for booleans
- Extract EXACT values — do NOT estimate or compute
`;

export type SupportedMimeType =
  | "image/jpeg"
  | "image/png"
  | "image/webp"
  | "application/pdf";

export interface ExtractionResult {
  invoice: ExtractedInvoice;
  confidence: number;
  rawJson: string;
}

export async function extractInvoice(
  buffer: Buffer,
  mimeType: SupportedMimeType
): Promise<ExtractionResult> {
  const baseUrl = process.env.OLLAMA_BASE_URL || "http://localhost:11434";
  const model = process.env.OLLAMA_MODEL || "llava";

  // Convert to base64 in-memory — buffer NEVER touches disk
  const base64 = buffer.toString("base64");

  const response = await fetch(`${baseUrl}/api/generate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model,
      prompt: EXTRACTION_PROMPT,
      images: [base64],
      stream: false,
      format: "json", // Force JSON output mode if supported by model
      options: {
        temperature: 0, // Deterministic
        top_k: 1,
        top_p: 0.1,
      },
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Ollama API error (${response.status}): ${errText}`);
  }

  const result = await response.json();
  const rawText = result.response;

  // Strip any markdown fences if present
  const clean = rawText
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  let parsed: Partial<ExtractedInvoice>;
  try {
    parsed = JSON.parse(clean);
  } catch {
    throw new Error(`Ollama returned non-JSON response: ${rawText.slice(0, 300)}`);
  }

  const invoice = sanitize(parsed);
  const confidence = scoreConfidence(invoice);

  return { invoice, confidence, rawJson: clean };
}

// ─── Sanitize & coerce extracted fields ──────────────────────────────────────
function sanitize(raw: Partial<ExtractedInvoice>): ExtractedInvoice {
  return {
    supplier_name: str(raw.supplier_name),
    supplier_gstin: str(raw.supplier_gstin).toUpperCase(),
    supplier_address: str(raw.supplier_address),
    supplier_state_code: str(raw.supplier_state_code),
    buyer_name: str(raw.buyer_name),
    buyer_gstin: str(raw.buyer_gstin).toUpperCase(),
    buyer_address: str(raw.buyer_address),
    buyer_state_code: str(raw.buyer_state_code),
    invoice_number: str(raw.invoice_number),
    invoice_date: parseDate(raw.invoice_date),
    invoice_type: (raw.invoice_type as ExtractedInvoice["invoice_type"]) ?? "B2B",
    place_of_supply: str(raw.place_of_supply),
    line_items: (raw.line_items ?? []).map((li) => ({
      description: str(li.description),
      hsn_sac: str(li.hsn_sac),
      quantity: num(li.quantity),
      unit: str(li.unit) || "NOS",
      unit_price: num(li.unit_price),
      taxable_amount: num(li.taxable_amount),
      cgst_rate: num(li.cgst_rate),
      sgst_rate: num(li.sgst_rate),
      igst_rate: num(li.igst_rate),
      cess_rate: num(li.cess_rate),
      cgst_amount: num(li.cgst_amount),
      sgst_amount: num(li.sgst_amount),
      igst_amount: num(li.igst_amount),
      cess_amount: num(li.cess_amount),
      total_amount: num(li.total_amount),
    })),
    subtotal: num(raw.subtotal),
    total_cgst: num(raw.total_cgst),
    total_sgst: num(raw.total_sgst),
    total_igst: num(raw.total_igst),
    total_cess: num(raw.total_cess),
    total_tax: num(raw.total_tax),
    grand_total: num(raw.grand_total),
    round_off: num(raw.round_off),
    reverse_charge: !!raw.reverse_charge,
    e_invoice_irn: raw.e_invoice_irn ?? undefined,
    e_way_bill_number: raw.e_way_bill_number ?? undefined,
    currency: str(raw.currency) || "INR",
  };
}

function str(v: unknown): string {
  return (v != null ? String(v) : "").trim();
}

function num(v: unknown): number {
  const n = parseFloat(String(v ?? 0).replace(/,/g, ""));
  return isNaN(n) ? 0 : Math.round(n * 100) / 100;
}

function parseDate(v: unknown): string {
  const s = str(v);
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;

  // DD/MM/YYYY or DD-MM-YYYY
  const m = s.match(/^(\d{2})[\/\-](\d{2})[\/\-](\d{4})$/);
  if (m) return `${m[3]}-${m[2]}-${m[1]}`;

  const d = new Date(s);
  if (!isNaN(d.getTime())) return d.toISOString().slice(0, 10);

  return new Date().toISOString().slice(0, 10);
}

function scoreConfidence(inv: ExtractedInvoice): number {
  const checks: [boolean, number][] = [
    [!!inv.supplier_name, 10],
    [inv.supplier_gstin.length === 15, 15],
    [!!inv.invoice_number, 10],
    [!!inv.invoice_date, 8],
    [inv.line_items.length > 0, 20],
    [inv.grand_total > 0, 15],
    [inv.total_cgst > 0 || inv.total_igst > 0, 10],
    [!!inv.buyer_gstin, 7],
    [!!inv.place_of_supply, 5],
  ];

  let score = 0, max = 0;
  for (const [cond, weight] of checks) {
    max += weight;
    if (cond) score += weight;
  }
  return Math.round((score / max) * 100);
}
