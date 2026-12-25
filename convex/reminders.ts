import { v } from 'convex/values';
import { internal } from './_generated/api';
import type { Doc } from './_generated/dataModel';
import { env, internalMutation, mutation, type MutationCtx } from './_generated/server';
import { requireUser } from './lib/auth';
import { durationLabel, weekdayHour } from './lib/days';
import { rateLimiter } from './lib/limits';
import { todaySeconds, weekDays, weekSummary } from './lib/summaries';
import { CHECK_IN_EVERY_MS, MAX_SESSION_MS } from './lib/timer';

// Texts punchcard starts: a check-in every 30 minutes while you are punched in,
// and a recap on Sunday evening. Both go to the chat you text punchcard from
// (a shared line can only message people who have texted it), both stop with
// "mute" or the switch in Settings, and both have their own daily caps.

const RECAP_HOUR = 19; // Sunday, local time

/** Linked, in a known chat, and not muted. */
function wantsTexts(user: Doc<'users'>) {
  return !!user.phone && !!user.photonSpaceId && !!user.photonAgentId && user.textReminders !== false;
}

async function queueText(ctx: MutationCtx, user: Doc<'users'>, key: string, text: string) {
  if (!wantsTexts(user) || env.PHOTON_SENDING_ENABLED !== 'true') return;
  if (!(await rateLimiter.limit(ctx, 'checkInsPerUser', { key: user._id })).ok) return;
  if (!(await rateLimiter.limit(ctx, 'checkInsPerDay')).ok) return;
  await ctx.scheduler.runAfter(0, internal.photonApi.sendText, {
    spaceId: user.photonSpaceId!,
    senderId: user.photonAgentId!,
    key,
    text,
  });
}

/** "Maya", "Maya and Sam", "Maya and 2 others". */
function joinNames(names: string[]) {
  if (names.length <= 2) return names.join(' and ');
  return `${names[0]} and ${names.length - 1} others`;
}

/** Groupmates punched in to the same group habit right now. */
async function friendsOnTheClock(ctx: MutationCtx, user: Doc<'users'>, habit: Doc<'habits'>) {
  if (!habit.groupId) return [];
  const members = await ctx.db
    .query('groupMembers')
    .withIndex('by_group_user', (q) => q.eq('groupId', habit.groupId!))
    .take(50);
  const names: string[] = [];
  for (const m of members) {
    if (m.userId === user._id) continue;
    const other = await ctx.db.get('users', m.userId);
    if (!other?.activeSessionId) continue;
    const session = await ctx.db.get('sessions', other.activeSessionId);
    if (!session || session.endedAt !== undefined) continue;
    const theirHabit = await ctx.db.get('habits', session.habitId);
    if (theirHabit?.groupId === habit.groupId) names.push(other.name);
  }
  return names;
}

/** Scheduled every 30 minutes from punching in until the punch ends. */
export const checkIn = internalMutation({
  args: { sessionId: v.id('sessions'), n: v.number() },
  handler: async (ctx, args) => {
    const session = await ctx.db.get('sessions', args.sessionId);
    if (!session || session.endedAt !== undefined) return;
    const user = await ctx.db.get('users', session.userId);
    if (!user || user.activeSessionId !== session._id) return;

    // Keep the chain going even while muted, so "unmute" works mid-punch.
    const now = Date.now();
    const next =
      now + CHECK_IN_EVERY_MS < session.startedAt + MAX_SESSION_MS
        ? await ctx.scheduler.runAfter(CHECK_IN_EVERY_MS, internal.reminders.checkIn, {
            sessionId: session._id,
            n: args.n + 1,
          })
        : undefined;
    await ctx.db.patch('sessions', session._id, { reminderId: next });

    if (!wantsTexts(user)) return;
    const habit = await ctx.db.get('habits', session.habitId);
    if (!habit) return;
    const elapsed = (now - session.startedAt) / 1000;
    const today = await todaySeconds(ctx, user, now);
    let text = `${durationLabel(elapsed)} on ${habit.name} so far`;
    text += today - elapsed >= 60 ? `, ${durationLabel(today)} today.` : '.';
    const friends = await friendsOnTheClock(ctx, user, habit);
    if (friends.length) text += ` ${joinNames(friends)} ${friends.length === 1 ? 'is' : 'are'} on the clock too.`;
    text +=
      args.n === 1
        ? ' Text "stop" when you are done, or "mute" to pause these check-ins.'
        : ' Text "stop" when you are done.';
    await queueText(ctx, user, `checkin-${session._id}-${args.n}`, text);
  },
});

/** Hourly: whoever it is Sunday 19:00 for gets their recap. */
export const weeklyRecaps = internalMutation({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();
    const linked = await ctx.db
      .query('users')
      .withIndex('by_phone', (q) => q.gt('phone', ''))
      .take(1000);
    for (const user of linked) {
      if (!wantsTexts(user)) continue;
      const { weekday, hour } = weekdayHour(now, user.timezone);
      if (weekday === 0 && hour === RECAP_HOUR) {
        await ctx.scheduler.runAfter(0, internal.reminders.sendRecap, { userId: user._id });
      }
    }
  },
});

/** "Your week: 4 h 20 min. Piano 2 h 50 min, ... Piano club: 12 h of the 15 h goal, Maya leads." */
export const sendRecap = internalMutation({
  args: { userId: v.id('users') },
  handler: async (ctx, args) => {
    const user = await ctx.db.get('users', args.userId);
    if (!user || !wantsTexts(user)) return;
    const now = Date.now();
    const days = weekDays(now, user.timezone);

    const summary = await weekSummary(ctx, user, now);
    let text = summary.startsWith('This week:')
      ? summary.replace('This week:', 'Your week:')
      : 'Your week: nothing on the clock yet.';

    const memberships = await ctx.db
      .query('groupMembers')
      .withIndex('by_user', (q) => q.eq('userId', user._id))
      .take(10);
    for (const membership of memberships) {
      const group = await ctx.db.get('groups', membership.groupId);
      if (!group) continue;
      const members = await ctx.db
        .query('groupMembers')
        .withIndex('by_group_user', (q) => q.eq('groupId', group._id))
        .take(50);
      let total = 0;
      let leader: { name: string; seconds: number; isYou: boolean } | null = null;
      for (const m of members) {
        const habit = await ctx.db
          .query('habits')
          .withIndex('by_group_user', (q) => q.eq('groupId', group._id).eq('userId', m.userId))
          .first();
        if (!habit) continue;
        const rows = await ctx.db
          .query('dailyTotals')
          .withIndex('by_habit_day', (q) => q.eq('habitId', habit._id).gte('day', days[0]).lte('day', days[6]))
          .take(7);
        const seconds = rows.reduce((sum, r) => sum + r.seconds, 0);
        total += seconds;
        if (seconds > 0 && (!leader || seconds > leader.seconds)) {
          const person = await ctx.db.get('users', m.userId);
          leader = { name: person?.name ?? 'Someone', seconds, isYou: m.userId === user._id };
        }
      }
      if (total === 0) continue;
      const goal = group.weeklyGoalMinutes ? ` of the ${durationLabel(group.weeklyGoalMinutes * 60)} goal` : ' together';
      const lead = leader ? `, ${leader.isYou ? 'you lead' : `${leader.name} leads`}` : '';
      text += ` ${group.name}: ${durationLabel(total)}${goal}${lead}.`;
    }
    text += ' A fresh week starts tomorrow.';
    await queueText(ctx, user, `recap-${user._id}-${days[0]}`, text);
  },
});

/** The Settings switch. Off stops check-ins and the recap; replies still work. */
export const setTextReminders = mutation({
  args: { on: v.boolean() },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    await ctx.db.patch('users', user._id, { textReminders: args.on ? undefined : false });
  },
});
