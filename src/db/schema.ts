import { relations } from 'drizzle-orm';
import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export interface ChecklistItem {
  id: string;
  labelMr: string;
  labelHi: string;
  labelEn: string;
  required: boolean;
}

export const users = pgTable(
  'users',
  {
    id: serial('id').primaryKey(),
    uid: text('uid').notNull().unique(),
    email: text('email').notNull(),
    name: text('name').notNull().default(''),
    role: text('role').notNull().default('admin'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('idx_users_email').on(table.email)],
);

export const services = pgTable('services', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  nameMr: text('name_mr').notNull(),
  nameHi: text('name_hi').notNull(),
  nameEn: text('name_en').notNull(),
  descMr: text('desc_mr').notNull(),
  descHi: text('desc_hi').notNull(),
  descEn: text('desc_en').notNull(),
  icon: text('icon').notNull().default('file-text'),
  accentColor: text('accent_color').notNull().default('blue'),
  estimatedFee: integer('estimated_fee').notNull().default(0),
  documentsChecklist: jsonb('documents_checklist').$type<ChecklistItem[]>().notNull(),
  vehicleOptions: jsonb('vehicle_options').$type<string[]>().notNull(),
  sortOrder: integer('sort_order').notNull().default(0),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const applications = pgTable(
  'applications',
  {
    id: serial('id').primaryKey(),
    trackingId: text('tracking_id').notNull().unique(),
    idempotencyKey: text('idempotency_key'),
    serviceId: integer('service_id')
      .references(() => services.id)
      .notNull(),
    serviceSlug: text('service_slug').notNull(),
    customerName: text('customer_name').notNull(),
    mobile: text('mobile').notNull(),
    language: text('language').notNull().default('mr'),
    dob: text('dob').notNull(),
    address: text('address').notNull(),
    vehicleType: text('vehicle_type').notNull(),
    aadhaarLast4: text('aadhaar_last4').notNull().default(''),
    consentAccepted: boolean('consent_accepted').notNull().default(true),
    consentTimestamp: timestamp('consent_timestamp').defaultNow().notNull(),
    source: text('source').notNull().default('online'),
    status: text('status').notNull().default('received'),
    notes: text('notes').notNull().default(''),
    llIssueDate: text('ll_issue_date'),
    drivingTestDate: text('driving_test_date'),
    drivingTestPassed: boolean('driving_test_passed').notNull().default(false),
    lmvLicenceDate: text('lmv_licence_date'),
    licenceExpiryDate: text('licence_expiry_date'),
    rcExpiryDate: text('rc_expiry_date'),
    fitnessExpiryDate: text('fitness_expiry_date'),
    insuranceExpiryDate: text('insurance_expiry_date'),
    totalFee: integer('total_fee').notNull().default(0),
    paidAmount: integer('paid_amount').notNull().default(0),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('idx_applications_mobile').on(table.mobile),
    index('idx_applications_status').on(table.status),
    index('idx_applications_service_id').on(table.serviceId),
    index('idx_applications_created_at').on(table.createdAt),
    index('idx_applications_idempotency_key').on(table.idempotencyKey),
    // Composite high-throughput indexes tuned for 1,000+ daily applications
    index('idx_applications_status_created').on(table.status, table.createdAt),
    index('idx_applications_service_created').on(table.serviceSlug, table.createdAt),
    index('idx_applications_mobile_service_created').on(
      table.mobile,
      table.serviceSlug,
      table.createdAt,
    ),
    index('idx_applications_ll_issue_date').on(table.llIssueDate),
    index('idx_applications_driving_test_date').on(table.drivingTestDate),
  ],
);

export const documents = pgTable(
  'documents',
  {
    id: serial('id').primaryKey(),
    applicationId: integer('application_id')
      .references(() => applications.id, { onDelete: 'cascade' })
      .notNull(),
    docType: text('doc_type').notNull(),
    originalName: text('original_name').notNull(),
    storedFileName: text('stored_file_name').notNull(),
    mimeType: text('mime_type').notNull(),
    sizeBytes: integer('size_bytes').notNull(),
    uploadedAt: timestamp('uploaded_at').defaultNow().notNull(),
  },
  (table) => [index('idx_documents_application_id').on(table.applicationId)],
);

export const payments = pgTable(
  'payments',
  {
    id: serial('id').primaryKey(),
    receiptNo: text('receipt_no').notNull().unique(),
    applicationId: integer('application_id')
      .references(() => applications.id, { onDelete: 'cascade' })
      .notNull(),
    amount: integer('amount').notNull(),
    mode: text('mode').notNull().default('cash'),
    referenceNo: text('reference_no').notNull().default(''),
    remarks: text('remarks').notNull().default(''),
    receivedBy: text('received_by').notNull().default('Ganesh Kamble'),
    receivedAt: timestamp('received_at').defaultNow().notNull(),
  },
  (table) => [
    index('idx_payments_application_id').on(table.applicationId),
    index('idx_payments_received_at').on(table.receivedAt),
  ],
);

export const reminderLogs = pgTable(
  'reminder_logs',
  {
    id: serial('id').primaryKey(),
    applicationId: integer('application_id')
      .references(() => applications.id, { onDelete: 'cascade' })
      .notNull(),
    ruleType: text('rule_type').notNull(),
    dueDate: text('due_date').notNull(),
    channel: text('channel').notNull().default('whatsapp'),
    language: text('language').notNull().default('mr'),
    messageText: text('message_text').notNull(),
    status: text('status').notNull().default('pending'),
    sentAt: timestamp('sent_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    index('idx_reminder_logs_lookup').on(table.applicationId, table.ruleType, table.dueDate),
    index('idx_reminder_logs_status').on(table.status),
    index('idx_reminder_logs_created_at').on(table.createdAt),
  ],
);

export const auditLogs = pgTable(
  'audit_logs',
  {
    id: serial('id').primaryKey(),
    actorUid: text('actor_uid').notNull(),
    actorEmail: text('actor_email').notNull(),
    action: text('action').notNull(),
    entityType: text('entity_type').notNull(),
    entityId: text('entity_id').notNull().default(''),
    ipAddress: text('ip_address').notNull().default(''),
    metadata: jsonb('metadata').$type<Record<string, unknown>>().notNull().default({}),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    index('idx_audit_logs_created_at').on(table.createdAt),
    index('idx_audit_logs_actor_action').on(table.actorUid, table.action),
  ],
);

export const appSettings = pgTable('app_settings', {
  key: text('key').primaryKey(),
  llWaitingDays: integer('ll_waiting_days').notNull().default(30),
  heavyVehicleYears: integer('heavy_vehicle_years').notNull().default(2),
  renewalReminderDays: integer('renewal_reminder_days').notNull().default(30),
  drivingTestReminderDays: integer('driving_test_reminder_days').notNull().default(1),
  cronHourIst: integer('cron_hour_ist').notNull().default(9),
  shopName: text('shop_name').notNull().default('Viraj Online Services'),
  agentName: text('agent_name').notNull().default('Ganesh Kamble'),
  phonePrimary: text('phone_primary').notNull().default('9309177810'),
  phoneSecondary: text('phone_secondary').notNull().default('7775077050'),
  shopAddress: text('shop_address')
    .notNull()
    .default('New RTO Office, in front of Gate No. 1, Vijapur Road, Solapur'),
  websiteUrl: text('website_url').notNull().default(''),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const servicesRelations = relations(services, ({ many }) => ({
  applications: many(applications),
}));

export const applicationsRelations = relations(applications, ({ one, many }) => ({
  service: one(services, {
    fields: [applications.serviceId],
    references: [services.id],
  }),
  documents: many(documents),
  payments: many(payments),
  reminderLogs: many(reminderLogs),
}));

export const documentsRelations = relations(documents, ({ one }) => ({
  application: one(applications, {
    fields: [documents.applicationId],
    references: [applications.id],
  }),
}));

export const paymentsRelations = relations(payments, ({ one }) => ({
  application: one(applications, {
    fields: [payments.applicationId],
    references: [applications.id],
  }),
}));

export const reminderLogsRelations = relations(reminderLogs, ({ one }) => ({
  application: one(applications, {
    fields: [reminderLogs.applicationId],
    references: [applications.id],
  }),
}));
