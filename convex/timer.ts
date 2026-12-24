import { ConvexError, v } from 'convex/values';
import type { Doc, Id } from './_generated/dataModel';
import { internalMutation, mutation, query, type MutationCtx } from './_generated/server';
import { getUser, requireUser } from './lib/auth';
import { addToTotals, MAX_SESSION_MS, startTimer, stopTimer } from './lib/timer';

export const punchIn = mutation({
  args: { habitId: v.id('habits') },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    await startTimer(ctx, user, args.habitId, 'web');
  },
});

export const punchOut = mutation({
  args: {},
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    await stopTimer(ctx, user, { endedAt: Date.now() });
  },
});

/** Scheduled 12h after punching in, so a forgotten timer can't fill the card. */
export const autoStop = internalMutation({
  args: { sessionId: v.id('sessions') },
  handler: async (ctx, args) => {
    const session = await ctx.db.get('sessions', args.sessionId);
    if (!session || session.endedAt !== undefined) return;
    const user = await ctx.db.get('users', session.userId);
    if (!user || user.activeSessionId !== session._id) return;
    await stopTimer(ctx, user, { endedAt: session.startedAt + MAX_SESSION_MS, fromAutoStop: true });
  },
});

/** The running session, if any. The browser counts the seconds from `startedAt`. */
export const current = query({
  args: {},
  handler: async (ctx) => {
    const user = await getUser(ctx);
    if (!user?.activeSessionId) return null;
    const session = await ctx.db.get('sessions', user.activeSessionId);
    if (!session || session.endedAt !== undefined) return null;
    const habit = await ctx.db.get('habits', session.habitId);
    return { sessionId: session._id, habitId: session.habitId, habitName: habit?.name ?? '', startedAt: session.startedAt };
  },
});

/** Latest punches for the card: IN/OUT times, newest first. */
export const recentPunches = query({
  args: { habitId: v.optional(v.id('habits')) },
  handler: async (ctx, args) => {
    const user = await getUser(ctx);
    if (!user) return [];
    const sessions = args.habitId
      ? await ctx.db
          .query('sessions')
          .withIndex('by_habit', (q) => q.eq('habitId', args.habitId!))
          .order('desc')
          .take(8)
      : await ctx.db
          .query('sessions')
          .withIndex('by_user', (q) => q.eq('userId', user._id))
          .order('desc')
          .take(8);
    return sessions
      .filter((s) => s.userId === user._id)
      .map((s) => ({
        _id: s._id,
        habitId: s.habitId,
        startedAt: s.startedAt,
        endedAt: s.endedAt ?? null,
        source: s.source,
        autoStopped: s.endedAt !== undefined && s.endedAt - s.startedAt >= MAX_SESSION_MS,
      }));
  },
});

async function ownFinishedSession(ctx: MutationCtx, sessionId: Id<'sessions'>) {
  const user = await requireUser(ctx);
  const session = await ctx.db.get('sessions', sessionId);
  if (!session || session.userId !== user._id) throw new ConvexError('That punch no longer exists.');
  if (session.endedAt === undefined) throw new ConvexError('Punch out first, then fix this punch.');
  return { user, session: session as Doc<'sessions'> & { endedAt: number } };
}

/**
 * Fix a punch by trimming it: start later and/or end earlier. Only trimming,
 * so a fix can never overlap another punch or add time that wasn't clocked.
 */
export const trimSession = mutation({
  args: { sessionId: v.id('sessions'), startedAt: v.number(), endedAt: v.number() },
  handler: async (ctx, args) => {
    const { user, session } = await ownFinishedSession(ctx, args.sessionId);
    if (args.startedAt < session.startedAt || args.endedAt > session.endedAt) {
      throw new ConvexError('A fix can only shorten a punch: start later or end earlier.');
    }
    if (args.endedAt - args.startedAt < 60_000) {
      throw new ConvexError('Keep at least one minute, or delete the punch instead.');
    }
    await addToTotals(ctx, user, session.habitId, session.startedAt, session.endedAt, -1);
    await addToTotals(ctx, user, session.habitId, args.startedAt, args.endedAt, 1);
    await ctx.db.patch('sessions', session._id, { startedAt: args.startedAt, endedAt: args.endedAt });
  },
});

/** Remove a punch and its time from the card. */
export const deleteSession = mutation({
  args: { sessionId: v.id('sessions') },
  handler: async (ctx, args) => {
    const { user, session } = await ownFinishedSession(ctx, args.sessionId);
    await addToTotals(ctx, user, session.habitId, session.startedAt, session.endedAt, -1);
    await ctx.db.delete('sessions', session._id);
  },
});
