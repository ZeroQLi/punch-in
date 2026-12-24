/** "+16283166196" → "+1 (628) 316-6196". Other countries keep their digits, grouped in threes. */
export function formatPhone(raw: string): string {
  const us = /^\+1(\d{3})(\d{3})(\d{4})$/.exec(raw);
  if (us) return `+1 (${us[1]}) ${us[2]}-${us[3]}`;
  const intl = /^\+(\d{1,3})(\d+)$/.exec(raw);
  if (intl) return `+${intl[1]} ${intl[2].replace(/(\d{3})(?=\d)/g, '$1 ')}`;
  return raw;
}

/**
 * A link that opens Messages to `number`, optionally with `body` filled in.
 * "?&body=" is the form both iOS and Android accept.
 */
export function smsHref(number: string, body?: string): string {
  return body ? `sms:${number}?&body=${encodeURIComponent(body)}` : `sms:${number}`;
}

export type Channel = 'imessage' | 'whatsapp';
export const CHANNEL_NAME: Record<Channel, string> = { imessage: 'iMessage', whatsapp: 'WhatsApp' };

/** Opens the right chat app to `number`, with `body` typed in when given. */
export function chatHref(channel: Channel, number: string, body?: string): string {
  if (channel === 'whatsapp') {
    const digits = number.replace(/[^\d]/g, '');
    return body ? `https://wa.me/${digits}?text=${encodeURIComponent(body)}` : `https://wa.me/${digits}`;
  }
  return smsHref(number, body);
}
