import { HOUR, RateLimiter } from '@convex-dev/rate-limiter';
import { v } from 'convex/values';
import { components, internal } from './_generated/api';
import type { Doc } from './_generated/dataModel';
import { env, internalMutation, query, type MutationCtx } from './_generated/server';
import { getUser } from './lib/auth';
import { HELP_TEXT, normalizeHandle, parseCommand } from './lib/commands';
import { clockTimeIn, dayKey, durationLabel, splitByDay } from './lib/days';
import { startTimer, stopTimer } from './lib/timer';

// Text commands through Photon. The webhook (convex/http.ts) verifies the
// signature and calls handleInbound; replies go out from convex/photon.ts.
// Budget guards: one reply per text, per-number and daily caps, an off switch.

const DAY = 24 * HOUR;
const LINK_CODE_TTL_MS = 15 * 60 * 1000;
export const DAILY_REPLY_CAP = 50;

const rateLimiter = new RateLimiter(components.rateLimiter, {
  // Each linked number: 10 texts an hour, then silence.
  perSender: { kind: 'token bucket', rate: 10, period: HOUR, capacity: 10 },
  // Unlinked numbers share one small daily allowance, so strangers can't run up costs.
  unknownSenders: { kind: 'fixed window', rate: 20, period: DAY },
  // Every outgoing reply, across everyone.
  repliesPerDay: { kind: 'fixed window', rate: DAILY_REPLY_CAP, period: DAY },
});

// ── From the web app ───────────────────────────────────────────────────────

/** Phone-link state for Settings. Shows only the last two digits of the number. */
export const myPhone = query({
  args: {},
  handler: async (ctx) => {
    const user = await getUser(ctx);
    if (!user) return null;
    const pending = await ctx.db
      .query('phoneLinks')
      .withIndex('by_user', (q) => q.eq('userId', user._id))
      .first();
    return {
      configured: !!env.PHOTON_PROJECT_ID && !!env.PHOTON_API_KEY,
      linked: !!user.phone,
      hint: user.phone ? user.phone.slice(-2) : null,
      photonNumber: user.photonNumber ?? null,
      pendingCode: pending
        ? { code: pending.code, expiresAt: pending.expiresAt, photonNumber: pending.photonNumber, hint: pending.handle.slice(-2) }
        : null,
    };
  },
});

/** Called by photonApi.requestPhoneLink once Photon has assigned a number. */
export const savePendingLink = internalMutation({
  args: { userId: v.id('users'), handle: v.string(), photonNumber: v.string(), photonAssignmentId: v.string() },
  handler: async (ctx, args) => {
    const old = await ctx.db
      .query('phoneLinks')
      .withIndex('by_user', (q) => q.eq('userId', args.userId))
      .take(5);
    for (const row of old) await ctx.db.delete('phoneLinks', row._id);
    const bytes = new Uint32Array(1);
    crypto.getRandomValues(bytes);
    const code = String(100000 + (bytes[0] % 900000));
    const expiresAt = Date.now() + LINK_CODE_TTL_MS;
    await ctx.db.insert('phoneLinks', { ...args, code, expiresAt });
    return { code, expiresAt, photonNumber: args.photonNumber };
  },
});

/** Called by photonApi.unlinkPhone. Returns the assignment to free, if any. */
export const clearPhone = internalMutation({
  args: { userId: v.id('users') },
  handler: async (ctx, args) => {
    const user = await ctx.db.get('users', args.userId);
    if (!user) return null;
    const links = await ctx.db
      .query('phoneLinks')
      .withIndex('by_user', (q) => q.eq('userId', user._id))
      .take(5);
    for (const row of links) await ctx.db.delete('phoneLinks', row._id);
    const assignmentId = user.photonAssignmentId ?? null;
    await ctx.db.patch('users', user._id, { phone: undefined, photonNumber: undefined, photonAssignmentId: undefined });
    return assignmentId;
  },
});

// ── From the webhook ───────────────────────────────────────────────────────

async function todaySeconds(ctx: MutationCtx, user: Doc<'users'>, now: number) {
  const today = dayKey(now, user.timezone);
  const rows = await ctx.db
    .query('dailyTotals')
    .withIndex('by_user_day', (q) => q.eq('userId', user._id).eq('day', today))
    .take(50);
  let seconds = rows.reduce((sum, r) => sum + r.seconds, 0);
  if (user.activeSessionId) {
    const s = await ctx.db.get('sessions', user.activeSessionId);
    if (s && s.endedAt === undefined) {
      seconds += splitByDay(s.startedAt, now, user.timezone).find((c) => c.day === today)?.seconds ?? 0;
    }
  }
  return seconds;
}

async function runCommand(ctx: MutationCtx, user: Doc<'users'>, text: string): Promise<string> {
  const now = Date.now();
  const command = parseCommand(text);
  switch (command.kind) {
    case 'link':
      return 'This number is already linked to punchcard.';
    case 'help':
    case 'unknown':
      return HELP_TEXT;
    case 'start': {
      const habit = await ctx.db
        .query('habits')
        .withIndex('by_user_nameLower', (q) => q.eq('userId', user._id).eq('nameLower', command.habit.toLowerCase()))
        .first();
      if (!habit || habit.archived) {
        const all = (
          await ctx.db
            .query('habits')
            .withIndex('by_user_nameLower', (q) => q.eq('userId', user._id))
            .take(24)
        ).filter((h) => !h.archived);
        const names = all.map((h) => h.name).join(', ');
        return names
          ? `No habit called "${command.habit}". Yours: ${names}.`
          : 'You have no habits yet. Add one in the app first.';
      }
      await startTimer(ctx, user, habit._id, 'message');
      return `Punched in to ${habit.name} at ${clockTimeIn(now, user.timezone)}.`;
    }
    case 'stop': {
      const stopped = await stopTimer(ctx, user, { endedAt: now });
      if (!stopped) return 'You are not punched in.';
      const habit = await ctx.db.get('habits', stopped.habitId);
      return `Punched out of ${habit?.name ?? 'your habit'}. ${durationLabel((stopped.endedAt! - stopped.startedAt) / 1000)} on the clock.`;
    }
    case 'status': {
      const fresh = (await ctx.db.get('users', user._id))!;
      const today = durationLabel(await todaySeconds(ctx, fresh, now));
      if (fresh.activeSessionId) {
        const s = await ctx.db.get('sessions', fresh.activeSessionId);
        const habit = s ? await ctx.db.get('habits', s.habitId) : null;
        if (s && habit) {
          return `On the clock: ${habit.name} since ${clockTimeIn(s.startedAt, fresh.timezone)}. Today so far: ${today}.`;
        }
      }
      return `Off the clock. Today so far: ${today}.`;
    }
  }
}

/** One inbound text: dedupe, rate-limit, run the command, queue at most one reply. */
export const handleInbound = internalMutation({
  args: {
    photonMessageId: v.string(),
    sender: v.string(),
    spaceId: v.string(),
    // The agent user the person texted; replies are sent as this user.
    agentId: v.string(),
    text: v.string(),
  },
  handler: async (ctx, args) => {
    const seen = await ctx.db
      .query('inboundMessages')
      .withIndex('by_photonMessageId', (q) => q.eq('photonMessageId', args.photonMessageId))
      .first();
    if (seen) return;
    await ctx.db.insert('inboundMessages', { photonMessageId: args.photonMessageId });

    const handle = normalizeHandle(args.sender);
    const user = await ctx.db
      .query('users')
      .withIndex('by_phone', (q) => q.eq('phone', handle))
      .first();

    let reply: string | null;
    if (user) {
      if (!(await rateLimiter.limit(ctx, 'perSender', { key: handle })).ok) return;
      reply = await runCommand(ctx, user, args.text);
    } else {
      if (!(await rateLimiter.limit(ctx, 'unknownSenders')).ok) return;
      reply = await linkOrExplain(ctx, handle, args.text);
    }

    if (!reply) return;
    if (env.PHOTON_SENDING_ENABLED !== 'true') return;
    if (!(await rateLimiter.limit(ctx, 'repliesPerDay')).ok) return;
    await ctx.scheduler.runAfter(0, internal.photonApi.sendReply, {
      spaceId: args.spaceId,
      senderId: args.agentId,
      inReplyTo: args.photonMessageId,
      text: reply,
    });
  },
});

async function linkOrExplain(ctx: MutationCtx, handle: string, text: string): Promise<string> {
  const command = parseCommand(text);
  if (command.kind !== 'link') {
    return 'This number is not linked to punchcard yet. Open Settings in the app to get a link code.';
  }
  const link = await ctx.db
    .query('phoneLinks')
    .withIndex('by_code', (q) => q.eq('code', command.code))
    .first();
  // The code must arrive from the same number it was issued for.
  if (!link || link.expiresAt < Date.now() || link.handle !== handle) {
    return 'That code did not work. Get a new one in Settings and try again.';
  }
  // A number belongs to one account: take it off any other account first.
  const previous = await ctx.db
    .query('users')
    .withIndex('by_phone', (q) => q.eq('phone', handle))
    .take(5);
  for (const u of previous) {
    await ctx.db.patch('users', u._id, { phone: undefined, photonNumber: undefined, photonAssignmentId: undefined });
  }
  await ctx.db.patch('users', link.userId, {
    phone: handle,
    photonNumber: link.photonNumber,
    photonAssignmentId: link.photonAssignmentId,
  });
  await ctx.db.delete('phoneLinks', link._id);
  return `Linked. ${HELP_TEXT}`;
}
