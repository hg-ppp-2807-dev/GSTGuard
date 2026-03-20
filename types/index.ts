// types/index.ts

// ─── GST / ITC ─────────────────────────────────────────────────────────────

export type ITCStatus =
  | "ELIGIBLE"
  | "BLOCKED"
  | "PARTIALLY_ELIGIBLE"
  | "RCM_PENDING"
  | "TIME_BARRED"
  | "INVALID_GSTIN";

export type InvoiceType = "B2B" | "B2C" | "RCM" | "IMPORT" | "CREDIT_NOTE" | "DEBIT_NOTE";

export type FlagSeverity = "ERROR" | "WARNING" | "INFO";

export interface LineItem {
  description: string;
  hsn_sac: string;
  quantity: number;
  unit: string;
  unit_price: number;
  taxable_amount: number;
  cgst_rate: number;
  sgst_rate: number;
  igst_rate: number;
  cess_rate: number;
  cgst_amount: number;
  sgst_amount: number;
  igst_amount: number;
  cess_amount: number;
  total_amount: number;
}

export interface LineItemITCDecision {
  index: number;
  description: string;
  hsn_sac: string;
  total_gst: number;
  eligible_itc: number;
  blocked_itc: number;
  status: ITCStatus;
  rule?: string;
  reason: string;
}

export interface ComplianceFlag {
  severity: FlagSeverity;
  code: string;
  message: string;
  field?: string;
}

export interface ExtractedInvoice {
  // Supplier
  supplier_name: string;
  supplier_gstin: string;
  supplier_address: string;
  supplier_state_code: string;
  // Buyer
  buyer_name: string;
  buyer_gstin: string;
  buyer_address: string;
  buyer_state_code: string;
  // Invoice meta
  invoice_number: string;
  invoice_date: string; // YYYY-MM-DD
  invoice_type: InvoiceType;
  place_of_supply: string;
  // Financials
  line_items: LineItem[];
  subtotal: number;
  total_cgst: number;
  total_sgst: number;
  total_igst: number;
  total_cess: number;
  total_tax: number;
  grand_total: number;
  round_off: number;
  // Flags
  reverse_charge: boolean;
  e_invoice_irn?: string;
  e_way_bill_number?: string;
  currency: string;
}

export interface ITCDecision {
  eligible_itc: number;
  blocked_itc: number;
  pending_itc: number;
  status: ITCStatus;
  rule_applied: string;
  notes: string[];
  line_items: LineItemITCDecision[];
}

export interface ProcessInvoiceResult {
  analysis_id: string;
  processed_at: string;
  extraction_confidence: number;
  invoice: ExtractedInvoice;
  itc: ITCDecision;
  flags: ComplianceFlag[];
}

// ─── API Responses ──────────────────────────────────────────────────────────

export type ApiSuccess<T> = { success: true; data: T };
export type ApiError = { success: false; error: string; code?: string };
export type ApiResponse<T> = ApiSuccess<T> | ApiError;

// ─── Auth ───────────────────────────────────────────────────────────────────

export interface UserProfile {
  id: string;
  email: string;
  full_name: string | null;
  gstin: string | null;
  business_name: string | null;
  credits_used: number;
  credits_limit: number;
  plan: "FREE" | "PRO";
  created_at: string;
}

// ─── DB ─────────────────────────────────────────────────────────────────────

export interface AnalysisRecord {
  id: string;
  user_id: string;
  invoice_number: string;
  supplier_name: string;
  supplier_gstin: string;
  invoice_date: string;
  invoice_type: InvoiceType;
  grand_total: number;
  total_gst: number;
  eligible_itc: number;
  blocked_itc: number;
  pending_itc: number;
  itc_status: ITCStatus;
  flag_errors: number;
  flag_warnings: number;
  reverse_charge: boolean;
  processed_at: string;
}
