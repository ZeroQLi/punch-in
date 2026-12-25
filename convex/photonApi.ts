import { ConvexError, v } from 'convex/values';
import { internal } from './_generated/api';
import { action, env, internalAction, type ActionCtx } from './_generated/server';
import { channel, type Channel } from './lib/channel';
import { normalizeHandle } from './lib/commands';
import { rateLimiter } from './lib/limits';
import { reportError } from './lib/sentry';

// Photon Beta REST API (https://api.photon.codes/v1). On the Free plan iMessage
// and WhatsApp run in shared mode: each person gets a number assigned to their
// own handle (25 per channel), and Photon charges nothing per message.

const BASE = 'https://api.photon.codes/v1';
const VERSION = '2026-07-01';

type Assignment = { id: string; handle?: string; assignedPhoneNumber?: string };


function config() {
  const projectId = env.PHOTON_PROJECT_ID;
  const apiKey = env.PHOTON_API_KEY;
  if (!projectId || !apiKey) throw new ConvexError('Text commands are not switched on yet.');
  return { projectId, apiKey };
}

async function photon(path: string, init: { method: string; body?: unknown; idempotencyKey?: string }) {
  const { projectId, apiKey } = config();
  const res = await fetch(`${BASE}/projects/${projectId}${path}`, {
    method: init.method,
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Photon-Version': VERSION,
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init.idempotencyKey ? { 'Idempotency-Key': init.idempotencyKey } : {}),
    },
    body: init.body ? JSON.stringify(init.body) : undefined,
  });
  const text = await res.text();
  let json: unknown = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }
  return { ok: res.ok, status: res.status, json: json as Record<string, unknown> | null };
}

/** Get (or create) the shared number assigned to this handle on a channel. */
async function assignmentFor(handle: string, ch: Channel): Promise<Assignment> {
  const created = await photon(`/platforms/${ch}/assignments`, {
    method: 'POST',
    body: { handle },
    idempotencyKey: `assign-${ch}-${handle}`,
  });
  if (created.ok && created.json?.id) return created.json as unknown as Assignment;

  // Already assigned, or a replayed request: find it in the list.
  const list = await photon(`/platforms/${ch}/assignments`, { method: 'GET' });
  const found = ((list.json?.assignments as Assignment[] | undefined) ?? []).find(
    (a) => a.handle && normalizeHandle(a.handle) === handle,
  );
  if (found) return found;

  const code = typeof created.json?.code === 'string' ? created.json.code : '';
  if (/LIMIT|QUOTA|MAX/i.test(code)) {
    throw new ConvexError('punchcard has reached its limit of linked phones for now. Try again later.');
  }
  throw new ConvexError('Could not set up texting for that number. Check it and try again.');
}

async function currentUser(ctx: ActionCtx) {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) throw new ConvexError('Sign in to continue.');
  const user = await ctx.runQuery(internal.groups.userByWorkosId, { workosId: identity.subject });
  if (!user) throw new ConvexError('Open your card once before linking a phone.');
  return user;
}

/**
 * Settings: the user enters their number. Photon assigns them a number to
 * text, and we hand back a one-time code to text from their phone.
 */
export const requestPhoneLink = action({
  args: { phone: v.string(), channel: v.optional(channel) },
  handler: async (ctx, args): Promise<{ code: string; expiresAt: number; photonNumber: string }> => {
    const user = await currentUser(ctx);
    // Each request can take one of the plan's shared numbers, so keep them few.
    const limit = await rateLimiter.limit(ctx, 'linkRequests', { key: user._id });
    if (!limit.ok) throw new ConvexError('Too many link requests. Try again in an hour.');
    const handle = normalizeHandle(args.phone);
    const ch: Channel = args.channel ?? 'imessage';
    const isPhone = /^\+[1-9]\d{7,14}$/.test(handle);
    const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(handle);
    // WhatsApp only takes phone numbers; iMessage also takes an Apple ID email.
    if (!isPhone && !(isEmail && ch === 'imessage')) {
      throw new ConvexError('Enter your number with its country code, like +971 50 123 4567.');
    }
    try {
      const assignment = await assignmentFor(handle, ch);
      if (!assignment.assignedPhoneNumber) throw new ConvexError('Photon did not return a number to text. Try again.');
      return await ctx.runMutation(internal.messages.savePendingLink, {
        userId: user._id,
        handle,
        photonNumber: assignment.assignedPhoneNumber,
        photonAssignmentId: assignment.id,
        channel: ch,
      });
    } catch (error) {
      if (!(error instanceof ConvexError)) await reportError(error, { where: 'photon.requestPhoneLink' });
      throw error instanceof ConvexError ? error : new ConvexError('Could not reach Photon. Try again in a moment.');
    }
  },
});

/** Settings: stop texting. Frees the shared assignment (the Free plan has 25). */
export const unlinkPhone = action({
  args: {},
  handler: async (ctx) => {
    const user = await currentUser(ctx);
    const cleared = await ctx.runMutation(internal.messages.clearPhone, { userId: user._id });
    if (cleared) await release(cleared.assignmentId, cleared.channel, 'photon.unlinkPhone');
  },
});

/** Give a shared assignment back to the pool. A missing one is already free. */
async function release(assignmentId: string, ch: Channel, where: string) {
  try {
    const res = await photon(`/platforms/${ch}/assignments/${assignmentId}`, { method: 'DELETE' });
    if (!res.ok && res.status !== 404) throw new Error(`Photon release failed: HTTP ${res.status}`);
  } catch (error) {
    await reportError(error, { where });
  }
}

/** Scheduled when a pending or previous assignment is no longer needed. */
export const releaseAssignment = internalAction({
  args: { assignmentId: v.string(), channel: v.optional(channel) },
  handler: async (_ctx, args) => {
    if (!env.PHOTON_PROJECT_ID || !env.PHOTON_API_KEY) return;
    await release(args.assignmentId, args.channel ?? 'imessage', 'photon.releaseAssignment');
  },
});

/**
 * One reply, sent as the agent the person texted, into the same conversation.
 * Scheduled by convex/messages.ts after the caps; the idempotency key is the
 * incoming message id, so a retried webhook never sends two replies.
 */
async function send(args: { spaceId: string; senderId: string; key: string; text: string }, where: string) {
  if (env.PHOTON_SENDING_ENABLED !== 'true') return;
  try {
    const res = await photon('/messages', {
      method: 'POST',
      idempotencyKey: args.key,
      body: {
        spaceId: args.spaceId,
        senderId: args.senderId,
        content: { type: 'text', format: 'plain', text: args.text },
      },
    });
    if (!res.ok) {
      const code = typeof res.json?.code === 'string' ? res.json.code : 'unknown';
      throw new Error(`Photon send failed: HTTP ${res.status} ${code}`);
    }
  } catch (error) {
    await reportError(error, { where });
    throw error;
  }
}

/** The one reply to an incoming text. */
export const sendReply = internalAction({
  args: { spaceId: v.string(), senderId: v.string(), inReplyTo: v.string(), text: v.string() },
  handler: async (_ctx, args) => {
    await send({ ...args, key: `reply-${args.inReplyTo}` }, 'photon.sendReply');
  },
});

/** A text punchcard starts: a check-in or the Sunday recap. `key` makes retries send once. */
export const sendText = internalAction({
  args: { spaceId: v.string(), senderId: v.string(), key: v.string(), text: v.string() },
  handler: async (_ctx, args) => {
    await send(args, 'photon.sendText');
  },
});
