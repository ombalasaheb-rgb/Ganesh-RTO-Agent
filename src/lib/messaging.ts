import { normalizeMobile } from '../shared/rtoLogic.ts';

export interface DispatchResult {
  whatsappSent: boolean;
  smsSent: boolean;
  mode: 'api' | 'manual_link';
  details: string;
}

export function getMessagingGatewayStatus() {
  const whatsappConfigured = Boolean(
    process.env['WHATSAPP_PHONE_NUMBER_ID'] && process.env['WHATSAPP_API_TOKEN'],
  );
  const smsProvider = (process.env['SMS_PROVIDER'] || '').toLowerCase();
  const smsConfigured =
    (smsProvider === 'msg91' && Boolean(process.env['MSG91_AUTH_KEY'])) ||
    (smsProvider === 'fast2sms' && Boolean(process.env['FAST2SMS_API_KEY']));
  return {
    whatsappConfigured,
    smsConfigured,
    smsProvider: smsConfigured ? smsProvider : 'none',
  };
}

export async function dispatchCustomerMessage(
  mobile: string,
  messageText: string,
): Promise<DispatchResult> {
  const clean10 = normalizeMobile(mobile);
  let whatsappSent = false;
  let smsSent = false;
  const notes: string[] = [];

  // 1. WhatsApp Business Cloud API (Meta)
  const waBase = process.env['WHATSAPP_API_URL'] || 'https://graph.facebook.com/v20.0';
  const waPhoneId = process.env['WHATSAPP_PHONE_NUMBER_ID'];
  const waToken = process.env['WHATSAPP_API_TOKEN'];

  if (waPhoneId && waToken) {
    try {
      const resp = await fetch(`${waBase}/${encodeURIComponent(waPhoneId)}/messages`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${waToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to: `91${clean10}`,
          type: 'text',
          text: { body: messageText },
        }),
      });
      if (resp.ok) {
        whatsappSent = true;
        notes.push('WhatsApp API delivered');
      } else {
        notes.push(`WhatsApp API HTTP ${resp.status}`);
      }
    } catch (err) {
      console.error('WhatsApp API dispatch failed:', err);
      notes.push('WhatsApp API error');
    }
  }

  // 2. SMS Gateway (Fast2SMS or MSG91)
  const smsProvider = (process.env['SMS_PROVIDER'] || '').toLowerCase();
  if (smsProvider === 'fast2sms' && process.env['FAST2SMS_API_KEY']) {
    try {
      const resp = await fetch('https://www.fast2sms.com/dev/bulkV2', {
        method: 'POST',
        headers: {
          authorization: process.env['FAST2SMS_API_KEY'],
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          route: 'q',
          message: messageText,
          language: 'unicode',
          numbers: clean10,
        }),
      });
      if (resp.ok) {
        smsSent = true;
        notes.push('Fast2SMS delivered');
      } else {
        notes.push(`Fast2SMS HTTP ${resp.status}`);
      }
    } catch (err) {
      console.error('Fast2SMS dispatch failed:', err);
      notes.push('Fast2SMS error');
    }
  } else if (smsProvider === 'msg91' && process.env['MSG91_AUTH_KEY']) {
    try {
      const resp = await fetch('https://control.msg91.com/api/v5/flow/', {
        method: 'POST',
        headers: {
          authkey: process.env['MSG91_AUTH_KEY'],
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          template_id: process.env['MSG91_TEMPLATE_ID'] || '',
          sender: process.env['MSG91_SENDER_ID'] || 'VIRAJR',
          short_url: '0',
          mobiles: `91${clean10}`,
          message: messageText,
        }),
      });
      if (resp.ok) {
        smsSent = true;
        notes.push('MSG91 delivered');
      } else {
        notes.push(`MSG91 HTTP ${resp.status}`);
      }
    } catch (err) {
      console.error('MSG91 dispatch failed:', err);
      notes.push('MSG91 error');
    }
  }

  return {
    whatsappSent,
    smsSent,
    mode: whatsappSent || smsSent ? 'api' : 'manual_link',
    details: notes.length ? notes.join('; ') : 'Ready for one-tap WhatsApp / SMS send',
  };
}
