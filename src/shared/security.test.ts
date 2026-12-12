import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createSlidingWindowLimiter,
  isValidIsoDate,
  sanitizeText,
  verifyFileMagicBytes,
} from './security.ts';

test('verifyFileMagicBytes accepts genuine JPEG, PNG, WebP, and PDF headers', () => {
  assert.equal(verifyFileMagicBytes(Uint8Array.from([0xff, 0xd8, 0xff, 0xe0]), 'image/jpeg'), true);
  assert.equal(
    verifyFileMagicBytes(
      Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]),
      'image/png',
    ),
    true,
  );
  const webp = new Uint8Array(12);
  webp.set([0x52, 0x49, 0x46, 0x46], 0);
  webp.set([0x57, 0x45, 0x42, 0x50], 8);
  assert.equal(verifyFileMagicBytes(webp, 'image/webp'), true);
  assert.equal(verifyFileMagicBytes(Buffer.from('%PDF-1.7\n'), 'application/pdf'), true);
});

test('verifyFileMagicBytes rejects spoofed HTML/script or mismatched MIME uploads', () => {
  const htmlPayload = Buffer.from('<script>alert(1)</script>');
  assert.equal(verifyFileMagicBytes(htmlPayload, 'image/jpeg'), false);
  assert.equal(verifyFileMagicBytes(htmlPayload, 'application/pdf'), false);
  assert.equal(verifyFileMagicBytes(Buffer.from('%PDF-1.7'), 'image/png'), false);
  assert.equal(verifyFileMagicBytes(Uint8Array.from([0xff, 0xd8, 0xff, 0xe0]), 'text/html'), false);
});

test('createSlidingWindowLimiter enforces window caps and resets after window expiry', () => {
  const limiter = createSlidingWindowLimiter({ windowMs: 10_000, maxRequests: 2 });
  const r1 = limiter.check('1.2.3.4', 1000);
  const r2 = limiter.check('1.2.3.4', 2000);
  const r3 = limiter.check('1.2.3.4', 3000);
  assert.equal(r1.allowed, true);
  assert.equal(r1.remaining, 1);
  assert.equal(r2.allowed, true);
  assert.equal(r2.remaining, 0);
  assert.equal(r3.allowed, false);
  assert.ok(r3.retryAfterSec >= 8);

  // After window slides past 1000 + 10000 = 11000
  const r4 = limiter.check('1.2.3.4', 11_001);
  assert.equal(r4.allowed, true);
});

test('isValidIsoDate and sanitizeText enforce clean input boundaries', () => {
  assert.equal(isValidIsoDate('1996-05-14'), true);
  assert.equal(isValidIsoDate('2026-02-30'), false);
  assert.equal(isValidIsoDate('14-05-1996'), false);
  assert.equal(sanitizeText('  Ganesh\x00Kamble  ', 20), 'GaneshKamble');
  assert.equal(sanitizeText('a'.repeat(50), 10).length, 10);
});
