import { v } from 'convex/values';
import { query } from './_generated/server';
import { getUser } from './lib/auth';

// Days are "YYYY-MM-DD" strings, so a range is a plain string comparison.
// The browser passes the range; queries never call Date.now().

const MAX_ROWS = 4000;

/** Seconds per day for one habit, or all habits added together. */
export const days = query({
  args: { from: v.string(), to: v.string(), habitId: v.optional(v.id('habits')) },
  handler: async (ctx, args) => {
    const user = await getUser(ctx);
    if (!user) return [];
    const rows = args.habitId
      ? await ctx.db
          .query('dailyTotals')
          .withIndex('by_habit_day', (q) => q.eq('habitId', args.habitId!).gte('day', args.from).lte('day', args.to))
          .take(MAX_ROWS)
      : await ctx.db
          .query('dailyTotals')
          .withIndex('by_user_day', (q) => q.eq('userId', user._id).gte('day', args.from).lte('day', args.to))
          .take(MAX_ROWS);

    const byDay = new Map<string, number>();
    for (const row of rows) {
      if (row.userId !== user._id) continue;
      byDay.set(row.day, (byDay.get(row.day) ?? 0) + row.seconds);
    }
    return [...byDay].map(([day, seconds]) => ({ day, seconds }));
  },
});
