import path from 'node:path';
import {
  STATUS_FLOW,
  type ApplicationStatus,
  type Language,
} from './rtoLogic.ts';
import { isValidIsoDate, sanitizeText } from './security.ts';

export interface PaginationParams {
  page: number;
  pageSize: number;
  offset: number;
}

export interface PaginationMeta {
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

/**
 * Clamps page and pageSize to safe production bounds so large customer tables
 * (1,000+ new applications/day) never trigger unbounded memory responses.
 */
export function normalizePagination(
  rawPage: unknown,
  rawPageSize: unknown,
  defaultPageSize = 50,
  maxPageSize = 100,
): PaginationParams {
  const parsedPage = Math.floor(Number(rawPage));
  const parsedSize = Math.floor(Number(rawPageSize));
  const page = Number.isFinite(parsedPage) && parsedPage >= 1 ? Math.min(parsedPage, 100_000) : 1;
  const pageSize =
    Number.isFinite(parsedSize) && parsedSize >= 1
      ? Math.min(parsedSize, maxPageSize)
      : defaultPageSize;
  return {
    page,
    pageSize,
    offset: (page - 1) * pageSize,
  };
}

export function buildPaginationMeta(
  page: number,
  pageSize: number,
  totalCount: number,
): PaginationMeta {
  const safeTotal = Math.max(0, Math.floor(totalCount));
  const totalPages = Math.max(1, Math.ceil(safeTotal / Math.max(1, pageSize)));
  const clampedPage = Math.min(Math.max(1, page), totalPages);
  return {
    page: clampedPage,
    pageSize,
    totalCount: safeTotal,
    totalPages,
    hasNext: clampedPage < totalPages,
    hasPrev: clampedPage > 1,
  };
}

const ALLOWED_SERVICE_ICONS = new Set([
  'id-card',
  'car',
  'refresh',
  'truck',
  'file-text',
  'indian-rupee',
]);

const ALLOWED_ACCENT_COLORS = new Set(['red', 'yellow', 'blue']);

const ALLOWED_PAYMENT_MODES = new Set(['cash', 'upi', 'card', 'bank']);

export interface SanitizedChecklistItem {
  id: string;
  labelMr: string;
  labelHi: string;
  labelEn: string;
  required: boolean;
}

export interface SanitizedServicePatch {
  nameMr?: string;
  nameHi?: string;
  nameEn?: string;
  descMr?: string;
  descHi?: string;
  descEn?: string;
  icon?: string;
  accentColor?: string;
  estimatedFee?: number;
  documentsChecklist?: SanitizedChecklistItem[];
  vehicleOptions?: string[];
  sortOrder?: number;
  isActive?: boolean;
}

/**
 * Strictly allowlists and validates fields for PATCH /api/admin/services/:id,
 * blocking mass-assignment of protected columns (id, slug, createdAt, etc.).
 */
export function sanitizeServiceUpdatePayload(raw: unknown): SanitizedServicePatch {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {};
  }
  const b = raw as Record<string, unknown>;
  const patch: SanitizedServicePatch = {};

  if (b.nameMr !== undefined) patch.nameMr = sanitizeText(b.nameMr, 140);
  if (b.nameHi !== undefined) patch.nameHi = sanitizeText(b.nameHi, 140);
  if (b.nameEn !== undefined) {
    const cleanEn = sanitizeText(b.nameEn, 140);
    if (cleanEn.length > 0) patch.nameEn = cleanEn;
  }
  if (b.descMr !== undefined) patch.descMr = sanitizeText(b.descMr, 400);
  if (b.descHi !== undefined) patch.descHi = sanitizeText(b.descHi, 400);
  if (b.descEn !== undefined) patch.descEn = sanitizeText(b.descEn, 400);

  if (b.icon !== undefined) {
    const icon = sanitizeText(b.icon, 32);
    if (ALLOWED_SERVICE_ICONS.has(icon)) patch.icon = icon;
  }
  if (b.accentColor !== undefined) {
    const color = sanitizeText(b.accentColor, 20);
    if (ALLOWED_ACCENT_COLORS.has(color)) patch.accentColor = color;
  }
  if (b.estimatedFee !== undefined) {
    const fee = Math.round(Number(b.estimatedFee));
    if (Number.isFinite(fee) && fee >= 0 && fee <= 500_000) {
      patch.estimatedFee = fee;
    }
  }
  if (b.sortOrder !== undefined) {
    const order = Math.round(Number(b.sortOrder));
    if (Number.isFinite(order) && order >= 0 && order <= 1000) {
      patch.sortOrder = order;
    }
  }
  if (b.isActive !== undefined) {
    patch.isActive = Boolean(b.isActive);
  }
  if (Array.isArray(b.vehicleOptions)) {
    patch.vehicleOptions = b.vehicleOptions
      .slice(0, 20)
      .map((item) => sanitizeText(item, 80))
      .filter(Boolean);
  }
  if (Array.isArray(b.documentsChecklist)) {
    patch.documentsChecklist = b.documentsChecklist
      .slice(0, 20)
      .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
      .map((item, idx) => {
        const labelEn = sanitizeText(item.labelEn, 120) || `Document ${idx + 1}`;
        return {
          id: sanitizeText(item.id, 50).replace(/[^a-zA-Z0-9_-]/g, '') || `doc_${idx + 1}`,
          labelMr: sanitizeText(item.labelMr, 120) || labelEn,
          labelHi: sanitizeText(item.labelHi, 120) || labelEn,
          labelEn,
          required: Boolean(item.required),
        };
      });
  }

  return patch;
}

export interface ValidatedPaymentPayload {
  ok: true;
  amount: number;
  mode: string;
  referenceNo: string;
  remarks: string;
}

export interface ValidationFailure {
  ok: false;
  error: string;
}

/**
 * Validates admin fee recording inputs with realistic bounds (1..500,000 INR).
 */
export function validatePaymentPayload(raw: unknown): ValidatedPaymentPayload | ValidationFailure {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, error: 'Invalid payment payload.' };
  }
  const b = raw as Record<string, unknown>;
  const amount = Math.round(Number(b.amount));
  if (!Number.isFinite(amount) || amount <= 0 || amount > 500_000) {
    return { ok: false, error: 'Fee amount must be between ₹1 and ₹5,00,000.' };
  }
  const rawMode = sanitizeText(b.mode || 'cash', 20).toLowerCase();
  const mode = ALLOWED_PAYMENT_MODES.has(rawMode) ? rawMode : 'cash';
  return {
    ok: true,
    amount,
    mode,
    referenceNo: sanitizeText(b.referenceNo, 80),
    remarks: sanitizeText(b.remarks, 300),
  };
}

export interface ValidatedApplicationPatch {
  ok: true;
  patch: Partial<{
    status: ApplicationStatus;
    notes: string;
    language: Language;
    aadhaarLast4: string;
    totalFee: number;
    drivingTestPassed: boolean;
    llIssueDate: string | null;
    drivingTestDate: string | null;
    lmvLicenceDate: string | null;
    licenceExpiryDate: string | null;
    rcExpiryDate: string | null;
    fitnessExpiryDate: string | null;
    insuranceExpiryDate: string | null;
  }>;
}

/**
 * Validates PATCH /api/admin/applications/:id inputs, rejecting malformed status
 * values, out-of-range fees, or invalid calendar dates before hitting PostgreSQL.
 */
export function validateApplicationPatchPayload(
  raw: unknown,
): ValidatedApplicationPatch | ValidationFailure {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, error: 'Invalid update payload.' };
  }
  const b = raw as Record<string, unknown>;
  const patch: ValidatedApplicationPatch['patch'] = {};

  if (b.status !== undefined) {
    if (!STATUS_FLOW.includes(b.status as ApplicationStatus)) {
      return { ok: false, error: 'Invalid status value.' };
    }
    patch.status = b.status as ApplicationStatus;
  }

  if (b.notes !== undefined) {
    patch.notes = sanitizeText(b.notes, 2000);
  }

  if (b.language !== undefined) {
    const lang = String(b.language);
    if (lang !== 'mr' && lang !== 'hi' && lang !== 'en') {
      return { ok: false, error: 'Invalid language code.' };
    }
    patch.language = lang;
  }

  if (b.aadhaarLast4 !== undefined) {
    patch.aadhaarLast4 = sanitizeText(b.aadhaarLast4, 20);
  }

  if (b.totalFee !== undefined) {
    const fee = Math.round(Number(b.totalFee));
    if (!Number.isFinite(fee) || fee < 0 || fee > 500_000) {
      return { ok: false, error: 'Total fee must be between ₹0 and ₹5,00,000.' };
    }
    patch.totalFee = fee;
  }

  if (b.drivingTestPassed !== undefined) {
    patch.drivingTestPassed = Boolean(b.drivingTestPassed);
  }

  const dateFields = [
    'llIssueDate',
    'drivingTestDate',
    'lmvLicenceDate',
    'licenceExpiryDate',
    'rcExpiryDate',
    'fitnessExpiryDate',
    'insuranceExpiryDate',
  ] as const;

  for (const field of dateFields) {
    if (b[field] !== undefined) {
      const val = b[field];
      if (val === null || val === '') {
        patch[field] = null;
      } else {
        const cleanDate = sanitizeText(val, 12);
        if (!isValidIsoDate(cleanDate)) {
          return { ok: false, error: `Invalid date format for ${field}. Expected YYYY-MM-DD.` };
        }
        patch[field] = cleanDate;
      }
    }
  }

  return { ok: true, patch };
}

/**
 * Generates a year/month sharded relative path (e.g. "2026/12/uuid.jpg")
 * so 1,000+ daily customer uploads never degrade flat directory lookups.
 */
export function buildShardedUploadRelativePath(
  uuid: string,
  ext: string,
  now = new Date(),
): string {
  const year = String(now.getUTCFullYear());
  const month = String(now.getUTCMonth() + 1).padStart(2, '0');
  const safeId = uuid.replace(/[^a-zA-Z0-9-]/g, '');
  const safeExt = ['.jpg', '.jpeg', '.png', '.webp', '.pdf'].includes(ext.toLowerCase())
    ? ext.toLowerCase()
    : '.bin';
  return `${year}/${month}/${safeId}${safeExt}`;
}

/**
 * Confines any stored upload relative path strictly inside baseDir, blocking
 * "../" traversal, null bytes, and absolute paths across both flat and YYYY/MM sharded layouts.
 */
export function resolveConfinedUploadPath(baseDir: string, storedFileName: string): string | null {
  if (!storedFileName || storedFileName.includes('\0')) return null;
  const normalizedBase = path.resolve(baseDir);
  const candidate = path.resolve(normalizedBase, storedFileName);
  if (!candidate.startsWith(normalizedBase + path.sep)) {
    return null;
  }
  return candidate;
}

/**
 * Validates optional client-supplied idempotency keys to prevent duplicate
 * submissions when customers on slow 4G double-tap Submit.
 */
export function normalizeIdempotencyKey(raw: unknown): string | null {
  const clean = sanitizeText(raw, 80);
  if (clean.length < 8) return null;
  if (!/^[a-zA-Z0-9_-]{8,80}$/.test(clean)) return null;
  return clean;
}

const TRANSIENT_PG_CODES = new Set([
  '40001', // serialization_failure
  '40P01', // deadlock_detected
  '57P01', // admin_shutdown
  '57P02', // crash_shutdown
  '57P03', // cannot_connect_now
  '08000', // connection_exception
  '08003', // connection_does_not_exist
  '08006', // connection_failure
  '53300', // too_many_connections
]);

/**
 * Detects transient PostgreSQL / network errors safe to retry with backoff.
 */
export function isTransientPgError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { code?: string; cause?: unknown; message?: string };
  if (e.code && TRANSIENT_PG_CODES.has(e.code)) return true;
  if (e.cause && isTransientPgError(e.cause)) return true;
  const msg = String(e.message || '');
  return /ECONNRESET|ETIMEDOUT|EPIPE|Connection terminated unexpectedly/i.test(msg);
}

/**
 * Retries transient database operations with capped exponential backoff + jitter.
 */
export async function runWithRetry<T>(
  operation: () => Promise<T>,
  options: { maxAttempts?: number; baseDelayMs?: number } = {},
): Promise<T> {
  const maxAttempts = Math.max(1, options.maxAttempts ?? 3);
  const baseDelayMs = Math.max(1, options.baseDelayMs ?? 60);
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await operation();
    } catch (err) {
      lastError = err;
      if (attempt >= maxAttempts || !isTransientPgError(err)) {
        throw err;
      }
      const delayMs = baseDelayMs * Math.pow(2, attempt - 1) + Math.floor(Math.random() * 25);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  throw lastError;
}

/**
 * Processes large daily reminder queues (e.g. 1,000+ due messages/day) with
 * bounded concurrency so outbound WhatsApp/SMS API calls complete quickly without
 * exhausting sockets or PostgreSQL pool connections.
 */
export async function processConcurrently<T, R>(
  items: readonly T[],
  concurrency: number,
  worker: (item: T, index: number) => Promise<R>,
): Promise<R[]> {
  if (items.length === 0) return [];
  const limit = Math.max(1, Math.min(Math.floor(concurrency), items.length));
  const results = new Array<R>(items.length);
  let cursor = 0;

  async function runWorker(): Promise<void> {
    while (cursor < items.length) {
      const idx = cursor;
      cursor += 1;
      results[idx] = await worker(items[idx], idx);
    }
  }

  const workers = Array.from({ length: limit }, () => runWorker());
  await Promise.all(workers);
  return results;
}
