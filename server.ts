import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type RequestHandler } from 'express';
import multer from 'multer';
import cron from 'node-cron';
import { closePool, pingDatabase } from './src/db/index.ts';
import { requireAdminAuth, type AuthRequest } from './src/middleware/auth.ts';
import {
  addDocumentRecord,
  createApplication,
  createService,
  exportApplicationsAdmin,
  findPublicTracking,
  getAdminDashboardSummary,
  getApplicationDetailAdmin,
  getAutomationConfig,
  getDocumentById,
  getDueRemindersToday,
  listApplicationsAdmin,
  listServices,
  logAdminAudit,
  logReminder,
  recordPaymentAdmin,
  runWithDailyReminderLock,
  updateApplicationAdmin,
  updateAutomationConfig,
  updateService,
} from './src/db/repository.ts';
import {
  buildLocalizedMessage,
  buildWhatsAppDeepLink,
  formatMaskedAadhaar,
  formatMaskedMobile,
  getTodayIstIso,
  normalizeMobile,
  validateIndianMobile,
  type Language,
  type ReminderRuleType,
} from './src/shared/rtoLogic.ts';
import {
  ALLOWED_UPLOAD_MIMES,
  createSlidingWindowLimiter,
  isValidIsoDate,
  sanitizeText,
  verifyFileMagicBytes,
} from './src/shared/security.ts';
import {
  buildShardedUploadRelativePath,
  normalizeIdempotencyKey,
  processConcurrently,
  resolveConfinedUploadPath,
  sanitizeServiceUpdatePayload,
  validateApplicationPatchPayload,
  validatePaymentPayload,
} from './src/shared/scaleGuard.ts';
import { dispatchCustomerMessage, getMessagingGatewayStatus } from './src/lib/messaging.ts';

const PORT = Number(process.env['PORT'] || 3000);
const IS_PROD = process.env['NODE_ENV'] === 'production';

// Private upload directory strictly outside public/ and dist/
const UPLOAD_DIR = path.resolve(process.cwd(), 'private_uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

// Year/Month sharded disk storage prevents filesystem slowdown at 1,000+ daily uploads
const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => {
      const now = new Date();
      const subDir = path.join(
        UPLOAD_DIR,
        String(now.getUTCFullYear()),
        String(now.getUTCMonth() + 1).padStart(2, '0'),
      );
      try {
        fs.mkdirSync(subDir, { recursive: true });
        cb(null, subDir);
      } catch (err) {
        cb(err instanceof Error ? err : new Error('Storage unavailable'), UPLOAD_DIR);
      }
    },
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase().replace(/[^.a-z0-9]/g, '');
      const safeExt = ['.jpg', '.jpeg', '.png', '.webp', '.pdf'].includes(ext) ? ext : '.bin';
      cb(null, `${crypto.randomUUID()}${safeExt}`);
    },
  }),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB max per file
    files: 8,
  },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_UPLOAD_MIMES.has(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only JPG, PNG, WebP images and PDF files are allowed.'));
    }
  },
});

function toStoredRelativePath(file: Express.Multer.File): string {
  const rel = path.relative(UPLOAD_DIR, file.path).split(path.sep).join('/');
  if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) {
    return buildShardedUploadRelativePath(crypto.randomUUID(), path.extname(file.originalname));
  }
  return rel;
}

function readFileHeaderBytes(filePath: string, length = 16): Buffer {
  const fd = fs.openSync(filePath, 'r');
  try {
    const buf = Buffer.alloc(length);
    const bytesRead = fs.readSync(fd, buf, 0, length, 0);
    return buf.subarray(0, bytesRead);
  } finally {
    fs.closeSync(fd);
  }
}

function cleanupUploadedFiles(files: Express.Multer.File[]): void {
  for (const f of files) {
    try {
      if (f.path && fs.existsSync(f.path)) {
        fs.unlinkSync(f.path);
      }
    } catch {
      // ignore cleanup error
    }
  }
}

function validateUploadedFileMagicBytes(files: Express.Multer.File[]): string | null {
  for (const f of files) {
    try {
      const header = readFileHeaderBytes(f.path, 16);
      if (!verifyFileMagicBytes(header, f.mimetype)) {
        return `File "${f.originalname.slice(0, 60)}" content does not match a valid JPG, PNG, WebP, or PDF document.`;
      }
    } catch {
      return 'Unable to verify uploaded document.';
    }
  }
  return null;
}

function makeRateLimitMiddleware(options: {
  windowMs: number;
  maxRequests: number;
  maxTrackedKeys?: number;
  message: string;
}): RequestHandler {
  const limiter = createSlidingWindowLimiter(options);
  return (req, res, next) => {
    const key = req.ip || req.socket.remoteAddress || 'unknown';
    const check = limiter.check(key);
    res.setHeader('X-RateLimit-Remaining', String(check.remaining));
    if (!check.allowed) {
      res.setHeader('Retry-After', String(check.retryAfterSec));
      res.status(429).json({ error: options.message });
      return;
    }
    next();
  };
}

// Tuned for 1,000+ customers/day including shared RTO counter Wi-Fi bursts + per-mobile anti-spam
const submitIpRateLimiter = makeRateLimitMiddleware({
  windowMs: 15 * 60 * 1000,
  maxRequests: 120,
  maxTrackedKeys: 20_000,
  message: 'High submission volume from this network. Please wait a minute or call 9309177810.',
});

const submitMobileLimiter = createSlidingWindowLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 6,
  maxTrackedKeys: 25_000,
});

const trackRateLimiter = makeRateLimitMiddleware({
  windowMs: 15 * 60 * 1000,
  maxRequests: 120,
  maxTrackedKeys: 20_000,
  message: 'Too many tracking requests. Please wait a minute and try again.',
});

const adminRateLimiter = makeRateLimitMiddleware({
  windowMs: 15 * 60 * 1000,
  maxRequests: 300,
  maxTrackedKeys: 5_000,
  message: 'Admin rate limit reached. Please retry shortly.',
});

/**
 * Serialized & bounded-concurrency daily reminder runner (safe for 1,000+ reminders/day).
 * PostgreSQL advisory lock guarantees zero duplicate sends even across multiple instances.
 */
async function runDailyRemindersJob(): Promise<{
  checkedAt: string;
  dueCount: number;
  autoDeliveredCount: number;
  skipped?: boolean;
}> {
  const lockedRun = await runWithDailyReminderLock(async () => {
    const { todayIso, due } = await getDueRemindersToday();
    const gateway = getMessagingGatewayStatus();
    let autoDeliveredCount = 0;

    if ((gateway.whatsappConfigured || gateway.smsConfigured) && due.length > 0) {
      const results = await processConcurrently(due, 8, async (item) => {
        try {
          const result = await dispatchCustomerMessage(item.mobile, item.messageText);
          if (result.whatsappSent || result.smsSent) {
            await logReminder({
              applicationId: item.applicationId,
              ruleType: item.ruleType,
              dueDate: item.dueDate,
              channel:
                result.whatsappSent && result.smsSent
                  ? 'both'
                  : result.whatsappSent
                    ? 'whatsapp'
                    : 'sms',
              language: item.language,
              messageText: item.messageText,
              status: 'sent',
            });
            return 1;
          }
          return 0;
        } catch (err) {
          console.error(`Reminder dispatch failed for ${item.trackingId}:`, err);
          return 0;
        }
      });
      autoDeliveredCount = results.reduce<number>((sum, n) => sum + n, 0);
    }

    return {
      checkedAt: todayIso,
      dueCount: due.length,
      autoDeliveredCount,
    };
  });

  if (lockedRun.skipped) {
    return {
      checkedAt: getTodayIstIso(),
      dueCount: 0,
      autoDeliveredCount: 0,
      skipped: true,
    };
  }
  return lockedRun.result;
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '512kb' }));

  // Baseline security headers (omitting X-Frame-Options to preserve preview iframe embedding)
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
    if (IS_PROD) {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
    if (req.path.startsWith('/api/')) {
      res.setHeader('Cache-Control', 'no-store');
    } else if (
      req.path.startsWith('/assets/aistudio/') ||
      req.path.endsWith('.png') ||
      req.path.endsWith('.svg')
    ) {
      res.setHeader('Cache-Control', 'public, max-age=604800, stale-while-revalidate=86400');
    }
    next();
  });

  app.use('/api/admin', adminRateLimiter);

  // Resolve live public origin for Google sitemap, robots.txt, and canonical URLs
  const resolvePublicOrigin = (req: express.Request): string => {
    const envUrl = (process.env['APP_URL'] || '').trim().replace(/\/+$/, '');
    if (envUrl && /^https?:\/\//i.test(envUrl) && !envUrl.includes('MY_APP_URL')) {
      return envUrl;
    }
    const proto = req.get('x-forwarded-proto')?.split(',')[0]?.trim() || req.protocol || 'https';
    const host =
      req.get('x-forwarded-host')?.split(',')[0]?.trim() || req.get('host') || `localhost:${PORT}`;
    return `${proto}://${host}`;
  };

  // Live Google Cloud Run & Cloud SQL health probe endpoint
  app.get('/api/health', async (_req, res) => {
    const dbPing = await pingDatabase();
    res.status(dbPing.ok ? 200 : 503).json({
      status: dbPing.ok ? 'ok' : 'degraded',
      service: 'Viraj Online Services',
      database: dbPing.ok ? 'connected' : 'unavailable',
      dbLatencyMs: dbPing.latencyMs,
      timestamp: new Date().toISOString(),
    });
  });

  // Dynamic robots.txt for Googlebot indexing
  app.get('/robots.txt', (req, res) => {
    const origin = resolvePublicOrigin(req);
    res.type('text/plain').send(
      [
        'User-agent: *',
        'Allow: /',
        'Disallow: /api/admin/',
        'Disallow: /private_uploads/',
        '',
        `Sitemap: ${origin}/sitemap.xml`,
        '',
      ].join('\n'),
    );
  });

  // Dynamic XML Sitemap for Google Search Console
  app.get('/sitemap.xml', (req, res) => {
    const origin = resolvePublicOrigin(req);
    const today = getTodayIstIso();
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${origin}/</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>
</urlset>`;
    res.type('application/xml').send(xml);
  });

  // ==========================================
  // PUBLIC CUSTOMER API ROUTES
  // ==========================================

  app.get('/api/services', async (_req, res) => {
    try {
      const [serviceRows, config] = await Promise.all([
        listServices(false),
        getAutomationConfig(),
      ]);
      res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
      res.json({
        services: serviceRows,
        shop: {
          shopName: config.shopName,
          agentName: config.agentName,
          phonePrimary: config.phonePrimary,
          phoneSecondary: config.phoneSecondary,
          shopAddress: config.shopAddress,
          websiteUrl: config.websiteUrl,
          llWaitingDays: config.llWaitingDays,
          heavyVehicleYears: config.heavyVehicleYears,
        },
      });
    } catch (error) {
      console.error('GET /api/services failed:', error);
      res.status(500).json({ error: 'Unable to load RTO services right now.' });
    }
  });

  app.post(
    '/api/applications',
    submitIpRateLimiter,
    (req, res, next) => {
      upload.array('documents', 8)(req, res, (err) => {
        if (err) {
          res.status(400).json({ error: err instanceof Error ? err.message : 'File upload failed.' });
          return;
        }
        next();
      });
    },
    async (req, res) => {
      const files = (req.files as Express.Multer.File[]) || [];
      try {
        // Verify actual magic bytes of all uploaded files before accepting
        const magicError = validateUploadedFileMagicBytes(files);
        if (magicError) {
          cleanupUploadedFiles(files);
          res.status(400).json({ error: magicError });
          return;
        }

        const body = req.body as Record<string, string>;
        const serviceId = Number(body.serviceId);
        const serviceSlug = sanitizeText(body.serviceSlug, 80);
        const customerName = sanitizeText(body.customerName, 120);
        const mobile = sanitizeText(body.mobile, 20);
        const language = (['mr', 'hi', 'en'].includes(body.language)
          ? body.language
          : 'mr') as Language;
        const dob = sanitizeText(body.dob, 12);
        const address = sanitizeText(body.address, 400);
        const vehicleType = sanitizeText(body.vehicleType, 100);
        const aadhaarInput = sanitizeText(body.aadhaarLast4, 20);
        const consentAccepted = body.consentAccepted === 'true' || body.consentAccepted === '1';
        const idempotencyKey = normalizeIdempotencyKey(
          req.get('x-idempotency-key') || body.idempotencyKey,
        );

        if (!Number.isInteger(serviceId) || serviceId <= 0 || !serviceSlug) {
          cleanupUploadedFiles(files);
          res.status(400).json({ error: 'Please select a valid RTO service.' });
          return;
        }
        if (customerName.length < 2) {
          cleanupUploadedFiles(files);
          res.status(400).json({ error: 'Please enter your full name.' });
          return;
        }
        if (!validateIndianMobile(mobile)) {
          cleanupUploadedFiles(files);
          res.status(400).json({ error: 'Please enter a valid 10-digit mobile number.' });
          return;
        }

        // Per-mobile anti-spam throttling (protects against repeated floods without blocking shared shop Wi-Fi)
        const mobileCheck = submitMobileLimiter.check(normalizeMobile(mobile));
        if (!mobileCheck.allowed) {
          cleanupUploadedFiles(files);
          res.setHeader('Retry-After', String(mobileCheck.retryAfterSec));
          res.status(429).json({
            error:
              'Too many submissions for this mobile number. Please wait a few minutes or call 9309177810.',
          });
          return;
        }

        if (!isValidIsoDate(dob)) {
          cleanupUploadedFiles(files);
          res.status(400).json({ error: 'Please select a valid date of birth.' });
          return;
        }
        if (address.length < 4) {
          cleanupUploadedFiles(files);
          res.status(400).json({ error: 'Please enter your address.' });
          return;
        }
        if (!vehicleType) {
          cleanupUploadedFiles(files);
          res.status(400).json({ error: 'Please select a vehicle type.' });
          return;
        }
        if (!consentAccepted) {
          cleanupUploadedFiles(files);
          res.status(400).json({ error: 'Customer consent is required to proceed.' });
          return;
        }

        const activeServices = await listServices(false);
        const matchedService = activeServices.find((s) => s.id === serviceId);
        if (!matchedService) {
          cleanupUploadedFiles(files);
          res.status(404).json({ error: 'Selected service is no longer available.' });
          return;
        }

        let docTypes: string[] = [];
        try {
          docTypes = body.docTypes ? (JSON.parse(body.docTypes) as string[]) : [];
        } catch {
          docTypes = [];
        }

        const uploadedDocs = files.map((f, i) => ({
          docType: sanitizeText(docTypes[i] || 'document', 60) || 'document',
          originalName: sanitizeText(f.originalname, 180) || 'document',
          storedFileName: toStoredRelativePath(f),
          mimeType: f.mimetype,
          sizeBytes: f.size,
        }));

        // Atomically insert application + documents inside one DB transaction with idempotency protection
        const { application: created, deduplicated } = await createApplication(
          {
            serviceId: matchedService.id,
            serviceSlug: matchedService.slug,
            customerName,
            mobile,
            language,
            dob,
            address,
            vehicleType,
            aadhaarInput,
            idempotencyKey,
            consentAccepted: true,
            source: 'online',
            totalFee: matchedService.estimatedFee,
          },
          uploadedDocs,
        );

        // If this was a duplicate retry on slow 4G, clean up the newly uploaded redundant files
        if (deduplicated) {
          cleanupUploadedFiles(files);
        }

        const cfg = await getAutomationConfig();
        const messageText = buildLocalizedMessage(
          'on_submit',
          language,
          {
            customerName: created.customerName,
            trackingId: created.trackingId,
          },
          cfg,
        );

        let autoDispatched = false;
        if (!deduplicated) {
          const dispatch = await dispatchCustomerMessage(created.mobile, messageText);
          autoDispatched = dispatch.mode === 'api';
          await logReminder({
            applicationId: created.id,
            ruleType: 'on_submit',
            dueDate: getTodayIstIso(),
            channel: dispatch.mode === 'api' ? 'both' : 'whatsapp',
            language,
            messageText,
            status: dispatch.mode === 'api' ? 'sent' : 'pending',
          });
        }

        res.status(deduplicated ? 200 : 201).json({
          trackingId: created.trackingId,
          status: created.status,
          aadhaarMasked: formatMaskedAadhaar(created.aadhaarLast4),
          messageText,
          whatsappUrl: buildWhatsAppDeepLink(cfg.phonePrimary, messageText),
          customerWhatsappUrl: buildWhatsAppDeepLink(created.mobile, messageText),
          autoDispatched,
          deduplicated,
        });
      } catch (error) {
        cleanupUploadedFiles(files);
        console.error('Submit application error:', error);
        res.status(500).json({ error: 'Unable to submit application right now. Please try again.' });
      }
    },
  );

  // Public privacy-safe application tracking (never exposes documents or internal notes)
  app.get('/api/track', trackRateLimiter, async (req, res) => {
    try {
      const q = sanitizeText(req.query['q'], 40);
      if (q.length < 4) {
        res.status(400).json({ error: 'Enter a valid Tracking ID or 10-digit Mobile number.' });
        return;
      }
      const [rows, cfg] = await Promise.all([findPublicTracking(q), getAutomationConfig()]);
      const items = rows.map(({ app, service }) => ({
        trackingId: app.trackingId,
        customerName: app.customerName,
        mobileMasked: formatMaskedMobile(app.mobile),
        aadhaarMasked: formatMaskedAadhaar(app.aadhaarLast4),
        vehicleType: app.vehicleType,
        status: app.status,
        language: app.language,
        totalFee: app.totalFee,
        paidAmount: app.paidAmount,
        llIssueDate: app.llIssueDate,
        drivingTestDate: app.drivingTestDate,
        drivingTestPassed: app.drivingTestPassed,
        createdAt: app.createdAt,
        updatedAt: app.updatedAt,
        service: {
          slug: service.slug,
          nameMr: service.nameMr,
          nameHi: service.nameHi,
          nameEn: service.nameEn,
        },
        llWaitingDays: cfg.llWaitingDays,
      }));
      res.json({ results: items });
    } catch (error) {
      console.error('GET /api/track failed:', error);
      res.status(500).json({ error: 'Unable to fetch tracking status right now.' });
    }
  });

  // ==========================================
  // PROTECTED ADMIN API ROUTES (FIREBASE AUTH)
  // ==========================================

  app.get('/api/admin/me', requireAdminAuth, async (req: AuthRequest, res) => {
    res.json({
      admin: {
        uid: req.user!.uid,
        email: req.user!.email,
        name: req.adminRecord?.name || req.user!.name || 'Ganesh Kamble',
        role: req.adminRecord?.role || 'admin',
      },
      messaging: getMessagingGatewayStatus(),
    });
  });

  app.get('/api/admin/dashboard', requireAdminAuth, async (req: AuthRequest, res) => {
    try {
      const q = sanitizeText(req.query['q'], 80);
      const status = sanitizeText(req.query['status'] || 'all', 40) || 'all';
      const serviceSlug = sanitizeText(req.query['serviceSlug'] || 'all', 80) || 'all';
      const page = Number(req.query['page'] || 1);
      const pageSize = Number(req.query['pageSize'] || 50);
      const todayIso = getTodayIstIso();

      // O(1) SQL aggregate summary + indexed server-side paginated list (scales to 1,000+/day)
      const [summaryAgg, paginated, dueData, allServices] = await Promise.all([
        getAdminDashboardSummary(todayIso),
        listApplicationsAdmin({ q, status, serviceSlug, page, pageSize }),
        getDueRemindersToday(),
        listServices(true),
      ]);

      res.json({
        summary: {
          ...summaryAgg,
          dueRemindersCount: dueData.due.length,
        },
        pagination: paginated.pagination,
        dueReminders: dueData.due,
        todayIso: dueData.todayIso,
        applications: paginated.rows.map(({ app, service }) => ({
          ...app,
          aadhaarMasked: formatMaskedAadhaar(app.aadhaarLast4),
          serviceNameEn: service.nameEn,
          serviceNameMr: service.nameMr,
        })),
        services: allServices,
        settings: dueData.config,
        messaging: getMessagingGatewayStatus(),
      });
    } catch (error) {
      console.error('GET /api/admin/dashboard failed:', error);
      res.status(500).json({ error: 'Unable to load dashboard right now.' });
    }
  });

  // Bounded filtered export endpoint for Excel downloads (up to 5,000 rows safely)
  app.get('/api/admin/export', requireAdminAuth, async (req: AuthRequest, res) => {
    try {
      const q = sanitizeText(req.query['q'], 80);
      const status = sanitizeText(req.query['status'] || 'all', 40) || 'all';
      const serviceSlug = sanitizeText(req.query['serviceSlug'] || 'all', 80) || 'all';

      const rows = await exportApplicationsAdmin({ q, status, serviceSlug, limit: 5000 });
      await logAdminAudit({
        actorUid: req.user!.uid,
        actorEmail: req.user!.email || '',
        action: 'export_applications',
        entityType: 'application',
        ipAddress: req.ip,
        metadata: { count: rows.length, status, q: q.slice(0, 30) },
      });

      res.json({
        applications: rows.map(({ app, service }) => ({
          ...app,
          aadhaarMasked: formatMaskedAadhaar(app.aadhaarLast4),
          serviceNameEn: service.nameEn,
          serviceNameMr: service.nameMr,
        })),
      });
    } catch (error) {
      console.error('GET /api/admin/export failed:', error);
      res.status(500).json({ error: 'Unable to export applications right now.' });
    }
  });

  app.get('/api/admin/applications/:id', requireAdminAuth, async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params['id']);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: 'Invalid application ID.' });
        return;
      }
      const detail = await getApplicationDetailAdmin(id);
      if (!detail) {
        res.status(404).json({ error: 'Application not found.' });
        return;
      }
      res.json({
        ...detail,
        application: {
          ...detail.application,
          aadhaarMasked: formatMaskedAadhaar(detail.application.aadhaarLast4),
        },
      });
    } catch (error) {
      console.error('GET /api/admin/applications/:id failed:', error);
      res.status(500).json({ error: 'Unable to load application details.' });
    }
  });

  // Add walk-in (offline) customer manually
  app.post('/api/admin/applications', requireAdminAuth, async (req: AuthRequest, res) => {
    try {
      const b = req.body as Record<string, unknown>;
      const serviceId = Number(b.serviceId);
      const customerName = sanitizeText(b.customerName, 120);
      const mobile = sanitizeText(b.mobile, 20);
      const language = (['mr', 'hi', 'en'].includes(String(b.language))
        ? String(b.language)
        : 'mr') as Language;
      const dob = sanitizeText(b.dob || '1995-01-01', 12);
      const address = sanitizeText(b.address || 'Solapur', 400);
      const vehicleType = sanitizeText(b.vehicleType || 'LMV', 100);

      if (!Number.isInteger(serviceId) || serviceId <= 0 || customerName.length < 2 || !validateIndianMobile(mobile)) {
        res.status(400).json({ error: 'Service, customer name, and valid 10-digit mobile are required.' });
        return;
      }

      const allServices = await listServices(true);
      const svc = allServices.find((s) => s.id === serviceId);
      if (!svc) {
        res.status(404).json({ error: 'Service not found.' });
        return;
      }

      const rawTotal = Number(b.totalFee);
      const totalFee = Number.isFinite(rawTotal) ? Math.min(500_000, Math.max(0, Math.round(rawTotal))) : svc.estimatedFee;
      const rawPaid = Number(b.paidAmount);
      const initialPaid = Number.isFinite(rawPaid) ? Math.min(500_000, Math.max(0, Math.round(rawPaid))) : 0;

      const { application: created } = await createApplication(
        {
          serviceId: svc.id,
          serviceSlug: svc.slug,
          customerName,
          mobile,
          language,
          dob: isValidIsoDate(dob) ? dob : '1995-01-01',
          address: address || 'Solapur',
          vehicleType: vehicleType || 'LMV',
          aadhaarInput: sanitizeText(b.aadhaarLast4, 20),
          consentAccepted: true,
          source: 'walkin',
          notes: sanitizeText(b.notes, 1000),
          totalFee,
          paidAmount: 0,
          llIssueDate: b.llIssueDate && isValidIsoDate(String(b.llIssueDate)) ? String(b.llIssueDate) : null,
          drivingTestDate:
            b.drivingTestDate && isValidIsoDate(String(b.drivingTestDate)) ? String(b.drivingTestDate) : null,
          lmvLicenceDate:
            b.lmvLicenceDate && isValidIsoDate(String(b.lmvLicenceDate)) ? String(b.lmvLicenceDate) : null,
          licenceExpiryDate:
            b.licenceExpiryDate && isValidIsoDate(String(b.licenceExpiryDate))
              ? String(b.licenceExpiryDate)
              : null,
          rcExpiryDate: b.rcExpiryDate && isValidIsoDate(String(b.rcExpiryDate)) ? String(b.rcExpiryDate) : null,
          fitnessExpiryDate:
            b.fitnessExpiryDate && isValidIsoDate(String(b.fitnessExpiryDate))
              ? String(b.fitnessExpiryDate)
              : null,
          insuranceExpiryDate:
            b.insuranceExpiryDate && isValidIsoDate(String(b.insuranceExpiryDate))
              ? String(b.insuranceExpiryDate)
              : null,
        },
        [],
        initialPaid > 0
          ? {
              amount: initialPaid,
              mode: sanitizeText(b.paymentMode || 'cash', 20) || 'cash',
              remarks: 'Walk-in advance fee',
              receivedBy: req.adminRecord?.name || 'Ganesh Kamble',
            }
          : undefined,
      );

      await logAdminAudit({
        actorUid: req.user!.uid,
        actorEmail: req.user!.email || '',
        action: 'create_walkin_application',
        entityType: 'application',
        entityId: created.id,
        ipAddress: req.ip,
        metadata: { trackingId: created.trackingId, serviceSlug: svc.slug, initialPaid },
      });

      res.status(201).json({ application: created });
    } catch (error) {
      console.error('POST /api/admin/applications failed:', error);
      res.status(500).json({ error: 'Unable to add walk-in customer.' });
    }
  });

  app.patch('/api/admin/applications/:id', requireAdminAuth, async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params['id']);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: 'Invalid application ID.' });
        return;
      }

      const validated = validateApplicationPatchPayload(req.body);
      if (!validated.ok) {
        res.status(400).json({ error: validated.error });
        return;
      }

      const updated = await updateApplicationAdmin(id, validated.patch);
      if (!updated) {
        res.status(404).json({ error: 'Application not found.' });
        return;
      }

      await logAdminAudit({
        actorUid: req.user!.uid,
        actorEmail: req.user!.email || '',
        action: 'update_application',
        entityType: 'application',
        entityId: id,
        ipAddress: req.ip,
        metadata: { fields: Object.keys(validated.patch), status: updated.status },
      });

      res.json({ application: updated });
    } catch (error) {
      console.error('PATCH /api/admin/applications/:id failed:', error);
      res.status(500).json({ error: 'Unable to update application.' });
    }
  });

  app.post(
    '/api/admin/applications/:id/documents',
    requireAdminAuth,
    (req, res, next) => {
      upload.single('file')(req, res, (err) => {
        if (err) {
          res.status(400).json({ error: err instanceof Error ? err.message : 'Upload failed.' });
          return;
        }
        next();
      });
    },
    async (req: AuthRequest, res) => {
      const file = req.file;
      try {
        const id = Number(req.params['id']);
        if (!Number.isInteger(id) || id <= 0 || !file) {
          if (file) cleanupUploadedFiles([file]);
          res.status(400).json({ error: 'Application ID and valid document file are required.' });
          return;
        }
        const magicError = validateUploadedFileMagicBytes([file]);
        if (magicError) {
          cleanupUploadedFiles([file]);
          res.status(400).json({ error: magicError });
          return;
        }
        const docType =
          sanitizeText((req.body as Record<string, string>).docType || 'document', 60) || 'document';
        const created = await addDocumentRecord({
          applicationId: id,
          docType,
          originalName: sanitizeText(file.originalname, 180) || 'document',
          storedFileName: toStoredRelativePath(file),
          mimeType: file.mimetype,
          sizeBytes: file.size,
        });

        await logAdminAudit({
          actorUid: req.user!.uid,
          actorEmail: req.user!.email || '',
          action: 'upload_document',
          entityType: 'document',
          entityId: created.id,
          ipAddress: req.ip,
          metadata: { applicationId: id, docType },
        });

        res.status(201).json({ document: created });
      } catch (error) {
        if (file) cleanupUploadedFiles([file]);
        console.error('POST /api/admin/applications/:id/documents failed:', error);
        res.status(500).json({ error: 'Unable to save document.' });
      }
    },
  );

  // Admin-only private document streaming with strict sharded path confinement + audit logging
  app.get('/api/admin/documents/:id', requireAdminAuth, async (req: AuthRequest, res) => {
    try {
      const docId = Number(req.params['id']);
      if (!Number.isInteger(docId) || docId <= 0) {
        res.status(400).json({ error: 'Invalid document ID.' });
        return;
      }
      const doc = await getDocumentById(docId);
      if (!doc) {
        res.status(404).json({ error: 'Document not found.' });
        return;
      }

      const resolvedPath = resolveConfinedUploadPath(UPLOAD_DIR, doc.storedFileName);
      if (!resolvedPath) {
        res.status(403).json({ error: 'Forbidden path.' });
        return;
      }
      if (!fs.existsSync(resolvedPath)) {
        res.status(404).json({ error: 'Document file missing on disk.' });
        return;
      }

      await logAdminAudit({
        actorUid: req.user!.uid,
        actorEmail: req.user!.email || '',
        action: 'view_private_document',
        entityType: 'document',
        entityId: docId,
        ipAddress: req.ip,
        metadata: { applicationId: doc.applicationId },
      });

      res.setHeader('Content-Type', doc.mimeType);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader(
        'Content-Disposition',
        `inline; filename="${doc.originalName.replace(/[^a-zA-Z0-9._-]/g, '_')}"`,
      );
      fs.createReadStream(resolvedPath).pipe(res);
    } catch (error) {
      console.error('GET /api/admin/documents/:id failed:', error);
      res.status(500).json({ error: 'Unable to view document.' });
    }
  });

  app.post('/api/admin/applications/:id/payments', requireAdminAuth, async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params['id']);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: 'Invalid application ID.' });
        return;
      }

      const validated = validatePaymentPayload(req.body);
      if (!validated.ok) {
        res.status(400).json({ error: validated.error });
        return;
      }

      const result = await recordPaymentAdmin({
        applicationId: id,
        amount: validated.amount,
        mode: validated.mode,
        referenceNo: validated.referenceNo,
        remarks: validated.remarks,
        receivedBy: req.adminRecord?.name || 'Ganesh Kamble',
      });

      await logAdminAudit({
        actorUid: req.user!.uid,
        actorEmail: req.user!.email || '',
        action: 'record_payment',
        entityType: 'payment',
        entityId: result.payment.id,
        ipAddress: req.ip,
        metadata: {
          applicationId: id,
          receiptNo: result.payment.receiptNo,
          amount: validated.amount,
          mode: validated.mode,
        },
      });

      res.status(201).json(result);
    } catch (error) {
      console.error('POST /api/admin/applications/:id/payments failed:', error);
      const status =
        error instanceof Error && error.message === 'Application not found.' ? 404 : 500;
      res.status(status).json({
        error: status === 404 ? 'Application not found.' : 'Unable to record fee.',
      });
    }
  });

  app.post('/api/admin/reminders/send', requireAdminAuth, async (req: AuthRequest, res) => {
    try {
      const b = req.body as {
        applicationId: number;
        ruleType: ReminderRuleType;
        dueDate: string;
        mobile: string;
        language: Language;
        messageText: string;
      };
      const appId = Number(b.applicationId);
      const messageText = sanitizeText(b.messageText, 1200);
      const mobile = sanitizeText(b.mobile, 20);
      if (!Number.isInteger(appId) || appId <= 0 || !b.ruleType || !messageText || !validateIndianMobile(mobile)) {
        res.status(400).json({ error: 'Incomplete or invalid reminder payload.' });
        return;
      }
      const dispatch = await dispatchCustomerMessage(mobile, messageText);
      const log = await logReminder({
        applicationId: appId,
        ruleType: b.ruleType,
        dueDate: b.dueDate && isValidIsoDate(b.dueDate) ? b.dueDate : getTodayIstIso(),
        channel: dispatch.whatsappSent && dispatch.smsSent ? 'both' : 'whatsapp',
        language: ['mr', 'hi', 'en'].includes(b.language) ? b.language : 'mr',
        messageText,
        status: 'sent',
      });

      await logAdminAudit({
        actorUid: req.user!.uid,
        actorEmail: req.user!.email || '',
        action: 'send_reminder',
        entityType: 'reminder',
        entityId: log.id,
        ipAddress: req.ip,
        metadata: { applicationId: appId, ruleType: b.ruleType, mode: dispatch.mode },
      });

      res.json({
        log,
        dispatch,
        whatsappUrl: buildWhatsAppDeepLink(mobile, messageText),
      });
    } catch (error) {
      console.error('POST /api/admin/reminders/send failed:', error);
      res.status(500).json({ error: 'Unable to send reminder.' });
    }
  });

  app.post('/api/admin/reminders/run-daily', requireAdminAuth, async (req: AuthRequest, res) => {
    try {
      const summary = await runDailyRemindersJob();
      await logAdminAudit({
        actorUid: req.user!.uid,
        actorEmail: req.user!.email || '',
        action: 'run_daily_reminders',
        entityType: 'job',
        ipAddress: req.ip,
        metadata: summary,
      });
      res.json(summary);
    } catch (error) {
      console.error('POST /api/admin/reminders/run-daily failed:', error);
      res.status(500).json({ error: 'Daily job run failed.' });
    }
  });

  // Admin Service & Checklist CRUD (strict allowlisted validation against mass-assignment)
  app.post('/api/admin/services', requireAdminAuth, async (req: AuthRequest, res) => {
    try {
      const b = req.body as Record<string, unknown>;
      const clean = sanitizeServiceUpdatePayload(b);
      if (!clean.nameEn) {
        res.status(400).json({ error: 'Service English name is required.' });
        return;
      }
      const rawSlug = sanitizeText(b.slug || clean.nameEn, 80)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      const created = await createService({
        slug: rawSlug || `service-${Date.now()}`,
        nameMr: clean.nameMr || clean.nameEn,
        nameHi: clean.nameHi || clean.nameEn,
        nameEn: clean.nameEn,
        descMr: clean.descMr || clean.descEn || '',
        descHi: clean.descHi || clean.descEn || '',
        descEn: clean.descEn || '',
        icon: clean.icon || 'file-text',
        accentColor: clean.accentColor || 'blue',
        estimatedFee: clean.estimatedFee ?? 0,
        documentsChecklist: clean.documentsChecklist || [],
        vehicleOptions: clean.vehicleOptions?.length ? clean.vehicleOptions : ['LMV', 'MCWG'],
        sortOrder: clean.sortOrder ?? 10,
      });

      await logAdminAudit({
        actorUid: req.user!.uid,
        actorEmail: req.user!.email || '',
        action: 'create_service',
        entityType: 'service',
        entityId: created.id,
        ipAddress: req.ip,
        metadata: { slug: created.slug },
      });

      res.status(201).json({ service: created });
    } catch (error) {
      console.error('POST /api/admin/services failed:', error);
      res.status(500).json({ error: 'Unable to create service. Check if the slug is unique.' });
    }
  });

  app.patch('/api/admin/services/:id', requireAdminAuth, async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params['id']);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: 'Invalid service ID.' });
        return;
      }
      const safePatch = sanitizeServiceUpdatePayload(req.body);
      if (Object.keys(safePatch).length === 0) {
        res.status(400).json({ error: 'No valid service fields provided.' });
        return;
      }
      const updated = await updateService(id, safePatch);
      if (!updated) {
        res.status(404).json({ error: 'Service not found.' });
        return;
      }

      await logAdminAudit({
        actorUid: req.user!.uid,
        actorEmail: req.user!.email || '',
        action: 'update_service',
        entityType: 'service',
        entityId: id,
        ipAddress: req.ip,
        metadata: { fields: Object.keys(safePatch) },
      });

      res.json({ service: updated });
    } catch (error) {
      console.error('PATCH /api/admin/services/:id failed:', error);
      res.status(500).json({ error: 'Unable to update service.' });
    }
  });

  // Editable Automation Rules & Shop Settings
  app.get('/api/admin/settings', requireAdminAuth, async (_req, res) => {
    try {
      const config = await getAutomationConfig();
      res.json({ settings: config });
    } catch (error) {
      console.error('GET /api/admin/settings failed:', error);
      res.status(500).json({ error: 'Unable to load settings.' });
    }
  });

  app.put('/api/admin/settings', requireAdminAuth, async (req: AuthRequest, res) => {
    try {
      const b = req.body as Record<string, unknown>;
      const updated = await updateAutomationConfig({
        llWaitingDays:
          b.llWaitingDays !== undefined
            ? Math.min(365, Math.max(1, Math.round(Number(b.llWaitingDays) || 30)))
            : undefined,
        heavyVehicleYears:
          b.heavyVehicleYears !== undefined
            ? Math.min(10, Math.max(1, Math.round(Number(b.heavyVehicleYears) || 2)))
            : undefined,
        renewalReminderDays:
          b.renewalReminderDays !== undefined
            ? Math.min(180, Math.max(1, Math.round(Number(b.renewalReminderDays) || 30)))
            : undefined,
        drivingTestReminderDays:
          b.drivingTestReminderDays !== undefined
            ? Math.min(30, Math.max(1, Math.round(Number(b.drivingTestReminderDays) || 1)))
            : undefined,
        cronHourIst:
          b.cronHourIst !== undefined
            ? Math.min(23, Math.max(0, Math.round(Number(b.cronHourIst) || 9)))
            : undefined,
        shopName: b.shopName !== undefined ? sanitizeText(b.shopName, 120) : undefined,
        agentName: b.agentName !== undefined ? sanitizeText(b.agentName, 120) : undefined,
        phonePrimary: b.phonePrimary !== undefined ? sanitizeText(b.phonePrimary, 20) : undefined,
        phoneSecondary:
          b.phoneSecondary !== undefined ? sanitizeText(b.phoneSecondary, 20) : undefined,
        shopAddress: b.shopAddress !== undefined ? sanitizeText(b.shopAddress, 300) : undefined,
        websiteUrl: b.websiteUrl !== undefined ? sanitizeText(b.websiteUrl, 200) : undefined,
      });

      await logAdminAudit({
        actorUid: req.user!.uid,
        actorEmail: req.user!.email || '',
        action: 'update_settings',
        entityType: 'settings',
        entityId: 'automation_rules',
        ipAddress: req.ip,
      });

      res.json({ settings: updated });
    } catch (error) {
      console.error('PUT /api/admin/settings failed:', error);
      res.status(500).json({ error: 'Unable to update settings.' });
    }
  });

  // Scheduled Daily 9:00 AM IST Reminder Job (Asia/Kolkata)
  cron.schedule(
    '0 9 * * *',
    () => {
      runDailyRemindersJob()
        .then((summary) => {
          console.log('[Daily 9 AM IST Reminders]', summary);
        })
        .catch((err) => {
          console.error('[Daily 9 AM IST Reminders] Error:', err);
        });
    },
    { timezone: 'Asia/Kolkata' },
  );

  // Mount Vite middleware in dev, or serve dist/ in production
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });

    // HMR is disabled in preview; serve a lightweight /@vite/client shim that handles
    // dev CSS injection and hot-context stubs without opening a WebSocket connection.
    app.get('/@vite/client', (_req, res) => {
      res.type('application/javascript').send(`
const sheetsMap = new Map();
const linkSheetsMap = new Map();
if ("document" in globalThis) {
  document.querySelectorAll("style[data-vite-dev-id]").forEach((el) => {
    sheetsMap.set(el.getAttribute("data-vite-dev-id"), el);
  });
  document.querySelectorAll('link[rel="stylesheet"][data-vite-dev-id]').forEach((el) => {
    linkSheetsMap.set(el.getAttribute("data-vite-dev-id"), el);
  });
}
let lastInsertedStyle;
export function updateStyle(id, content) {
  if (linkSheetsMap.has(id)) return;
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement("style");
    style.setAttribute("type", "text/css");
    style.setAttribute("data-vite-dev-id", id);
    style.textContent = content;
    if (!lastInsertedStyle) {
      document.head.appendChild(style);
      setTimeout(() => { lastInsertedStyle = undefined; }, 0);
    } else {
      lastInsertedStyle.insertAdjacentElement("afterend", style);
    }
    lastInsertedStyle = style;
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
  sheetsMap.set(id, style);
}
export function removeStyle(id) {
  if (linkSheetsMap.has(id)) {
    document.querySelectorAll('link[rel="stylesheet"][data-vite-dev-id="' + CSS.escape(id) + '"]').forEach((el) => el.remove());
    linkSheetsMap.delete(id);
  }
  const style = sheetsMap.get(id);
  if (style) {
    document.head.removeChild(style);
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    decline() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url, queryToInject) {
  if (url[0] !== "." && url[0] !== "/") return url;
  const pathname = url.replace(/[?#].*$/, "");
  const { search, hash } = new URL(url, "http://vite.dev");
  return pathname + "?" + queryToInject + (search ? "&" + search.slice(1) : "") + (hash || "");
}
export class ErrorOverlay extends HTMLElement {}
`);
    });

    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    const indexHtmlPath = path.join(distPath, 'index.html');
    app.use(express.static(distPath, { index: false }));
    app.get('*', (req, res) => {
      try {
        const origin = resolvePublicOrigin(req);
        const verification = (process.env['GOOGLE_SITE_VERIFICATION'] || '')
          .trim()
          .replace(/[^a-zA-Z0-9_-]/g, '');
        let html = fs.readFileSync(indexHtmlPath, 'utf8');
        html = html.replace(
          /https:\/\/ais-pre-6po3fnwy5zoqsf6yxdvv7n-771605236675\.asia-southeast1\.run\.app/g,
          origin,
        );
        if (verification) {
          html = html.replace(
            '</head>',
            `  <meta name="google-site-verification" content="${verification}" />\n  </head>`,
          );
        }
        res.type('text/html').send(html);
      } catch {
        res.sendFile(indexHtmlPath);
      }
    });
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`Viraj Online Services server running on http://0.0.0.0:${PORT}`);
  });

  const gracefulShutdown = (signal: string) => {
    console.log(`Received ${signal}, shutting down cleanly...`);
    server.close(() => {
      closePool()
        .catch(() => {})
        .finally(() => process.exit(0));
    });
  };
  process.once('SIGTERM', () => gracefulShutdown('SIGTERM'));
  process.once('SIGINT', () => gracefulShutdown('SIGINT'));
}

startServer().catch((err) => {
  console.error('Server boot error:', err);
  process.exit(1);
});
