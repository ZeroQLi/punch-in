import { v } from 'convex/values';
import { internalMutation, mutation, query } from './_generated/server';
import { getUser, requireUser } from './lib/auth';
import { MAX_SESSION_MS, startTimer, stopTimer } from './lib/timer';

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
