import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_SHOP_CONFIG,
  addDaysIso,
  addYearsIso,
  buildLocalizedMessage,
  buildWhatsAppDeepLink,
  computeDueReminders,
  extractAadhaarLast4,
  formatMaskedAadhaar,
  formatMaskedMobile,
  generateReceiptNo,
  generateTrackingId,
  validateIndianMobile,
} from './rtoLogic';

test('extractAadhaarLast4 strips full Aadhaar to last 4 digits only', () => {
  assert.equal(extractAadhaarLast4('1234 5678 9012'), '9012');
  assert.equal(extractAadhaarLast4('987654321098'), '1098');
  assert.equal(extractAadhaarLast4('4321'), '4321');
  assert.equal(formatMaskedAadhaar('1234 5678 9012'), 'XXXX-XXXX-9012');
  assert.equal(formatMaskedAadhaar(''), '—');
});

test('mobile validation and masking work for Indian 10-digit numbers', () => {
  assert.equal(validateIndianMobile('9309177810'), true);
  assert.equal(validateIndianMobile('7775077050'), true);
  assert.equal(validateIndianMobile('1234567890'), false);
  assert.equal(validateIndianMobile('93091778'), false);
  assert.equal(formatMaskedMobile('9309177810'), '******7810');
});

test('tracking ID and receipt number formatting', () => {
  assert.equal(generateTrackingId(2026, 1), 'VOS-2026-0001');
  assert.equal(generateTrackingId(2026, 1042), 'VOS-2026-1042');
  assert.equal(generateReceiptNo(2026, 7), 'RCP-2026-0007');
});

test('calendar date arithmetic handles 30-day and 2-year rules accurately', () => {
  assert.equal(addDaysIso('2026-11-11', 30), '2026-12-11');
  assert.equal(addYearsIso('2024-12-11', 2), '2026-12-11');
});

test('Learning Licence 30-day reminder triggers with exact English copy and footer', () => {
  const reminders = computeDueReminders(
    {
      id: 1,
      trackingId: 'VOS-2026-1001',
      customerName: 'Suresh Patil',
      mobile: '9823011223',
      language: 'en',
      serviceSlug: 'learning-licence',
      status: 'waiting',
      vehicleType: 'LMV + MCWG',
      llIssueDate: '2026-11-11',
    },
    DEFAULT_SHOP_CONFIG,
    '2026-12-11',
  );

  assert.equal(reminders.length, 1);
  assert.equal(reminders[0].ruleType, 'll_30_days');
  assert.ok(
    reminders[0].messageText.includes(
      'Your 30 days are complete. Please visit Viraj Online Services, near New RTO Office, Vijapur Road, Solapur for step 2 (driving licence test). Call 9309177810.',
    ),
  );
  assert.ok(reminders[0].messageText.includes('Website & App:'));
  assert.ok(reminders[0].whatsappUrl.startsWith('https://wa.me/919823011223?text='));
});

test('Editable rule settings change LL waiting days and Heavy Vehicle years', () => {
  const customCfg = { ...DEFAULT_SHOP_CONFIG, llWaitingDays: 45, heavyVehicleYears: 1 };

  // At 30 days, custom 45-day rule should NOT fire yet
  const notYet = computeDueReminders(
    {
      id: 2,
      trackingId: 'VOS-2026-1002',
      customerName: 'Ramesh Shinde',
      mobile: '9823011224',
      language: 'mr',
      serviceSlug: 'learning-licence',
      status: 'waiting',
      vehicleType: 'MCWG',
      llIssueDate: '2026-11-11',
    },
    customCfg,
    '2026-12-11',
  );
  assert.equal(notYet.length, 0);

  // At 1 year, custom 1-year heavy vehicle rule SHOULD fire
  const heavyDue = computeDueReminders(
    {
      id: 3,
      trackingId: 'VOS-2026-1003',
      customerName: 'Vikas Jadhav',
      mobile: '9823011225',
      language: 'hi',
      serviceSlug: 'heavy-vehicle-licence',
      status: 'waiting',
      vehicleType: 'Truck / Eicher',
      lmvLicenceDate: '2025-12-10',
    },
    customCfg,
    '2026-12-11',
  );
  assert.equal(heavyDue.length, 1);
  assert.equal(heavyDue[0].ruleType, 'heavy_2_years');
  assert.ok(heavyDue[0].messageText.includes('हेवी व्हीकल लाइसेंस'));
});

test('Driving test 1-day reminder, pass collect, and 30-day renewals compute correctly', () => {
  const reminders = computeDueReminders(
    {
      id: 4,
      trackingId: 'VOS-2026-1004',
      customerName: 'Prakash More',
      mobile: '9823011226',
      language: 'mr',
      serviceSlug: 'driving-licence',
      status: 'visit_office',
      vehicleType: 'Pickup / Tempo',
      drivingTestDate: '2026-12-12',
      drivingTestPassed: false,
      licenceExpiryDate: '2027-01-05',
      rcExpiryDate: '2027-01-08',
      fitnessExpiryDate: '2027-01-09',
      insuranceExpiryDate: '2026-12-20',
    },
    DEFAULT_SHOP_CONFIG,
    '2026-12-11',
  );

  const types = reminders.map((r) => r.ruleType).sort();
  assert.deepEqual(types, [
    'dl_test_1_day',
    'fitness_renewal',
    'insurance_renewal',
    'licence_renewal',
    'rc_renewal',
  ]);
});

test('Already sent reminder keys are skipped', () => {
  const sent = new Set(['1:ll_30_days:2026-12-11']);
  const reminders = computeDueReminders(
    {
      id: 1,
      trackingId: 'VOS-2026-1001',
      customerName: 'Suresh Patil',
      mobile: '9823011223',
      language: 'en',
      serviceSlug: 'learning-licence',
      status: 'waiting',
      vehicleType: 'LMV',
      llIssueDate: '2026-11-11',
    },
    DEFAULT_SHOP_CONFIG,
    '2026-12-11',
    sent,
  );
  assert.equal(reminders.length, 0);
});

test('WhatsApp deep link encodes message and normalizes phone number', () => {
  const msg = buildLocalizedMessage(
    'on_submit',
    'en',
    { customerName: 'Amit', trackingId: 'VOS-2026-1010' },
    DEFAULT_SHOP_CONFIG,
  );
  const url = buildWhatsAppDeepLink('+91 93091 77810', msg);
  assert.ok(url.startsWith('https://wa.me/919309177810?text='));
});
