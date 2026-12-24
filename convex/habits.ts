import { ConvexError, v } from 'convex/values';
import type { Doc } from './_generated/dataModel';
import { mutation, query, type MutationCtx } from './_generated/server';
import { getUser, requireUser } from './lib/auth';
import { activeHabits, cleanName, createHabitFor } from './lib/habitList';
import { stopTimer } from './lib/timer';

async function ownHabit(ctx: MutationCtx, user: Doc<'users'>, habitId: Doc<'habits'>['_id']) {
  const habit = await ctx.db.get('habits', habitId);
  if (!habit || habit.userId !== user._id) throw new ConvexError('That habit no longer exists.');
  return habit;
}

export const list = query({
  args: {},
  handler: async (ctx) => {
    const user = await getUser(ctx);
    if (!user) return [];
    const habits = await activeHabits(ctx, user._id);
    return habits.map((h) => ({ _id: h._id, name: h.name, groupId: h.groupId ?? null }));
  },
});

export const create = mutation({
  args: { name: v.string() },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    return (await createHabitFor(ctx, user._id, args.name)).id;
  },
});

export const rename = mutation({
  args: { habitId: v.id('habits'), name: v.string() },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const habit = await ownHabit(ctx, user, args.habitId);
    if (habit.groupId) throw new ConvexError('This habit is named after its group. The group owner can rename the group.');
    const name = cleanName(args.name);
    const nameLower = name.toLowerCase();
    if (nameLower !== habit.nameLower) {
      const clash = await ctx.db
        .query('habits')
        .withIndex('by_user_nameLower', (q) => q.eq('userId', user._id).eq('nameLower', nameLower))
        .first();
      if (clash && clash._id !== habit._id) {
        throw new ConvexError(
          clash.archived
            ? `You have an archived habit called ${clash.name}. Add it again from New habit to bring it back.`
            : `You already track ${clash.name}.`,
        );
      }
    }
    await ctx.db.patch('habits', habit._id, { name, nameLower });
  },
});

export const archive = mutation({
  args: { habitId: v.id('habits') },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const habit = await ownHabit(ctx, user, args.habitId);
    if (habit.groupId) throw new ConvexError('This habit belongs to a group. Leave the group to remove it.');
    if (user.activeSessionId) {
      const session = await ctx.db.get('sessions', user.activeSessionId);
      if (session?.habitId === habit._id) await stopTimer(ctx, user, { endedAt: Date.now() });
    }
    await ctx.db.patch('habits', habit._id, { archived: true });
  },
});
