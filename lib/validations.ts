// lib/validations.ts
// Zod schemas for server-side input validation

import { z } from "zod";

// ── File upload ───────────────────────────────────────────────────────────────
export const ALLOWED_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
] as const;

export type AllowedMimeType = (typeof ALLOWED_MIME_TYPES)[number];

export const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

// ── Checkout request body ─────────────────────────────────────────────────────
export const CheckoutBodySchema = z.object({
  planId: z.enum(["PRO"]),
});

export type CheckoutBody = z.infer<typeof CheckoutBodySchema>;

// ── Profile update ────────────────────────────────────────────────────────────
export const ProfileUpdateSchema = z.object({
  full_name:     z.string().min(1).max(100).optional(),
  business_name: z.string().max(200).optional(),
  gstin: z
    .string()
    .length(15)
    .regex(/^[0-3][0-9][A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/, "Invalid GSTIN format")
    .optional()
    .or(z.literal("")),
});

export type ProfileUpdate = z.infer<typeof ProfileUpdateSchema>;

// ── Helpers ───────────────────────────────────────────────────────────────────

/** Returns an RFC-7807-style error body */
export function validationError(message: string, code = "VALIDATION_ERROR") {
  return { success: false as const, error: message, code };
}
