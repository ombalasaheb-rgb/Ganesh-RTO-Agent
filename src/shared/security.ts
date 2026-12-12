/**
 * Security utilities for upload signature verification, sliding-window rate limiting,
 * and strict input sanitization.
 */

export const ALLOWED_UPLOAD_MIMES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
]);

/**
 * Verifies the actual magic bytes of an uploaded file buffer against its declared MIME type.
 * Prevents extension/Content-Type spoofing (e.g. HTML/script uploaded as .jpg).
 */
export function verifyFileMagicBytes(buf: Uint8Array, declaredMime: string): boolean {
  if (!buf || buf.length < 4 || !ALLOWED_UPLOAD_MIMES.has(declaredMime)) {
    return false;
  }

  switch (declaredMime) {
    case 'image/jpeg':
      // JPEG starts with FF D8 FF
      return buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;

    case 'image/png':
      // PNG starts with 89 50 4E 47 0D 0A 1A 0A
      return (
        buf.length >= 8 &&
        buf[0] === 0x89 &&
        buf[1] === 0x50 &&
        buf[2] === 0x4e &&
        buf[3] === 0x47 &&
        buf[4] === 0x0d &&
        buf[5] === 0x0a &&
        buf[6] === 0x1a &&
        buf[7] === 0x0a
      );

    case 'image/webp':
      // WebP starts with "RIFF" (0..3) and "WEBP" (8..11)
      return (
        buf.length >= 12 &&
        buf[0] === 0x52 &&
        buf[1] === 0x49 &&
        buf[2] === 0x46 &&
        buf[3] === 0x46 &&
        buf[8] === 0x57 &&
        buf[9] === 0x45 &&
        buf[10] === 0x42 &&
        buf[11] === 0x50
      );

    case 'application/pdf':
      // PDF starts with "%PDF-"
      return (
        buf.length >= 5 &&
        buf[0] === 0x25 &&
        buf[1] === 0x50 &&
        buf[2] === 0x44 &&
        buf[3] === 0x46 &&
        buf[4] === 0x2d
      );

    default:
      return false;
  }
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSec: number;
}

export interface SlidingWindowLimiter {
  check(key: string, nowMs?: number): RateLimitResult;
}

/**
 * Bounded-memory sliding-window rate limiter for API protection.
 */
export function createSlidingWindowLimiter(options: {
  windowMs: number;
  maxRequests: number;
  maxTrackedKeys?: number;
}): SlidingWindowLimiter {
  const { windowMs, maxRequests, maxTrackedKeys = 5000 } = options;
  const buckets = new Map<string, number[]>();

  return {
    check(key: string, nowMs = Date.now()): RateLimitResult {
      const cutoff = nowMs - windowMs;
      const existing = buckets.get(key) || [];
      const recent = existing.filter((ts) => ts > cutoff);

      if (recent.length >= maxRequests) {
        const oldestInWindow = recent[0] ?? nowMs;
        const retryAfterSec = Math.max(1, Math.ceil((oldestInWindow + windowMs - nowMs) / 1000));
        buckets.set(key, recent);
        return { allowed: false, remaining: 0, retryAfterSec };
      }

      recent.push(nowMs);
      buckets.set(key, recent);

      // Evict stale keys periodically to prevent unbounded memory growth
      if (buckets.size > maxTrackedKeys) {
        for (const [k, timestamps] of buckets.entries()) {
          if (timestamps.length === 0 || timestamps[timestamps.length - 1] <= cutoff) {
            buckets.delete(k);
          }
          if (buckets.size <= maxTrackedKeys * 0.8) break;
        }
      }

      return {
        allowed: true,
        remaining: Math.max(0, maxRequests - recent.length),
        retryAfterSec: 0,
      };
    },
  };
}

/**
 * Strips null bytes and non-printable control characters (keeping newlines/tabs for addresses/notes)
 * and trims to maxLen.
 */
export function sanitizeText(value: unknown, maxLen: number): string {
  const raw = String(value ?? '');
  // eslint-disable-next-line no-control-regex
  return raw.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '').trim().slice(0, maxLen);
}

/**
 * Validates strict YYYY-MM-DD calendar date strings (e.g. DOB, expiry dates).
 */
export function isValidIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  if (y < 1900 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}
