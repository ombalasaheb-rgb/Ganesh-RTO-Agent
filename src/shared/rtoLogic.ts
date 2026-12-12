export type Language = 'mr' | 'hi' | 'en';

export const STATUS_FLOW = [
  'received',
  'documents_checked',
  'applied',
  'waiting',
  'visit_office',
  'completed',
] as const;

export type ApplicationStatus = (typeof STATUS_FLOW)[number];

export type ReminderRuleType =
  | 'on_submit'
  | 'll_30_days'
  | 'dl_test_1_day'
  | 'dl_pass_collect'
  | 'heavy_2_years'
  | 'licence_renewal'
  | 'rc_renewal'
  | 'fitness_renewal'
  | 'insurance_renewal';

export interface AutomationRulesConfig {
  llWaitingDays: number;
  heavyVehicleYears: number;
  renewalReminderDays: number;
  drivingTestReminderDays: number;
  cronHourIst: number;
  shopName: string;
  agentName: string;
  phonePrimary: string;
  phoneSecondary: string;
  shopAddress: string;
  websiteUrl: string;
}

export const DEFAULT_SHOP_CONFIG: AutomationRulesConfig = {
  llWaitingDays: 30,
  heavyVehicleYears: 2,
  renewalReminderDays: 30,
  drivingTestReminderDays: 1,
  cronHourIst: 9,
  shopName: 'Viraj Online Services',
  agentName: 'Ganesh Kamble',
  phonePrimary: '9309177810',
  phoneSecondary: '7775077050',
  shopAddress: 'New RTO Office, in front of Gate No. 1, Vijapur Road, Solapur',
  websiteUrl: 'https://virajonlineservices.in',
};

export interface ReminderCandidateApplication {
  id: number;
  trackingId: string;
  customerName: string;
  mobile: string;
  language: Language;
  serviceSlug: string;
  status: ApplicationStatus;
  vehicleType: string;
  llIssueDate?: string | null;
  drivingTestDate?: string | null;
  drivingTestPassed?: boolean;
  lmvLicenceDate?: string | null;
  licenceExpiryDate?: string | null;
  rcExpiryDate?: string | null;
  fitnessExpiryDate?: string | null;
  insuranceExpiryDate?: string | null;
}

export interface ComputedReminder {
  applicationId: number;
  trackingId: string;
  customerName: string;
  mobile: string;
  language: Language;
  ruleType: ReminderRuleType;
  dueDate: string;
  messageText: string;
  whatsappUrl: string;
}

/**
 * Extracts ONLY the last 4 digits of an Aadhaar number.
 * Never returns or persists the first 8 digits.
 */
export function extractAadhaarLast4(input: string): string {
  const digits = (input || '').replace(/\D/g, '');
  if (digits.length === 0) return '';
  if (digits.length <= 4) return digits;
  return digits.slice(-4);
}

/**
 * Formats last-4 Aadhaar digits for safe masked display.
 */
export function formatMaskedAadhaar(last4: string | null | undefined): string {
  const clean = extractAadhaarLast4(last4 || '');
  if (clean.length !== 4) return '—';
  return `XXXX-XXXX-${clean}`;
}

/**
 * Masks a 10-digit mobile number for public status view.
 */
export function formatMaskedMobile(mobile: string): string {
  const digits = (mobile || '').replace(/\D/g, '');
  if (digits.length < 4) return '****';
  return `******${digits.slice(-4)}`;
}

/**
 * Validates a 10-digit Indian mobile number (starts with 6-9).
 */
export function validateIndianMobile(mobile: string): boolean {
  const digits = (mobile || '').replace(/\D/g, '');
  return /^[6-9]\d{9}$/.test(digits);
}

export function normalizeMobile(mobile: string): string {
  const digits = (mobile || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  return digits.slice(-10);
}

export function generateTrackingId(year: number, sequenceNumber: number): string {
  const padded = String(sequenceNumber).padStart(4, '0');
  return `VOS-${year}-${padded}`;
}

export function generateReceiptNo(year: number, sequenceNumber: number): string {
  const padded = String(sequenceNumber).padStart(4, '0');
  return `RCP-${year}-${padded}`;
}

export function isValidIsoDate(value: string | null | undefined): value is string {
  if (!value) return false;
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

export function parseIsoDateUtc(isoDate: string): Date {
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function formatIsoDateUtc(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysIso(isoDate: string, days: number): string {
  const dt = parseIsoDateUtc(isoDate);
  dt.setUTCDate(dt.getUTCDate() + days);
  return formatIsoDateUtc(dt);
}

export function addYearsIso(isoDate: string, years: number): string {
  const dt = parseIsoDateUtc(isoDate);
  dt.setUTCFullYear(dt.getUTCFullYear() + years);
  return formatIsoDateUtc(dt);
}

export function getTodayIstIso(now: Date = new Date()): string {
  const istMs = now.getTime() + 5.5 * 60 * 60 * 1000;
  return formatIsoDateUtc(new Date(istMs));
}

export function getMessageFooter(lang: Language, cfg: AutomationRulesConfig): string {
  const link = cfg.websiteUrl || 'https://virajonlineservices.in';
  if (lang === 'mr') {
    return `\n\n${cfg.shopName} (${cfg.agentName})\nपत्ता: नवीन आरटीओ ऑफिस, गेट नं. १ समोर, विजापूर रोड, सोलापूर\nफोन / WhatsApp: ${cfg.phonePrimary} / ${cfg.phoneSecondary}\nवेबसाईट व अ‍ॅप: ${link}`;
  }
  if (lang === 'hi') {
    return `\n\n${cfg.shopName} (${cfg.agentName})\nपता: नया आरटीओ ऑफिस, गेट नं. 1 के सामने, विजापुर रोड, सोलापुर\nफोन / WhatsApp: ${cfg.phonePrimary} / ${cfg.phoneSecondary}\nवेबसाइट व ऐप: ${link}`;
  }
  return `\n\n${cfg.shopName} (${cfg.agentName})\nAddress: ${cfg.shopAddress}\nCall / WhatsApp: ${cfg.phonePrimary} / ${cfg.phoneSecondary}\nWebsite & App: ${link}`;
}

export function buildLocalizedMessage(
  ruleType: ReminderRuleType,
  lang: Language,
  ctx: {
    customerName: string;
    trackingId: string;
    drivingTestDate?: string | null;
    expiryDate?: string | null;
    serviceName?: string;
  },
  cfg: AutomationRulesConfig,
): string {
  const footer = getMessageFooter(lang, cfg);
  const name = ctx.customerName;
  const tid = ctx.trackingId;
  const llDays = cfg.llWaitingDays;
  const hvYears = cfg.heavyVehicleYears;

  let body = '';

  switch (ruleType) {
    case 'on_submit':
      if (lang === 'mr') {
        body = `नमस्कार ${name}, विराज ऑनलाईन सर्व्हिसेस मध्ये तुमचा अर्ज स्वीकारला आहे. तुमचा ट्रॅकिंग नंबर: ${tid}. अर्जाची स्थिती पाहण्यासाठी खालील लिंक वापरा.`;
      } else if (lang === 'hi') {
        body = `नमस्ते ${name}, विराज ऑनलाइन सर्विसेज में आपका आवेदन प्राप्त हुआ है। आपका ट्रैकिंग नंबर: ${tid}। स्टेटस देखने के लिए नीचे दिए लिंक का उपयोग करें।`;
      } else {
        body = `Thank you ${name}! Your RTO application is received at ${cfg.shopName}. Your Tracking ID is ${tid}. Use the link below to check live status.`;
      }
      break;

    case 'll_30_days':
      if (lang === 'mr') {
        body = `नमस्कार ${name}, तुमचे लर्निंग लायसन्सचे ${llDays} दिवस पूर्ण झाले आहेत. कृपया दुसऱ्या टप्प्यासाठी (पक्के ड्रायव्हिंग लायसन्स टेस्ट) विराज ऑनलाईन सर्व्हिसेस, नवीन आरटीओ ऑफिस समोर, विजापूर रोड, सोलापूर येथे भेट द्या. कॉल करा: ${cfg.phonePrimary}.`;
      } else if (lang === 'hi') {
        body = `नमस्ते ${name}, आपके लर्निंग लाइसेंस के ${llDays} दिन पूरे हो गए हैं। कृपया स्टेप 2 (पक्का ड्राइविंग लाइसेंस टेस्ट) के लिए विराज ऑनलाइन सर्विसेज, नए आरटीओ ऑफिस के सामने, विजापुर रोड, सोलापुर पर आएं। कॉल करें: ${cfg.phonePrimary}।`;
      } else {
        body = `Your ${llDays} days are complete. Please visit ${cfg.shopName}, near New RTO Office, Vijapur Road, Solapur for step 2 (driving licence test). Call ${cfg.phonePrimary}.`;
      }
      break;

    case 'dl_test_1_day':
      if (lang === 'mr') {
        body = `नमस्कार ${name}, उद्या (${ctx.drivingTestDate || ''}) तुमची पक्क्या ड्रायव्हिंग लायसन्सची टेस्ट आहे. कृपया मूळ कागदपत्रे व लर्निंग लायसन्स घेऊन वेळेत विराज ऑनलाईन सर्व्हिसेस येथे या. ट्रॅकिंग नंबर: ${tid}.`;
      } else if (lang === 'hi') {
        body = `नमस्ते ${name}, कल (${ctx.drivingTestDate || ''}) आपका पक्का ड्राइविंग लाइसेंस टेस्ट है। कृपया मूल दस्तावेज और लर्निंग लाइसेंस लेकर समय पर विराज ऑनलाइन सर्विसेज आएं। ट्रैकिंग नंबर: ${tid}।`;
      } else {
        body = `Reminder for ${name}: Your Driving Licence test is tomorrow (${ctx.drivingTestDate || ''}). Please bring your original documents and Learning Licence to ${cfg.shopName}. Tracking ID: ${tid}.`;
      }
      break;

    case 'dl_pass_collect':
      if (lang === 'mr') {
        body = `अभिनंदन ${name}! तुम्ही ड्रायव्हिंग टेस्ट पास झाला आहात. कृपया तुमचे पक्के ड्रायव्हिंग लायसन्स घेण्यासाठी विराज ऑनलाईन सर्व्हिसेस येथे भेट द्या. ट्रॅकिंग नंबर: ${tid}.`;
      } else if (lang === 'hi') {
        body = `बधाई हो ${name}! आपने ड्राइविंग टेस्ट पास कर लिया है। कृपया अपना पक्का ड्राइविंग लाइसेंस लेने के लिए विराज ऑनलाइन सर्विसेज पर आएं। ट्रैकिंग नंबर: ${tid}।`;
      } else {
        body = `Congratulations ${name}! You have passed your driving test. Please visit ${cfg.shopName} to collect your Driving Licence. Tracking ID: ${tid}.`;
      }
      break;

    case 'heavy_2_years':
      if (lang === 'mr') {
        body = `नमस्कार ${name}, तुमच्या हलक्या वाहन लायसन्सला ${hvYears} वर्षे पूर्ण झाली आहेत. आता तुम्ही हेवी वाहन लायसन्स (ट्रक, पिकअप, टेम्पो, आयशर) साठी पात्र आहात. अर्जासाठी विराज ऑनलाईन सर्व्हिसेस येथे भेट द्या.`;
      } else if (lang === 'hi') {
        body = `नमस्ते ${name}, आपके लाइट व्हीकल लाइसेंस को ${hvYears} साल पूरे हो गए हैं। अब आप हेवी व्हीकल लाइसेंस (ट्रक, पिकअप, टेम्पो, आयशर) के लिए पात्र हैं। आवेदन के लिए विराज ऑनलाइन सर्विसेज पर आएं।`;
      } else {
        body = `Hello ${name}, ${hvYears} years are complete since your light-vehicle licence date. You are now eligible for Heavy Vehicle Licence (Truck, Pickup, Tempo, Eicher). Please visit ${cfg.shopName} to apply.`;
      }
      break;

    case 'licence_renewal':
      if (lang === 'mr') {
        body = `नमस्कार ${name}, तुमचे ड्रायव्हिंग लायसन्स ${ctx.expiryDate || ''} रोजी संपत आहे. दंड टाळण्यासाठी कृपया आजच नूतनीकरणासाठी विराज ऑनलाईन सर्व्हिसेस येथे भेट द्या.`;
      } else if (lang === 'hi') {
        body = `नमस्ते ${name}, आपका ड्राइविंग लाइसेंस ${ctx.expiryDate || ''} को समाप्त हो रहा है। जुर्माने से बचने के लिए आज ही रिन्यूअल हेतु विराज ऑनलाइन सर्विसेज पर आएं।`;
      } else {
        body = `Reminder for ${name}: Your Driving Licence expires on ${ctx.expiryDate || ''}. Please visit ${cfg.shopName} soon for renewal.`;
      }
      break;

    case 'rc_renewal':
      if (lang === 'mr') {
        body = `नमस्कार ${name}, तुमच्या वाहनाची आरसी (RC) ${ctx.expiryDate || ''} रोजी संपत आहे. कृपया नूतनीकरणासाठी विराज ऑनलाईन सर्व्हिसेस येथे भेट द्या.`;
      } else if (lang === 'hi') {
        body = `नमस्ते ${name}, आपके वाहन की आरसी (RC) ${ctx.expiryDate || ''} को समाप्त हो रही है। कृपया रिन्यूअल के लिए विराज ऑनलाइन सर्विसेज पर आएं।`;
      } else {
        body = `Reminder for ${name}: Your Vehicle RC expires on ${ctx.expiryDate || ''}. Please visit ${cfg.shopName} for RC renewal.`;
      }
      break;

    case 'fitness_renewal':
      if (lang === 'mr') {
        body = `नमस्कार ${name}, तुमच्या वाहनाचे फिटनेस सर्टिफिकेट ${ctx.expiryDate || ''} रोजी संपत आहे. वेळेत नूतनीकरणासाठी विराज ऑनलाईन सर्व्हिसेस येथे संपर्क साधा.`;
      } else if (lang === 'hi') {
        body = `नमस्ते ${name}, आपके वाहन का फिटनेस सर्टिफिकेट ${ctx.expiryDate || ''} को समाप्त हो रहा है। समय पर रिन्यूअल के लिए विराज ऑनलाइन सर्विसेज से संपर्क करें।`;
      } else {
        body = `Reminder for ${name}: Your Vehicle Fitness Certificate expires on ${ctx.expiryDate || ''}. Please visit ${cfg.shopName} for renewal.`;
      }
      break;

    case 'insurance_renewal':
      if (lang === 'mr') {
        body = `नमस्कार ${name}, तुमच्या वाहनाचा इन्शुरन्स ${ctx.expiryDate || ''} रोजी संपत आहे. दंड टाळण्यासाठी आजच विराज ऑनलाईन सर्व्हिसेस येथे इन्शुरन्स रिन्यू करा.`;
      } else if (lang === 'hi') {
        body = `नमस्ते ${name}, आपके वाहन का इंश्योरेंस ${ctx.expiryDate || ''} को समाप्त हो रहा है। चालान से बचने के लिए आज ही विराज ऑनलाइन सर्विसेज से रिन्यू कराएं।`;
      } else {
        body = `Reminder for ${name}: Your Vehicle Insurance expires on ${ctx.expiryDate || ''}. Please visit ${cfg.shopName} to renew without penalty.`;
      }
      break;
  }

  return `${body}${footer}`;
}

export function buildWhatsAppDeepLink(mobile: string, messageText: string): string {
  const clean = normalizeMobile(mobile);
  const encoded = encodeURIComponent(messageText);
  return `https://wa.me/91${clean}?text=${encoded}`;
}

/**
 * Computes all automatic reminders currently due for an application as of `todayIso` (YYYY-MM-DD).
 * Excludes rules already logged as sent (passed via `sentRuleKeys`, formatted as `${applicationId}:${ruleType}:${dueDate}`).
 */
export function computeDueReminders(
  app: ReminderCandidateApplication,
  cfg: AutomationRulesConfig,
  todayIso: string,
  sentRuleKeys: Set<string> = new Set(),
): ComputedReminder[] {
  const results: ComputedReminder[] = [];
  const lang: Language = app.language === 'hi' || app.language === 'en' ? app.language : 'mr';

  const maybePush = (
    ruleType: ReminderRuleType,
    dueDate: string,
    extra: { drivingTestDate?: string | null; expiryDate?: string | null } = {},
  ) => {
    const key = `${app.id}:${ruleType}:${dueDate}`;
    if (sentRuleKeys.has(key)) return;
    const messageText = buildLocalizedMessage(
      ruleType,
      lang,
      {
        customerName: app.customerName,
        trackingId: app.trackingId,
        drivingTestDate: extra.drivingTestDate,
        expiryDate: extra.expiryDate,
      },
      cfg,
    );
    results.push({
      applicationId: app.id,
      trackingId: app.trackingId,
      customerName: app.customerName,
      mobile: app.mobile,
      language: lang,
      ruleType,
      dueDate,
      messageText,
      whatsappUrl: buildWhatsAppDeepLink(app.mobile, messageText),
    });
  };

  // 1. Learning Licence 30-day completion rule
  if (isValidIsoDate(app.llIssueDate) && app.status !== 'completed') {
    const due = addDaysIso(app.llIssueDate, cfg.llWaitingDays);
    if (todayIso >= due) {
      maybePush('ll_30_days', due);
    }
  }

  // 2. Driving test reminder (1 day before test)
  if (isValidIsoDate(app.drivingTestDate) && !app.drivingTestPassed) {
    const due = addDaysIso(app.drivingTestDate, -cfg.drivingTestReminderDays);
    if (todayIso >= due && todayIso <= app.drivingTestDate) {
      maybePush('dl_test_1_day', due, { drivingTestDate: app.drivingTestDate });
    }
  }

  // 3. Driving test passed -> collect licence
  if (app.drivingTestPassed && app.status !== 'completed') {
    maybePush('dl_pass_collect', todayIso);
  }

  // 4. Heavy vehicle eligibility (2 years after LMV licence date)
  if (isValidIsoDate(app.lmvLicenceDate)) {
    const due = addYearsIso(app.lmvLicenceDate, cfg.heavyVehicleYears);
    if (todayIso >= due) {
      maybePush('heavy_2_years', due);
    }
  }

  // 5. Renewal reminders (30 days before expiry of Licence, RC, Fitness, Insurance)
  const renewals: Array<{
    rule: ReminderRuleType;
    date?: string | null;
  }> = [
    { rule: 'licence_renewal', date: app.licenceExpiryDate },
    { rule: 'rc_renewal', date: app.rcExpiryDate },
    { rule: 'fitness_renewal', date: app.fitnessExpiryDate },
    { rule: 'insurance_renewal', date: app.insuranceExpiryDate },
  ];

  for (const item of renewals) {
    if (isValidIsoDate(item.date)) {
      const due = addDaysIso(item.date, -cfg.renewalReminderDays);
      if (todayIso >= due && todayIso <= item.date) {
        maybePush(item.rule, due, { expiryDate: item.date });
      }
    }
  }

  return results;
}
