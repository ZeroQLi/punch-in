import { describe, expect, test } from 'vitest';
import { normalizeHandle, parseCommand } from '../convex/lib/commands';
import { signWebhook, verifyWebhook } from '../convex/lib/photonSignature';

describe('parseCommand', () => {
  test('reads the commands people actually type', () => {
    expect(parseCommand('start Book Club')).toEqual({ kind: 'start', habit: 'Book Club' });
    expect(parseCommand('  Punch in to piano. ')).toEqual({ kind: 'start', habit: 'piano' });
    expect(parseCommand('STOP')).toEqual({ kind: 'stop' });
    expect(parseCommand('status?')).toEqual({ kind: 'status' });
    expect(parseCommand('LINK 482193')).toEqual({ kind: 'link', code: '482193' });
    expect(parseCommand('what is this')).toEqual({ kind: 'unknown' });
    expect(parseCommand('create Book Club')).toEqual({ kind: 'create', habit: 'Book Club' });
    expect(parseCommand('add habit guitar')).toEqual({ kind: 'create', habit: 'guitar' });
    expect(parseCommand('Week')).toEqual({ kind: 'week' });
    expect(parseCommand('Mute')).toEqual({ kind: 'mute' });
    expect(parseCommand('check-ins on')).toEqual({ kind: 'unmute' });
  });

  test('normalizes phone numbers and email handles', () => {
    expect(normalizeHandle('+1 (555) 010-0123')).toBe('+15550100123');
    expect(normalizeHandle('Someone@Example.com')).toBe('someone@example.com');
    expect(normalizeHandle('00971 50 123 4567')).toBe('+971501234567');
  });
});

describe('verifyWebhook (Standard Webhooks)', () => {
  const secret = `whsec_${btoa('test-signing-key-0123456789abcdef')}`;
  const body = '{"type":"message.received"}';
  const id = 'evt_test_1';
  const now = 1_800_000_000;

  test('accepts a correct, fresh signature and rejects tampering', async () => {
    const signature = await signWebhook(secret, id, String(now), body);
    const base = { secret, id, timestamp: String(now), rawBody: body, nowSeconds: now };
    expect(await verifyWebhook({ ...base, signature })).toBe('ok');
    expect(await verifyWebhook({ ...base, signature: `v1,old ${signature}` })).toBe('ok');
    expect(await verifyWebhook({ ...base, signature, rawBody: body + ' ' })).toBe('bad-signature');
    expect(await verifyWebhook({ ...base, signature, id: 'evt_other' })).toBe('bad-signature');
    expect(await verifyWebhook({ ...base, signature, nowSeconds: now + 301 })).toBe('stale');
    expect(await verifyWebhook({ ...base, signature: null })).toBe('missing');
  });
});
