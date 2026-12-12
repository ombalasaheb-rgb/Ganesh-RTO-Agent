import type {
  ApplicationStatus,
  AutomationRulesConfig,
  ComputedReminder,
  Language,
  ReminderRuleType,
} from '../shared/rtoLogic.ts';

export interface ChecklistItem {
  id: string;
  labelMr: string;
  labelHi: string;
  labelEn: string;
  required: boolean;
}

export interface RtoService {
  id: number;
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
  sortOrder: number;
  isActive: boolean;
}

export interface ShopPublicConfig {
  shopName: string;
  agentName: string;
  phonePrimary: string;
  phoneSecondary: string;
  shopAddress: string;
  websiteUrl: string;
  llWaitingDays: number;
  heavyVehicleYears: number;
}

export interface PublicTrackItem {
  trackingId: string;
  customerName: string;
  mobileMasked: string;
  aadhaarMasked: string;
  vehicleType: string;
  status: ApplicationStatus;
  language: Language;
  totalFee: number;
  paidAmount: number;
  llIssueDate: string | null;
  drivingTestDate: string | null;
  drivingTestPassed: boolean;
  createdAt: string;
  updatedAt: string;
  service: {
    slug: string;
    nameMr: string;
    nameHi: string;
    nameEn: string;
  };
  llWaitingDays: number;
}

export interface AdminApplicationSummary {
  id: number;
  trackingId: string;
  serviceId: number;
  serviceSlug: string;
  serviceNameEn: string;
  serviceNameMr: string;
  customerName: string;
  mobile: string;
  language: Language;
  dob: string;
  address: string;
  vehicleType: string;
  aadhaarLast4: string;
  aadhaarMasked: string;
  source: 'online' | 'walkin';
  status: ApplicationStatus;
  notes: string;
  llIssueDate: string | null;
  drivingTestDate: string | null;
  drivingTestPassed: boolean;
  lmvLicenceDate: string | null;
  licenceExpiryDate: string | null;
  rcExpiryDate: string | null;
  fitnessExpiryDate: string | null;
  insuranceExpiryDate: string | null;
  totalFee: number;
  paidAmount: number;
  createdAt: string;
  updatedAt: string;
}

export interface AdminDocument {
  id: number;
  applicationId: number;
  docType: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  uploadedAt: string;
}

export interface AdminPayment {
  id: number;
  receiptNo: string;
  applicationId: number;
  amount: number;
  mode: string;
  referenceNo: string;
  remarks: string;
  receivedBy: string;
  receivedAt: string;
}

export interface AdminReminderLog {
  id: number;
  applicationId: number;
  ruleType: ReminderRuleType;
  dueDate: string;
  channel: string;
  language: Language;
  messageText: string;
  status: string;
  sentAt: string | null;
  createdAt: string;
}

export interface AdminApplicationDetail {
  application: AdminApplicationSummary;
  service: RtoService;
  documents: AdminDocument[];
  payments: AdminPayment[];
  reminderLogs: AdminReminderLog[];
}

export interface AdminPaginationMeta {
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface AdminDashboardResponse {
  summary: {
    totalApplications: number;
    newToday: number;
    dueRemindersCount: number;
    totalFees: number;
    totalCollected: number;
    pendingFees: number;
    statusCounts: Record<string, number>;
  };
  dueReminders: ComputedReminder[];
  todayIso: string;
  applications: AdminApplicationSummary[];
  pagination?: AdminPaginationMeta;
  services: RtoService[];
  settings: AutomationRulesConfig;
  messaging: {
    whatsappConfigured: boolean;
    smsConfigured: boolean;
    smsProvider: string;
  };
}
