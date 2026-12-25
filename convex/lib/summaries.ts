import type { Doc } from '../_generated/dataModel';
import type { MutationCtx } from '../_generated/server';
import { dayKey, durationLabel, splitByDay } from './days';

// Time summaries for texts: "status", "week", check-ins and the Sunday recap.

/** Seconds on the clock today, local time, including a running punch. */
export async function todaySeconds(ctx: MutationCtx, user: Doc<'users'>, now: number) {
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
export function weekDays(now: number, timeZone: string): string[] {
  const [y, m, d] = dayKey(now, timeZone).split('-').map(Number);
  const today = Date.UTC(y, m - 1, d);
  const monday = today - ((new Date(today).getUTCDay() + 6) % 7) * 86_400_000;
  return Array.from({ length: 7 }, (_, i) => new Date(monday + i * 86_400_000).toISOString().slice(0, 10));
}

/** "This week: 4 h 20 min. Piano 2 h 10 min, Reading 2 h 10 min." */
export async function weekSummary(ctx: MutationCtx, user: Doc<'users'>, now: number): Promise<string> {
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
