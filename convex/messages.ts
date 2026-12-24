import { ConvexError, v } from 'convex/values';
import { internal } from './_generated/api';
import type { Doc } from './_generated/dataModel';
import { env, internalMutation, query, type MutationCtx } from './_generated/server';
import { getUser } from './lib/auth';
import { channel } from './lib/channel';
import { HELP_TEXT, normalizeHandle, parseCommand } from './lib/commands';
import { clockTimeIn, dayKey, durationLabel, splitByDay } from './lib/days';
import { activeHabits, createHabitFor, habitNamed } from './lib/habitList';
import { rateLimiter } from './lib/limits';
import { startTimer, stopTimer } from './lib/timer';

// Text commands through Photon. The webhook (convex/http.ts) verifies the
// signature and calls handleInbound; replies go out from convex/photonApi.ts.
// Budget guards: one reply per text, per-number and daily caps, an off switch.

const LINK_CODE_TTL_MS = 15 * 60 * 1000;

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
      channel: user.photonChannel ?? 'imessage',
      pendingCode: pending
        ? {
            code: pending.code,
            expiresAt: pending.expiresAt,
            photonNumber: pending.photonNumber,
            hint: pending.handle.slice(-2),
            channel: pending.channel ?? 'imessage',
          }
        : null,
    };
  },
});

/** Called by photonApi.requestPhoneLink once Photon has assigned a number. */
export const savePendingLink = internalMutation({
  args: {
    userId: v.id('users'),
    handle: v.string(),
    photonNumber: v.string(),
    photonAssignmentId: v.string(),
    channel,
  },
  handler: async (ctx, args) => {
    const user = await ctx.db.get('users', args.userId);
    const old = await ctx.db
      .query('phoneLinks')
      .withIndex('by_user', (q) => q.eq('userId', args.userId))
      .take(5);
    for (const row of old) {
      // A replaced, never-used assignment goes back to the shared pool.
      if (row.photonAssignmentId !== args.photonAssignmentId && row.photonAssignmentId !== user?.photonAssignmentId) {
        await ctx.scheduler.runAfter(0, internal.photonApi.releaseAssignment, {
          assignmentId: row.photonAssignmentId,
          channel: row.channel ?? 'imessage',
        });
      }
      await ctx.db.delete('phoneLinks', row._id);
    }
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
    const cleared = user.photonAssignmentId
      ? { assignmentId: user.photonAssignmentId, channel: user.photonChannel ?? ('imessage' as const) }
      : null;
    await ctx.db.patch('users', user._id, {
      phone: undefined,
      photonNumber: undefined,
      photonAssignmentId: undefined,
      photonChannel: undefined,
    });
    return cleared;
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

/** Monday-to-Sunday local day keys for the week holding `now`. */
function weekDays(now: number, timeZone: string): string[] {
  const [y, m, d] = dayKey(now, timeZone).split('-').map(Number);
  const today = Date.UTC(y, m - 1, d);
  const monday = today - ((new Date(today).getUTCDay() + 6) % 7) * 86_400_000;
  return Array.from({ length: 7 }, (_, i) => new Date(monday + i * 86_400_000).toISOString().slice(0, 10));
}

/** "This week: 4 h 20 min. Piano 2 h 10 min, Reading 2 h 10 min." */
async function weekSummary(ctx: MutationCtx, user: Doc<'users'>, now: number): Promise<string> {
  const days = weekDays(now, user.timezone);
  const rows = await ctx.db
    .query('dailyTotals')
    .withIndex('by_user_day', (q) => q.eq('userId', user._id).gte('day', days[0]).lte('day', days[6]))
    .take(7 * 30);
  const byHabit = new Map<string, number>();
  for (const r of rows) byHabit.set(r.habitId, (byHabit.get(r.habitId) ?? 0) + r.seconds);
  // A running punch counts too.
  if (user.activeSessionId) {
    const s = await ctx.db.get('sessions', user.activeSessionId);
    if (s && s.endedAt === undefined) {
      const running = splitByDay(s.startedAt, now, user.timezone)
        .filter((c) => c.day >= days[0])
        .reduce((sum, c) => sum + c.seconds, 0);
      byHabit.set(s.habitId, (byHabit.get(s.habitId) ?? 0) + running);
    }
  }
  const total = [...byHabit.values()].reduce((a, b) => a + b, 0);
  if (total === 0) return 'No time yet this week. Text "start <habit>" to punch in.';
  const parts: string[] = [];
  for (const [habitId, seconds] of [...byHabit].sort((a, b) => b[1] - a[1])) {
    const habit = await ctx.db.get('habits', habitId as Doc<'habits'>['_id']);
    if (habit && seconds > 0) parts.push(`${habit.name} ${durationLabel(seconds)}`);
  }
  return `This week: ${durationLabel(total)}. ${parts.join(', ')}.`;
}

async function runCommand(ctx: MutationCtx, user: Doc<'users'>, text: string): Promise<string> {
  const now = Date.now();
  const command = parseCommand(text);
  switch (command.kind) {
    case 'link':
      // Moving this number to another account: the code proves the new owner asked.
      return (await linkWithCode(ctx, user.phone ?? '', command.code)) ?? 'This number is already linked to punchcard.';
    case 'help':
    case 'unknown':
      return HELP_TEXT;
    case 'start': {
      const habit = await habitNamed(ctx, user._id, command.habit);
      if (!habit || habit.archived) {
        const names = (await activeHabits(ctx, user._id)).map((h) => h.name).join(', ');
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
    case 'create': {
      // A rule failure (name taken, too many habits) becomes the reply. Throwing
      // here would roll back the dedupe row and make Photon retry forever.
      try {
        const made = await createHabitFor(ctx, user._id, command.habit);
        return made.restored
          ? `${made.name} is back, with its history. Text "start ${made.name.toLowerCase()}" to punch in.`
          : `Added ${made.name}. Text "start ${made.name.toLowerCase()}" to punch in.`;
      } catch (error) {
        if (error instanceof ConvexError && typeof error.data === 'string') return error.data;
        throw error;
      }
    }
    case 'week': {
      const fresh = (await ctx.db.get('users', user._id))!;
      return await weekSummary(ctx, fresh, now);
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
      // Strangers: a few tries per number, one shared ceiling, and the how-to-link
      // explanation at most once a day per number. Nobody can block linking for others.
      if (!(await rateLimiter.limit(ctx, 'unknownPerSender', { key: handle })).ok) return;
      if (!(await rateLimiter.limit(ctx, 'unknownSenders')).ok) return;
      const command = parseCommand(args.text);
      if (command.kind === 'link') {
        reply = (await linkWithCode(ctx, handle, command.code)) ?? 'That code did not work. Get a new one in Settings and try again.';
      } else if ((await rateLimiter.limit(ctx, 'unknownExplain', { key: handle })).ok) {
        reply = 'This number is not linked to punchcard yet. Open Settings in the app to link it.';
      } else {
        reply = null;
      }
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

/**
 * Link `handle` to whoever requested this code from it. Returns the reply, or
 * null if there is no matching, unexpired code for this number.
 */
async function linkWithCode(ctx: MutationCtx, handle: string, code: string): Promise<string | null> {
  if (!handle) return null;
  // The code must arrive from the same number it was issued for.
  const link = await ctx.db
    .query('phoneLinks')
    .withIndex('by_handle_code', (q) => q.eq('handle', handle).eq('code', code))
    .first();
  if (!link || link.expiresAt < Date.now()) return null;

  // A number belongs to one account: take it off any other account first.
  const previous = await ctx.db
    .query('users')
    .withIndex('by_phone', (q) => q.eq('phone', handle))
    .take(5);
  for (const u of previous) {
    await ctx.db.patch('users', u._id, {
      phone: undefined,
      photonNumber: undefined,
      photonAssignmentId: undefined,
      photonChannel: undefined,
    });
  }
  // The new owner's old number, if they had one, frees its shared assignment.
  const owner = await ctx.db.get('users', link.userId);
  if (owner?.photonAssignmentId && owner.photonAssignmentId !== link.photonAssignmentId) {
    await ctx.scheduler.runAfter(0, internal.photonApi.releaseAssignment, {
      assignmentId: owner.photonAssignmentId,
      channel: owner.photonChannel ?? 'imessage',
    });
  }
  await ctx.db.patch('users', link.userId, {
    phone: handle,
    photonNumber: link.photonNumber,
    photonAssignmentId: link.photonAssignmentId,
    photonChannel: link.channel ?? 'imessage',
  });
  await ctx.db.delete('phoneLinks', link._id);
  return `Linked. ${HELP_TEXT}`;
}
