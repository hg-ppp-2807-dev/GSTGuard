// lib/rate-limit.ts
// Lightweight in-memory sliding-window rate limiter.
// For production with multiple instances, swap Map for Upstash Redis.

interface Window {
  count: number;
  resetAt: number;
}

const store = new Map<string, Window>();

// Clean up expired entries every 5 minutes to prevent memory leak
setInterval(() => {
  const now = Date.now();
  for (const [key, win] of Array.from(store.entries())) {
    if (win.resetAt < now) store.delete(key);
  }
}, 5 * 60 * 1000);

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number;    // Unix ms
  limit: number;
}

/**
 * Check and record a rate-limit hit for `key`.
 *
 * @param key      Unique identifier — e.g. `userId` or `ip:route`
 * @param limit    Max requests allowed per window
 * @param windowMs Window duration in milliseconds
 */
export function rateLimit(
  key: string,
  limit: number,
  windowMs: number
): RateLimitResult {
  const now = Date.now();
  let win = store.get(key);

  if (!win || win.resetAt < now) {
    win = { count: 0, resetAt: now + windowMs };
    store.set(key, win);
  }

  win.count++;
  const remaining = Math.max(limit - win.count, 0);
  const allowed   = win.count <= limit;

  return { allowed, remaining, resetAt: win.resetAt, limit };
}

// ── Preset limiters ──────────────────────────────────────────────────────────

/** 20 invoice uploads per user per hour */
export function invoiceUploadLimit(userId: string) {
  return rateLimit(`upload:${userId}`, 20, 60 * 60 * 1000);
}

/** 5 checkout/portal clicks per user per 10 minutes */
export function checkoutLimit(userId: string) {
  return rateLimit(`checkout:${userId}`, 5, 10 * 60 * 1000);
}

/** 10 login attempts per IP per 15 minutes (enforced in middleware if needed) */
export function loginLimit(ip: string) {
  return rateLimit(`login:${ip}`, 10, 15 * 60 * 1000);
}
