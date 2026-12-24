// Photon Beta webhooks use the Standard Webhooks scheme:
//   webhook-signature: one or more space-separated "v1,<base64>" values
//   signed content:    `${webhook-id}.${webhook-timestamp}.${rawBody}`
//   key:               the base64 part of the "whsec_..." signing secret
// and webhook-timestamp must be within 5 minutes. Uses Web Crypto, so it runs
// in Convex HTTP actions and in tests.

const TOLERANCE_SECONDS = 300;

function base64ToBytes(b64: string): Uint8Array<ArrayBuffer> {
  const bin = atob(b64);
  const out = new Uint8Array(new ArrayBuffer(bin.length));
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function bytesToBase64(buf: ArrayBuffer): string {
  let bin = '';
  for (const b of new Uint8Array(buf)) bin += String.fromCharCode(b);
  return btoa(bin);
}

/** Compare without leaking where the strings differ. */
function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function signWebhook(secret: string, id: string, timestamp: string, rawBody: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    base64ToBytes(secret.replace(/^whsec_/, '')),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const mac = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${id}.${timestamp}.${rawBody}`));
  return `v1,${bytesToBase64(mac)}`;
}

export async function verifyWebhook(opts: {
  secret: string;
  id: string | null;
  timestamp: string | null;
  signature: string | null;
  rawBody: string;
  nowSeconds: number;
}): Promise<'ok' | 'missing' | 'stale' | 'bad-signature'> {
  const { secret, id, timestamp, signature, rawBody, nowSeconds } = opts;
  if (!id || !timestamp || !signature) return 'missing';
  const ts = Number(timestamp);
  if (!Number.isFinite(ts) || Math.abs(nowSeconds - ts) > TOLERANCE_SECONDS) return 'stale';
  const expected = await signWebhook(secret, id, timestamp, rawBody);
  // During a secret rotation the header carries one signature per key.
  const ok = signature.split(' ').some((candidate) => constantTimeEqual(candidate.trim(), expected));
  return ok ? 'ok' : 'bad-signature';
}
