import { ConvexError } from 'convex/values';
import { internal } from '../_generated/api';
import type { Doc, Id } from '../_generated/dataModel';
import type { MutationCtx } from '../_generated/server';
import { splitByDay } from './days';

// Shared by the web mutations, the auto-stop job and (later) text commands.

export const MAX_SESSION_MS = 12 * 60 * 60 * 1000;
export const CHECK_IN_EVERY_MS = 30 * 60 * 1000;

export async function startTimer(
  ctx: MutationCtx,
  user: Doc<'users'>,
  habitId: Id<'habits'>,
  source: 'web' | 'message',
): Promise<Id<'sessions'>> {
  const habit = await ctx.db.get('habits', habitId);
  if (!habit || habit.userId !== user._id || habit.archived) {
    throw new ConvexError('That habit no longer exists.');
  }
  // One running timer per user: punching in to a new habit punches out of the old one.
  if (user.activeSessionId) {
    await stopTimer(ctx, user, { endedAt: Date.now() });
  }

  const startedAt = Date.now();
  const sessionId = await ctx.db.insert('sessions', { userId: user._id, habitId, startedAt, source });
  const autoStopId = await ctx.scheduler.runAfter(MAX_SESSION_MS, internal.timer.autoStop, { sessionId });
  // Check-in texts, for people who linked a phone (convex/reminders.ts).
  const reminderId = user.phone
    ? await ctx.scheduler.runAfter(CHECK_IN_EVERY_MS, internal.reminders.checkIn, { sessionId, n: 1 })
    : undefined;
  await ctx.db.patch('sessions', sessionId, { autoStopId, reminderId });
  await ctx.db.patch('users', user._id, { activeSessionId: sessionId });
  return sessionId;
}

/**
 * Close the user's running session and add its time to dailyTotals.
 * `fromAutoStop` skips cancelling the scheduled job, which can't cancel itself.
 */
export async function stopTimer(
  ctx: MutationCtx,
  user: Doc<'users'>,
  opts: { endedAt: number; fromAutoStop?: boolean },
): Promise<Doc<'sessions'> | null> {
  if (!user.activeSessionId) return null;
  const session = await ctx.db.get('sessions', user.activeSessionId);
  await ctx.db.patch('users', user._id, { activeSessionId: undefined });
  if (!session || session.endedAt !== undefined) return null;

  const endedAt = Math.min(opts.endedAt, session.startedAt + MAX_SESSION_MS);
  await ctx.db.patch('sessions', session._id, { endedAt });
  if (session.autoStopId && !opts.fromAutoStop) {
    await ctx.scheduler.cancel(session.autoStopId);
  }
  if (session.reminderId) await ctx.scheduler.cancel(session.reminderId);

  await addToTotals(ctx, user, session.habitId, session.startedAt, endedAt, 1);
  return { ...session, endedAt };
}

/**
 * Add (sign 1) or remove (sign -1) the time between `start` and `end` from the
 * habit's daily totals, split by the user's local days. Rows that reach zero
 * are deleted.
 */
export async function addToTotals(
  ctx: MutationCtx,
  user: Doc<'users'>,
  habitId: Id<'habits'>,
  start: number,
  end: number,
  sign: 1 | -1,
) {
  for (const { day, seconds } of splitByDay(start, end, user.timezone)) {
    const existing = await ctx.db
      .query('dailyTotals')
      .withIndex('by_habit_day', (q) => q.eq('habitId', habitId).eq('day', day))
      .unique();
    const next = (existing?.seconds ?? 0) + sign * seconds;
    if (existing && next <= 0) await ctx.db.delete('dailyTotals', existing._id);
    else if (existing) await ctx.db.patch('dailyTotals', existing._id, { seconds: next });
    else if (next > 0) await ctx.db.insert('dailyTotals', { userId: user._id, habitId, day, seconds: next });
  }
}
