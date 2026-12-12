import { and, asc, desc, eq, gte, ilike, inArray, isNotNull, ne, or, sql, type SQL } from 'drizzle-orm';
import { db, pool } from './index.ts';
import {
  appSettings,
  applications,
  auditLogs,
  documents,
  payments,
  reminderLogs,
  services,
  type ChecklistItem,
} from './schema.ts';
import { INITIAL_SERVICES, buildSampleApplications } from './seedData.ts';
import {
  DEFAULT_SHOP_CONFIG,
  STATUS_FLOW,
  computeDueReminders,
  extractAadhaarLast4,
  generateReceiptNo,
  generateTrackingId,
  getTodayIstIso,
  normalizeMobile,
  type ApplicationStatus,
  type AutomationRulesConfig,
  type Language,
  type ReminderRuleType,
} from '../shared/rtoLogic.ts';
import {
  buildPaginationMeta,
  normalizePagination,
  runWithRetry,
  type PaginationMeta,
} from '../shared/scaleGuard.ts';

let seedPromise: Promise<void> | null = null;

// Short-lived in-memory caches for read-heavy public catalog & settings (invalidated on admin write)
const CACHE_TTL_MS = 30_000;
let servicesCache: { expiresAt: number; data: (typeof services.$inferSelect)[] } | null = null;
let configCache: { expiresAt: number; data: AutomationRulesConfig } | null = null;

export function invalidateCatalogCaches(): void {
  servicesCache = null;
  configCache = null;
}

// Stable PostgreSQL advisory lock keys for collision-free ID generation & cron serialization
const LOCK_TRACKING_ID = 8104101;
const LOCK_RECEIPT_NO = 8104102;
const LOCK_DAILY_REMINDERS = 8104109;

/**
 * Lazily seeds services, default automation settings, and sample applications on first request.
 * Never called at module load / server startup (lazy connection policy).
 */
export async function ensureSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = (async () => {
      const existingSettings = await db
        .select()
        .from(appSettings)
        .where(eq(appSettings.key, 'automation_rules'));

      if (existingSettings.length === 0) {
        await db
          .insert(appSettings)
          .values({
            key: 'automation_rules',
            llWaitingDays: DEFAULT_SHOP_CONFIG.llWaitingDays,
            heavyVehicleYears: DEFAULT_SHOP_CONFIG.heavyVehicleYears,
            renewalReminderDays: DEFAULT_SHOP_CONFIG.renewalReminderDays,
            drivingTestReminderDays: DEFAULT_SHOP_CONFIG.drivingTestReminderDays,
            cronHourIst: DEFAULT_SHOP_CONFIG.cronHourIst,
            shopName: DEFAULT_SHOP_CONFIG.shopName,
            agentName: DEFAULT_SHOP_CONFIG.agentName,
            phonePrimary: DEFAULT_SHOP_CONFIG.phonePrimary,
            phoneSecondary: DEFAULT_SHOP_CONFIG.phoneSecondary,
            shopAddress: DEFAULT_SHOP_CONFIG.shopAddress,
            websiteUrl: process.env['APP_URL'] || DEFAULT_SHOP_CONFIG.websiteUrl,
          })
          .onConflictDoNothing();
      }

      const existingServices = await db.select().from(services);
      if (existingServices.length === 0) {
        for (const svc of INITIAL_SERVICES) {
          await db
            .insert(services)
            .values({
              slug: svc.slug,
              nameMr: svc.nameMr,
              nameHi: svc.nameHi,
              nameEn: svc.nameEn,
              descMr: svc.descMr,
              descHi: svc.descHi,
              descEn: svc.descEn,
              icon: svc.icon,
              accentColor: svc.accentColor,
              estimatedFee: svc.estimatedFee,
              documentsChecklist: svc.documentsChecklist,
              vehicleOptions: svc.vehicleOptions,
              sortOrder: svc.sortOrder,
              isActive: true,
            })
            .onConflictDoNothing();
        }
      }

      const existingApps = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(applications);
      if ((existingApps[0]?.count ?? 0) === 0) {
        const allServices = await db.select().from(services);
        const bySlug = new Map(allServices.map((s) => [s.slug, s.id]));
        if (bySlug.size >= INITIAL_SERVICES.length) {
          const samples = buildSampleApplications(bySlug);
          for (const sample of samples) {
            const [inserted] = await db
              .insert(applications)
              .values(sample)
              .onConflictDoNothing()
              .returning();
            if (inserted && inserted.paidAmount > 0) {
              const receiptNo = generateReceiptNo(2026, inserted.id);
              await db
                .insert(payments)
                .values({
                  receiptNo,
                  applicationId: inserted.id,
                  amount: inserted.paidAmount,
                  mode: inserted.source === 'walkin' ? 'cash' : 'upi',
                  referenceNo: inserted.source === 'walkin' ? 'COUNTER' : `UPI-${inserted.id}842`,
                  remarks: 'Initial fee payment',
                  receivedBy: 'Ganesh Kamble',
                })
                .onConflictDoNothing();
            }
          }
        }
      }
    })().catch((err) => {
      seedPromise = null;
      throw err;
    });
  }
  return seedPromise;
}

export async function getAutomationConfig(): Promise<AutomationRulesConfig> {
  if (configCache && configCache.expiresAt > Date.now()) {
    return configCache.data;
  }
  try {
    await ensureSeeded();
    const rows = await runWithRetry(() =>
      db.select().from(appSettings).where(eq(appSettings.key, 'automation_rules')),
    );
    const row = rows[0];
    const resolved: AutomationRulesConfig = !row
      ? DEFAULT_SHOP_CONFIG
      : {
          llWaitingDays: row.llWaitingDays,
          heavyVehicleYears: row.heavyVehicleYears,
          renewalReminderDays: row.renewalReminderDays,
          drivingTestReminderDays: row.drivingTestReminderDays,
          cronHourIst: row.cronHourIst,
          shopName: row.shopName,
          agentName: row.agentName,
          phonePrimary: row.phonePrimary,
          phoneSecondary: row.phoneSecondary,
          shopAddress: row.shopAddress,
          websiteUrl: row.websiteUrl || process.env['APP_URL'] || DEFAULT_SHOP_CONFIG.websiteUrl,
        };
    configCache = { data: resolved, expiresAt: Date.now() + CACHE_TTL_MS };
    return resolved;
  } catch (error) {
    console.error('Failed to load automation settings:', error);
    throw new Error('Could not load settings. Please try again.', { cause: error });
  }
}

export async function updateAutomationConfig(patch: Partial<AutomationRulesConfig>) {
  try {
    await ensureSeeded();
    const [updated] = await runWithRetry(() =>
      db
        .update(appSettings)
        .set({
          ...(patch.llWaitingDays !== undefined ? { llWaitingDays: patch.llWaitingDays } : {}),
          ...(patch.heavyVehicleYears !== undefined
            ? { heavyVehicleYears: patch.heavyVehicleYears }
            : {}),
          ...(patch.renewalReminderDays !== undefined
            ? { renewalReminderDays: patch.renewalReminderDays }
            : {}),
          ...(patch.drivingTestReminderDays !== undefined
            ? { drivingTestReminderDays: patch.drivingTestReminderDays }
            : {}),
          ...(patch.cronHourIst !== undefined ? { cronHourIst: patch.cronHourIst } : {}),
          ...(patch.shopName !== undefined ? { shopName: patch.shopName } : {}),
          ...(patch.agentName !== undefined ? { agentName: patch.agentName } : {}),
          ...(patch.phonePrimary !== undefined ? { phonePrimary: patch.phonePrimary } : {}),
          ...(patch.phoneSecondary !== undefined ? { phoneSecondary: patch.phoneSecondary } : {}),
          ...(patch.shopAddress !== undefined ? { shopAddress: patch.shopAddress } : {}),
          ...(patch.websiteUrl !== undefined ? { websiteUrl: patch.websiteUrl } : {}),
          updatedAt: new Date(),
        })
        .where(eq(appSettings.key, 'automation_rules'))
        .returning(),
    );
    invalidateCatalogCaches();
    return updated;
  } catch (error) {
    console.error('Failed to update settings:', error);
    throw new Error('Could not save settings. Please try again.', { cause: error });
  }
}

export async function listServices(includeInactive = false) {
  if (!includeInactive && servicesCache && servicesCache.expiresAt > Date.now()) {
    return servicesCache.data;
  }
  try {
    await ensureSeeded();
    if (includeInactive) {
      return await runWithRetry(() =>
        db.select().from(services).orderBy(asc(services.sortOrder), asc(services.id)),
      );
    }
    const rows = await runWithRetry(() =>
      db
        .select()
        .from(services)
        .where(eq(services.isActive, true))
        .orderBy(asc(services.sortOrder), asc(services.id)),
    );
    servicesCache = { data: rows, expiresAt: Date.now() + CACHE_TTL_MS };
    return rows;
  } catch (error) {
    console.error('Failed to list services:', error);
    throw new Error('Could not load RTO services.', { cause: error });
  }
}

export async function createService(input: {
  slug: string;
  nameMr: string;
  nameHi: string;
  nameEn: string;
  descMr: string;
  descHi: string;
  descEn: string;
  icon: string;
  accentColor: string;
  estimatedFee: number;
  documentsChecklist: ChecklistItem[];
  vehicleOptions: string[];
  sortOrder?: number;
}) {
  try {
    await ensureSeeded();
    const [created] = await runWithRetry(() =>
      db
        .insert(services)
        .values({
          slug: input.slug,
          nameMr: input.nameMr,
          nameHi: input.nameHi,
          nameEn: input.nameEn,
          descMr: input.descMr,
          descHi: input.descHi,
          descEn: input.descEn,
          icon: input.icon || 'file-text',
          accentColor: input.accentColor || 'blue',
          estimatedFee: input.estimatedFee || 0,
          documentsChecklist: input.documentsChecklist,
          vehicleOptions: input.vehicleOptions,
          sortOrder: input.sortOrder ?? 10,
          isActive: true,
        })
        .returning(),
    );
    invalidateCatalogCaches();
    return created;
  } catch (error) {
    console.error('Failed to create service:', error);
    throw new Error('Could not create service. Check if the slug is unique.', { cause: error });
  }
}

export async function updateService(
  id: number,
  patch: Partial<{
    nameMr: string;
    nameHi: string;
    nameEn: string;
    descMr: string;
    descHi: string;
    descEn: string;
    icon: string;
    accentColor: string;
    estimatedFee: number;
    documentsChecklist: ChecklistItem[];
    vehicleOptions: string[];
    sortOrder: number;
    isActive: boolean;
  }>,
) {
  try {
    const [updated] = await runWithRetry(() =>
      db
        .update(services)
        .set({ ...patch, updatedAt: new Date() })
        .where(eq(services.id, id))
        .returning(),
    );
    invalidateCatalogCaches();
    return updated ?? null;
  } catch (error) {
    console.error('Failed to update service:', error);
    throw new Error('Could not update service.', { cause: error });
  }
}

export interface CreateApplicationInput {
  serviceId: number;
  serviceSlug: string;
  customerName: string;
  mobile: string;
  language: Language;
  dob: string;
  address: string;
  vehicleType: string;
  aadhaarInput?: string;
  idempotencyKey?: string | null;
  consentAccepted: boolean;
  source: 'online' | 'walkin';
  notes?: string;
  totalFee?: number;
  paidAmount?: number;
  llIssueDate?: string | null;
  drivingTestDate?: string | null;
  lmvLicenceDate?: string | null;
  licenceExpiryDate?: string | null;
  rcExpiryDate?: string | null;
  fitnessExpiryDate?: string | null;
  insuranceExpiryDate?: string | null;
}

export interface UploadedDocumentInput {
  docType: string;
  originalName: string;
  storedFileName: string;
  mimeType: string;
  sizeBytes: number;
}

export interface CreateApplicationResult {
  application: typeof applications.$inferSelect;
  deduplicated: boolean;
}

/**
 * Atomically creates an application + uploaded document records (and optional walk-in payment)
 * inside a single PostgreSQL transaction with idempotency protection, slow-4G duplicate prevention,
 * and race-free Tracking ID generation capable of 1,000+ daily submissions.
 */
export async function createApplication(
  input: CreateApplicationInput,
  uploadedDocs: UploadedDocumentInput[] = [],
  initialPayment?: {
    amount: number;
    mode: string;
    remarks: string;
    receivedBy: string;
  },
): Promise<CreateApplicationResult> {
  try {
    await ensureSeeded();
    const aadhaarLast4 = extractAadhaarLast4(input.aadhaarInput || '');
    const cleanMobile = normalizeMobile(input.mobile);
    const year = new Date().getFullYear();

    return await runWithRetry(() =>
      db.transaction(async (tx) => {
        // Serialize Tracking ID generation & idempotency check atomically
        await tx.execute(sql`SELECT pg_advisory_xact_lock(${LOCK_TRACKING_ID})`);

        // 1. Exact Idempotency Key deduplication (protects slow 4G double-taps/retries)
        if (input.idempotencyKey) {
          const existingByKey = await tx
            .select()
            .from(applications)
            .where(eq(applications.idempotencyKey, input.idempotencyKey))
            .limit(1);
          if (existingByKey[0]) {
            return { application: existingByKey[0], deduplicated: true };
          }
        }

        // 2. Short-window duplicate guard for online customer retries (same mobile + service within 90s)
        if (input.source === 'online') {
          const ninetySecondsAgo = new Date(Date.now() - 90_000);
          const recentDup = await tx
            .select()
            .from(applications)
            .where(
              and(
                eq(applications.mobile, cleanMobile),
                eq(applications.serviceSlug, input.serviceSlug),
                gte(applications.createdAt, ninetySecondsAgo),
              ),
            )
            .orderBy(desc(applications.createdAt))
            .limit(1);
          if (recentDup[0]) {
            return { application: recentDup[0], deduplicated: true };
          }
        }

        const maxRows = await tx
          .select({ maxId: sql<number>`coalesce(max(${applications.id}), 0)::int` })
          .from(applications);
        const nextSeq = 1001 + (maxRows[0]?.maxId ?? 0);
        const trackingId = generateTrackingId(year, nextSeq);

        const initialPaidAmt =
          initialPayment && initialPayment.amount > 0 ? Math.round(initialPayment.amount) : 0;

        const [created] = await tx
          .insert(applications)
          .values({
            trackingId,
            idempotencyKey: input.idempotencyKey || null,
            serviceId: input.serviceId,
            serviceSlug: input.serviceSlug,
            customerName: input.customerName.trim(),
            mobile: cleanMobile,
            language: input.language,
            dob: input.dob,
            address: input.address.trim(),
            vehicleType: input.vehicleType.trim(),
            aadhaarLast4,
            consentAccepted: input.consentAccepted,
            source: input.source,
            status: 'received',
            notes: input.notes?.trim() || '',
            totalFee: input.totalFee ?? 0,
            paidAmount: initialPaidAmt,
            llIssueDate: input.llIssueDate || null,
            drivingTestDate: input.drivingTestDate || null,
            lmvLicenceDate: input.lmvLicenceDate || null,
            licenceExpiryDate: input.licenceExpiryDate || null,
            rcExpiryDate: input.rcExpiryDate || null,
            fitnessExpiryDate: input.fitnessExpiryDate || null,
            insuranceExpiryDate: input.insuranceExpiryDate || null,
          })
          .returning();

        if (uploadedDocs.length > 0) {
          await tx.insert(documents).values(
            uploadedDocs.map((doc) => ({
              applicationId: created.id,
              docType: doc.docType,
              originalName: doc.originalName,
              storedFileName: doc.storedFileName,
              mimeType: doc.mimeType,
              sizeBytes: doc.sizeBytes,
            })),
          );
        }

        if (initialPayment && initialPaidAmt > 0) {
          await tx.execute(sql`SELECT pg_advisory_xact_lock(${LOCK_RECEIPT_NO})`);
          const payMax = await tx
            .select({ maxId: sql<number>`coalesce(max(${payments.id}), 0)::int` })
            .from(payments);
          const receiptNo = generateReceiptNo(year, (payMax[0]?.maxId ?? 0) + 1);
          await tx.insert(payments).values({
            receiptNo,
            applicationId: created.id,
            amount: initialPaidAmt,
            mode: initialPayment.mode || 'cash',
            referenceNo: 'COUNTER',
            remarks: initialPayment.remarks,
            receivedBy: initialPayment.receivedBy,
          });
        }

        return { application: created, deduplicated: false };
      }),
    );
  } catch (error) {
    console.error('Failed to create application:', error);
    throw new Error('Could not save application. Please try again.', { cause: error });
  }
}

export async function addDocumentRecord(input: {
  applicationId: number;
  docType: string;
  originalName: string;
  storedFileName: string;
  mimeType: string;
  sizeBytes: number;
}) {
  const [created] = await runWithRetry(() => db.insert(documents).values(input).returning());
  return created;
}

export async function findPublicTracking(query: string) {
  try {
    await ensureSeeded();
    const trimmed = query.trim();
    const digits = normalizeMobile(trimmed);

    const matched = await runWithRetry(() =>
      db
        .select({
          app: applications,
          service: services,
        })
        .from(applications)
        .innerJoin(services, eq(applications.serviceId, services.id))
        .where(
          digits.length === 10
            ? or(ilike(applications.trackingId, trimmed), eq(applications.mobile, digits))
            : ilike(applications.trackingId, trimmed),
        )
        .orderBy(desc(applications.createdAt))
        .limit(5),
    );

    return matched;
  } catch (error) {
    console.error('Tracking lookup failed:', error);
    throw new Error('Unable to look up tracking status right now.', { cause: error });
  }
}

function buildAdminFilterConditions(filters: {
  q?: string;
  status?: string;
  serviceSlug?: string;
}): SQL[] {
  const conditions: SQL[] = [];

  if (filters.status && filters.status !== 'all') {
    conditions.push(eq(applications.status, filters.status));
  }
  if (filters.serviceSlug && filters.serviceSlug !== 'all') {
    conditions.push(eq(applications.serviceSlug, filters.serviceSlug));
  }
  const qTrim = (filters.q || '').trim();
  if (qTrim) {
    const pattern = `%${qTrim.replace(/[%_\\]/g, '\\$&')}%`;
    const qCond = or(
      ilike(applications.customerName, pattern),
      ilike(applications.mobile, pattern),
      ilike(applications.trackingId, pattern),
    );
    if (qCond) conditions.push(qCond);
  }
  return conditions;
}

/**
 * O(1) SQL-aggregated dashboard summary (replaces loading all rows into Node memory).
 * Scales effortlessly from 10 to 500,000+ customer records.
 */
export async function getAdminDashboardSummary(todayIso: string): Promise<{
  totalApplications: number;
  newToday: number;
  totalFees: number;
  totalCollected: number;
  pendingFees: number;
  statusCounts: Record<string, number>;
}> {
  await ensureSeeded();
  const statusCounts: Record<string, number> = {};
  for (const s of STATUS_FLOW) statusCounts[s] = 0;

  // Compute IST midnight UTC boundary for accurate "New Today" count
  const todayStartUtc = new Date(`${todayIso}T00:00:00+05:30`);

  const [groupedRows, todayRows] = await Promise.all([
    runWithRetry(() =>
      db
        .select({
          status: applications.status,
          cnt: sql<number>`count(*)::int`,
          sumFees: sql<number>`coalesce(sum(${applications.totalFee}), 0)::bigint`,
          sumPaid: sql<number>`coalesce(sum(${applications.paidAmount}), 0)::bigint`,
        })
        .from(applications)
        .groupBy(applications.status),
    ),
    runWithRetry(() =>
      db
        .select({
          cnt: sql<number>`count(*)::int`,
        })
        .from(applications)
        .where(gte(applications.createdAt, todayStartUtc)),
    ),
  ]);

  let totalApplications = 0;
  let totalFees = 0;
  let totalCollected = 0;
  for (const row of groupedRows) {
    statusCounts[row.status] = Number(row.cnt) || 0;
    totalApplications += Number(row.cnt) || 0;
    totalFees += Number(row.sumFees) || 0;
    totalCollected += Number(row.sumPaid) || 0;
  }

  return {
    totalApplications,
    newToday: Number(todayRows[0]?.cnt) || 0,
    totalFees,
    totalCollected,
    pendingFees: Math.max(0, totalFees - totalCollected),
    statusCounts,
  };
}

/**
 * Paginated, indexed Admin applications query (defaults to 50 rows/page, max 100/page).
 */
export async function listApplicationsAdmin(filters: {
  q?: string;
  status?: string;
  serviceSlug?: string;
  page?: number;
  pageSize?: number;
}): Promise<{
  rows: {
    app: typeof applications.$inferSelect;
    service: typeof services.$inferSelect;
  }[];
  pagination: PaginationMeta;
}> {
  try {
    await ensureSeeded();
    const { page, pageSize, offset } = normalizePagination(filters.page, filters.pageSize, 50, 100);
    const conditions = buildAdminFilterConditions(filters);
    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const [countResult, rows] = await Promise.all([
      runWithRetry(() =>
        whereClause
          ? db
              .select({ cnt: sql<number>`count(*)::int` })
              .from(applications)
              .where(whereClause)
          : db.select({ cnt: sql<number>`count(*)::int` }).from(applications),
      ),
      runWithRetry(() => {
        const base = db
          .select({
            app: applications,
            service: services,
          })
          .from(applications)
          .innerJoin(services, eq(applications.serviceId, services.id));

        return whereClause
          ? base
              .where(whereClause)
              .orderBy(desc(applications.createdAt))
              .limit(pageSize)
              .offset(offset)
          : base.orderBy(desc(applications.createdAt)).limit(pageSize).offset(offset);
      }),
    ]);

    const totalCount = Number(countResult[0]?.cnt) || 0;
    return {
      rows,
      pagination: buildPaginationMeta(page, pageSize, totalCount),
    };
  } catch (error) {
    console.error('Failed to fetch admin applications:', error);
    throw new Error('Could not load customer applications.', { cause: error });
  }
}

/**
 * Safe bounded export query (max 5,000 filtered rows per download) for Excel generation.
 */
export async function exportApplicationsAdmin(filters: {
  q?: string;
  status?: string;
  serviceSlug?: string;
  limit?: number;
}) {
  await ensureSeeded();
  const safeLimit = Math.max(1, Math.min(5000, Math.floor(filters.limit ?? 5000)));
  const conditions = buildAdminFilterConditions(filters);
  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const base = db
    .select({
      app: applications,
      service: services,
    })
    .from(applications)
    .innerJoin(services, eq(applications.serviceId, services.id));

  return await runWithRetry(() =>
    whereClause
      ? base.where(whereClause).orderBy(desc(applications.createdAt)).limit(safeLimit)
      : base.orderBy(desc(applications.createdAt)).limit(safeLimit),
  );
}

export async function getApplicationDetailAdmin(id: number) {
  try {
    const rows = await runWithRetry(() =>
      db
        .select({ app: applications, service: services })
        .from(applications)
        .innerJoin(services, eq(applications.serviceId, services.id))
        .where(eq(applications.id, id)),
    );

    const found = rows[0];
    if (!found) return null;

    const [docs, pays, logs] = await Promise.all([
      runWithRetry(() =>
        db
          .select()
          .from(documents)
          .where(eq(documents.applicationId, id))
          .orderBy(desc(documents.uploadedAt)),
      ),
      runWithRetry(() =>
        db
          .select()
          .from(payments)
          .where(eq(payments.applicationId, id))
          .orderBy(desc(payments.receivedAt)),
      ),
      runWithRetry(() =>
        db
          .select()
          .from(reminderLogs)
          .where(eq(reminderLogs.applicationId, id))
          .orderBy(desc(reminderLogs.createdAt))
          .limit(50),
      ),
    ]);

    return {
      application: found.app,
      service: found.service,
      documents: docs,
      payments: pays,
      reminderLogs: logs,
    };
  } catch (error) {
    console.error('Failed to load application detail:', error);
    throw new Error('Could not load application details.', { cause: error });
  }
}

export async function updateApplicationAdmin(
  id: number,
  patch: Partial<{
    status: ApplicationStatus;
    notes: string;
    language: Language;
    aadhaarLast4: string;
    totalFee: number;
    llIssueDate: string | null;
    drivingTestDate: string | null;
    drivingTestPassed: boolean;
    lmvLicenceDate: string | null;
    licenceExpiryDate: string | null;
    rcExpiryDate: string | null;
    fitnessExpiryDate: string | null;
    insuranceExpiryDate: string | null;
  }>,
) {
  try {
    const cleanPatch = { ...patch };
    if (cleanPatch.aadhaarLast4 !== undefined) {
      cleanPatch.aadhaarLast4 = extractAadhaarLast4(cleanPatch.aadhaarLast4);
    }
    const [updated] = await runWithRetry(() =>
      db
        .update(applications)
        .set({ ...cleanPatch, updatedAt: new Date() })
        .where(eq(applications.id, id))
        .returning(),
    );
    return updated ?? null;
  } catch (error) {
    console.error('Failed to update application:', error);
    throw new Error('Could not update application.', { cause: error });
  }
}

/**
 * Atomically records a payment and updates the application's cumulative paidAmount
 * inside a single PostgreSQL transaction with an advisory lock for race-free receipt numbers.
 */
export async function recordPaymentAdmin(input: {
  applicationId: number;
  amount: number;
  mode: string;
  referenceNo?: string;
  remarks?: string;
  receivedBy: string;
}) {
  try {
    const year = new Date().getFullYear();

    return await runWithRetry(() =>
      db.transaction(async (tx) => {
        const existing = await tx
          .select({ id: applications.id })
          .from(applications)
          .where(eq(applications.id, input.applicationId));
        if (existing.length === 0) {
          throw new Error('Application not found.');
        }

        await tx.execute(sql`SELECT pg_advisory_xact_lock(${LOCK_RECEIPT_NO})`);
        const countRows = await tx
          .select({ maxId: sql<number>`coalesce(max(${payments.id}), 0)::int` })
          .from(payments);
        const receiptNo = generateReceiptNo(year, (countRows[0]?.maxId ?? 0) + 1);

        const [created] = await tx
          .insert(payments)
          .values({
            receiptNo,
            applicationId: input.applicationId,
            amount: input.amount,
            mode: input.mode || 'cash',
            referenceNo: input.referenceNo || '',
            remarks: input.remarks || '',
            receivedBy: input.receivedBy,
          })
          .returning();

        const sumRows = await tx
          .select({ totalPaid: sql<number>`coalesce(sum(${payments.amount}), 0)::int` })
          .from(payments)
          .where(eq(payments.applicationId, input.applicationId));

        const newPaid = sumRows[0]?.totalPaid ?? input.amount;
        const [updatedApp] = await tx
          .update(applications)
          .set({ paidAmount: newPaid, updatedAt: new Date() })
          .where(eq(applications.id, input.applicationId))
          .returning();

        return { payment: created, application: updatedApp };
      }),
    );
  } catch (error) {
    console.error('Failed to record payment:', error);
    const msg =
      error instanceof Error && error.message === 'Application not found.'
        ? 'Application not found.'
        : 'Could not record payment.';
    throw new Error(msg, { cause: error });
  }
}

export async function getDocumentById(docId: number) {
  const rows = await runWithRetry(() =>
    db.select().from(documents).where(eq(documents.id, docId)).limit(1),
  );
  return rows[0] ?? null;
}

export async function logReminder(input: {
  applicationId: number;
  ruleType: ReminderRuleType;
  dueDate: string;
  channel: string;
  language: Language;
  messageText: string;
  status: 'pending' | 'sent' | 'failed';
}) {
  const [created] = await runWithRetry(() =>
    db
      .insert(reminderLogs)
      .values({
        applicationId: input.applicationId,
        ruleType: input.ruleType,
        dueDate: input.dueDate,
        channel: input.channel,
        language: input.language,
        messageText: input.messageText,
        status: input.status,
        sentAt: input.status === 'sent' ? new Date() : null,
      })
      .returning(),
  );
  return created;
}

/**
 * SQL-filtered due reminder computation: queries only applications that have at least one
 * active milestone/expiry date, and fetches sent logs strictly for those candidate IDs.
 * Eliminates full-table scans across historical completed applications & reminder logs.
 */
export async function getDueRemindersToday() {
  await ensureSeeded();
  const cfg = await getAutomationConfig();

  const candidateApps = await runWithRetry(() =>
    db
      .select()
      .from(applications)
      .where(
        or(
          and(ne(applications.status, 'completed'), isNotNull(applications.llIssueDate)),
          and(ne(applications.status, 'completed'), isNotNull(applications.drivingTestDate)),
          and(ne(applications.status, 'completed'), eq(applications.drivingTestPassed, true)),
          isNotNull(applications.lmvLicenceDate),
          isNotNull(applications.licenceExpiryDate),
          isNotNull(applications.rcExpiryDate),
          isNotNull(applications.fitnessExpiryDate),
          isNotNull(applications.insuranceExpiryDate),
        ),
      )
      .limit(5000),
  );

  const todayIso = getTodayIstIso();
  if (candidateApps.length === 0) {
    return { todayIso, due: [], config: cfg };
  }

  const candidateIds = candidateApps.map((a) => a.id);
  const sentLogs = await runWithRetry(() =>
    db
      .select({
        applicationId: reminderLogs.applicationId,
        ruleType: reminderLogs.ruleType,
        dueDate: reminderLogs.dueDate,
      })
      .from(reminderLogs)
      .where(
        and(eq(reminderLogs.status, 'sent'), inArray(reminderLogs.applicationId, candidateIds)),
      ),
  );

  const sentKeys = new Set(sentLogs.map((l) => `${l.applicationId}:${l.ruleType}:${l.dueDate}`));

  const due = [];
  for (const app of candidateApps) {
    const computed = computeDueReminders(
      {
        id: app.id,
        trackingId: app.trackingId,
        customerName: app.customerName,
        mobile: app.mobile,
        language: (app.language as Language) || 'mr',
        serviceSlug: app.serviceSlug,
        status: app.status as ApplicationStatus,
        vehicleType: app.vehicleType,
        llIssueDate: app.llIssueDate,
        drivingTestDate: app.drivingTestDate,
        drivingTestPassed: app.drivingTestPassed,
        lmvLicenceDate: app.lmvLicenceDate,
        licenceExpiryDate: app.licenceExpiryDate,
        rcExpiryDate: app.rcExpiryDate,
        fitnessExpiryDate: app.fitnessExpiryDate,
        insuranceExpiryDate: app.insuranceExpiryDate,
      },
      cfg,
      todayIso,
      sentKeys,
    );
    due.push(...computed);
  }
  return { todayIso, due, config: cfg };
}

/**
 * Serializes the daily 9 AM reminder batch across multiple server instances / concurrent clicks
 * using a non-blocking PostgreSQL session advisory lock.
 */
export async function runWithDailyReminderLock<T>(
  work: () => Promise<T>,
): Promise<{ skipped: true } | { skipped: false; result: T }> {
  const client = await pool.connect();
  try {
    const lockRes = await client.query<{ locked: boolean }>(
      'SELECT pg_try_advisory_lock($1) AS locked',
      [LOCK_DAILY_REMINDERS],
    );
    if (!lockRes.rows[0]?.locked) {
      return { skipped: true };
    }
    try {
      const result = await work();
      return { skipped: false, result };
    } finally {
      await client.query('SELECT pg_advisory_unlock($1)', [LOCK_DAILY_REMINDERS]).catch(() => {});
    }
  } finally {
    client.release();
  }
}

/**
 * Persists a security audit event for every sensitive admin read/write.
 */
export async function logAdminAudit(entry: {
  actorUid: string;
  actorEmail: string;
  action: string;
  entityType: string;
  entityId?: string | number;
  ipAddress?: string;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  try {
    await db.insert(auditLogs).values({
      actorUid: entry.actorUid,
      actorEmail: entry.actorEmail,
      action: entry.action,
      entityType: entry.entityType,
      entityId: entry.entityId !== undefined ? String(entry.entityId) : '',
      ipAddress: (entry.ipAddress || '').slice(0, 64),
      metadata: entry.metadata || {},
    });
  } catch (err) {
    console.error('Audit log write failed:', err);
  }
}
