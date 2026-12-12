import assert from 'node:assert/strict';
import path from 'node:path';
import test from 'node:test';
import {
  buildPaginationMeta,
  buildShardedUploadRelativePath,
  isTransientPgError,
  normalizeIdempotencyKey,
  normalizePagination,
  processConcurrently,
  resolveConfinedUploadPath,
  runWithRetry,
  sanitizeServiceUpdatePayload,
  validateApplicationPatchPayload,
  validatePaymentPayload,
} from './scaleGuard.ts';

test('normalizePagination and buildPaginationMeta enforce safe bounds for 1,000+/day workloads', () => {
  const defaults = normalizePagination(undefined, undefined);
  assert.deepEqual(defaults, { page: 1, pageSize: 50, offset: 0 });

  const clamped = normalizePagination(-5, 9999);
  assert.deepEqual(clamped, { page: 1, pageSize: 100, offset: 0 });

  const page3 = normalizePagination('3', '50');
  assert.deepEqual(page3, { page: 3, pageSize: 50, offset: 100 });

  const meta = buildPaginationMeta(3, 50, 1250);
  assert.deepEqual(meta, {
    page: 3,
    pageSize: 50,
    totalCount: 1250,
    totalPages: 25,
    hasNext: true,
    hasPrev: true,
  });
});

test('sanitizeServiceUpdatePayload blocks mass-assignment and strips invalid icons/colors', () => {
  const result = sanitizeServiceUpdatePayload({
    id: 999,
    slug: 'hacked-slug',
    createdAt: '2020-01-01',
    nameEn: 'Heavy Vehicle Licence',
    estimatedFee: 2500,
    icon: 'truck',
    accentColor: 'purple',
    sortOrder: 4,
    isActive: true,
  }) as Record<string, unknown>;

  assert.equal(result['id'], undefined);
  assert.equal(result['slug'], undefined);
  assert.equal(result['createdAt'], undefined);
  assert.equal(result['accentColor'], undefined);
  assert.equal(result['icon'], 'truck');
  assert.equal(result['estimatedFee'], 2500);
  assert.equal(result['nameEn'], 'Heavy Vehicle Licence');
});

test('validatePaymentPayload enforces strict amount limits and payment mode allowlist', () => {
  const invalidNeg = validatePaymentPayload({ amount: -100, mode: 'cash' });
  assert.equal(invalidNeg.ok, false);

  const invalidHuge = validatePaymentPayload({ amount: 9_000_000, mode: 'cash' });
  assert.equal(invalidHuge.ok, false);

  const valid = validatePaymentPayload({ amount: 1500.4, mode: 'UPI', referenceNo: 'UTR12345' });
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.amount, 1500);
    assert.equal(valid.mode, 'upi');
    assert.equal(valid.referenceNo, 'UTR12345');
  }
});

test('validateApplicationPatchPayload rejects invalid status and malformed dates', () => {
  const badStatus = validateApplicationPatchPayload({ status: 'hacked_status' });
  assert.equal(badStatus.ok, false);

  const badDate = validateApplicationPatchPayload({ llIssueDate: '2026-02-31' });
  assert.equal(badDate.ok, false);

  const good = validateApplicationPatchPayload({
    status: 'applied',
    llIssueDate: '2026-12-01',
    drivingTestDate: '',
    totalFee: 1800,
  });
  assert.equal(good.ok, true);
  if (good.ok) {
    assert.equal(good.patch.status, 'applied');
    assert.equal(good.patch.llIssueDate, '2026-12-01');
    assert.equal(good.patch.drivingTestDate, null);
    assert.equal(good.patch.totalFee, 1800);
  }
});

test('sharded upload path builder and path-traversal confinement protect private documents', () => {
  const baseDir = path.resolve('/tmp/viraj_private_uploads');
  const sharded = buildShardedUploadRelativePath(
    '550e8400-e29b-41d4-a716-446655440000',
    '.jpg',
    new Date('2026-12-12T00:00:00Z'),
  );
  assert.equal(sharded, '2026/12/550e8400-e29b-41d4-a716-446655440000.jpg');

  const safeResolved = resolveConfinedUploadPath(baseDir, sharded);
  assert.ok(safeResolved && safeResolved.startsWith(baseDir + path.sep));

  assert.equal(resolveConfinedUploadPath(baseDir, '../../etc/passwd'), null);
  assert.equal(resolveConfinedUploadPath(baseDir, '/etc/passwd'), null);
  assert.equal(resolveConfinedUploadPath(baseDir, '2026/12/file.jpg\0.png'), null);
});

test('normalizeIdempotencyKey accepts clean UUID tokens and rejects unsafe strings', () => {
  assert.equal(normalizeIdempotencyKey('550e8400-e29b-41d4-a716-446655440000'), '550e8400-e29b-41d4-a716-446655440000');
  assert.equal(normalizeIdempotencyKey('short'), null);
  assert.equal(normalizeIdempotencyKey('bad key with spaces!'), null);
});

test('runWithRetry recovers from transient PostgreSQL errors and fails fast on non-transient errors', async () => {
  assert.equal(isTransientPgError({ code: '40001' }), true);
  assert.equal(isTransientPgError({ code: '23505' }), false);

  let attempts = 0;
  const value = await runWithRetry(
    async () => {
      attempts += 1;
      if (attempts < 3) {
        const err = new Error('deadlock') as Error & { code?: string };
        err.code = '40P01';
        throw err;
      }
      return 'recovered';
    },
    { maxAttempts: 3, baseDelayMs: 5 },
  );
  assert.equal(value, 'recovered');
  assert.equal(attempts, 3);
});

test('processConcurrently handles 1,000 items with strict bounded concurrency', async () => {
  const items = Array.from({ length: 1000 }, (_, i) => i + 1);
  let active = 0;
  let peakConcurrency = 0;

  const outputs = await processConcurrently(items, 8, async (item) => {
    active += 1;
    if (active > peakConcurrency) peakConcurrency = active;
    await Promise.resolve();
    active -= 1;
    return item * 2;
  });

  assert.equal(outputs.length, 1000);
  assert.equal(outputs[0], 2);
  assert.equal(outputs[999], 2000);
  assert.ok(peakConcurrency <= 8, `Expected concurrency <= 8, got ${peakConcurrency}`);
});
