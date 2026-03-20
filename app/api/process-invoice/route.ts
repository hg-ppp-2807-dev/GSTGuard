import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { dbConnect } from "@/lib/mongodb";
import User from "@/lib/models/User";
import AnalysisRecord from "@/lib/models/AnalysisRecord";
import { extractInvoice }      from "@/lib/gemini"; // Now uses Ollama under the hood
import { analyzeITC }          from "@/lib/gst-rules";
import { invoiceUploadLimit }  from "@/lib/rate-limit";
import { ProcessInvoiceResult, ApiResponse } from "@/types";
import { ALLOWED_MIME_TYPES, MAX_FILE_BYTES, type AllowedMimeType } from "@/lib/validations";

// ── Magic-byte MIME detection ─────────────────────────────────────────────────
function detectMime(buf: Buffer): AllowedMimeType | null {
  const h = buf.slice(0, 12);
  if (h[0] === 0xff && h[1] === 0xd8 && h[2] === 0xff)              return "image/jpeg";
  if (h[0] === 0x89 && h[1] === 0x50 && h[2] === 0x4e && h[3] === 0x47) return "image/png";
  if (h[0] === 0x25 && h[1] === 0x50 && h[2] === 0x44 && h[3] === 0x46) return "application/pdf";
  if (
    h[0] === 0x52 && h[1] === 0x49 && h[2] === 0x46 && h[3] === 0x46 &&
    h[8] === 0x57 && h[9] === 0x45 && h[10] === 0x42 && h[11] === 0x50
  ) return "image/webp";
  return null;
}

function addSecurityHeaders(res: NextResponse): NextResponse {
  res.headers.set("X-Content-Type-Options", "nosniff");
  res.headers.set("Cache-Control",           "no-store");
  res.headers.set("X-Frame-Options",         "DENY");
  return res;
}

function fail(body: object, status: number) {
  return addSecurityHeaders(NextResponse.json(body, { status }));
}

// ── Route handler ─────────────────────────────────────────────────────────────
export async function POST(req: NextRequest): Promise<NextResponse> {

  // ── 1. Authenticate ────────────────────────────────────────────────────────
  const sessionUser = await getSessionUser();
  if (!sessionUser) {
    return fail({ success: false, error: "Unauthorized", code: "UNAUTHORIZED" }, 401);
  }

  // ── 2. Rate limit — 20 uploads / user / hour ───────────────────────────────
  const rl = invoiceUploadLimit(sessionUser.id);
  if (!rl.allowed) {
    const res = fail(
      { success: false, error: "Rate limit exceeded. Max 20 uploads/hour.", code: "RATE_LIMITED" },
      429
    );
    res.headers.set("Retry-After",           String(Math.ceil((rl.resetAt - Date.now()) / 1000)));
    res.headers.set("X-RateLimit-Limit",     String(rl.limit));
    res.headers.set("X-RateLimit-Remaining", "0");
    return res;
  }

  // ── 3. Check credits from MongoDB ──────────────────────────────────────────
  await dbConnect();
  const user = await User.findById(sessionUser.id);
  
  if (!user) {
    return fail({ success: false, error: "Profile not found", code: "NO_PROFILE" }, 404);
  }

  if (user.creditsUsed >= user.creditsLimit) {
    return fail(
      {
        success: false,
        error: `Monthly limit reached (${user.creditsUsed}/${user.creditsLimit}). Upgrade to Pro.`,
        code: "NO_CREDITS",
      },
      402
    );
  }

  // ── 4. Read file into memory ───────────────────────────────────────────────
  let fileBuffer!: Buffer;
  let resolvedMime!: AllowedMimeType;

  try {
    const formData = await req.formData();
    const file = formData.get("invoice") as File | null;

    if (!file)          return fail({ success: false, error: "No file uploaded",       code: "NO_FILE"       }, 400);
    if (file.size === 0) return fail({ success: false, error: "Uploaded file is empty", code: "EMPTY_FILE"    }, 400);
    if (file.size > MAX_FILE_BYTES)
      return fail({ success: false, error: "File exceeds 5 MB limit", code: "FILE_TOO_LARGE" }, 413);

    // ✅ Entire file lives in this Buffer — never touches disk
    fileBuffer = Buffer.from(await file.arrayBuffer());

    // Validate by magic bytes — protects against Content-Type spoofing
    const detected = detectMime(fileBuffer);
    if (!detected) {
      fileBuffer.fill(0);
      return fail(
        { success: false, error: "Unsupported file type. Use JPEG, PNG, WebP or PDF.", code: "BAD_MIME" },
        415
      );
    }
    resolvedMime = detected;
  } catch {
    return fail({ success: false, error: "Failed to read upload", code: "READ_ERROR" }, 400);
  }

  // ── 5. AI extraction (Ollama local) ────────────────────────────────────────
  let extractionResult;
  try {
    extractionResult = await extractInvoice(fileBuffer, resolvedMime);
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Extraction failed";
    return fail({ success: false, error: `AI extraction failed: ${msg}`, code: "EXTRACTION_ERROR" }, 422);
  } finally {
    // ✅ Zero the buffer immediately
    if (fileBuffer) fileBuffer.fill(0);
  }

  const { invoice, confidence } = extractionResult;

  // ── 6. Deterministic ITC rule engine ──────────────────────────────────────
  const { itc, flags } = analyzeITC(invoice);

  // ── 7. Atomic credit deduction in MongoDB ────────────────────────────────
  const updatedUser = await User.findByIdAndUpdate(
    sessionUser.id,
    { $inc: { creditsUsed: 1 } },
    { new: true }
  );

  if (!updatedUser) {
    return fail({ success: false, error: "Credit deduction failed. Please retry.", code: "CREDIT_ERROR" }, 500);
  }

  // ── 8. Persist metadata ONLY (zero invoice content stored) ────────────────
  const processedAt = new Date();

  const analysisRecord = await AnalysisRecord.create({
    userId:         user._id,
    invoice_number: invoice.invoice_number,
    supplier_name:  invoice.supplier_name,
    supplier_gstin: invoice.supplier_gstin,
    invoice_date:   invoice.invoice_date,
    invoice_type:   invoice.invoice_type,
    grand_total:    invoice.grand_total,
    total_gst:      invoice.total_cgst + invoice.total_sgst + invoice.total_igst + invoice.total_cess,
    eligible_itc:   itc.eligible_itc,
    blocked_itc:    itc.blocked_itc,
    pending_itc:    itc.pending_itc,
    itc_status:     itc.status,
    flag_errors:    flags.filter((f) => f.severity === "ERROR").length,
    flag_warnings:  flags.filter((f) => f.severity === "WARNING").length,
    reverse_charge: invoice.reverse_charge,
    processed_at:   processedAt,
  });

  // ── 9. Return full result ──────────────────────────────────────────────────
  const result: ProcessInvoiceResult = {
    analysis_id:           analysisRecord._id.toString(),
    processed_at:          processedAt.toISOString(),
    extraction_confidence: confidence,
    invoice,
    itc,
    flags,
  };

  return addSecurityHeaders(
    NextResponse.json<ApiResponse<ProcessInvoiceResult>>(
      { success: true, data: result },
      { status: 200 }
    )
  );
}
