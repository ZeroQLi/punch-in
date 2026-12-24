import { ConvexError, v } from 'convex/values';
import type { Doc } from './_generated/dataModel';
import { mutation, query, type MutationCtx } from './_generated/server';
import { getUser, requireUser } from './lib/auth';
import { stopTimer } from './lib/timer';

const MAX_HABITS = 24;

function cleanName(name: string): string {
  const trimmed = name.trim().replace(/\s+/g, ' ');
  if (trimmed.length < 1 || trimmed.length > 32) {
    throw new ConvexError('Use 1 to 32 characters for the habit name.');
  }
  return trimmed;
}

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
    const habits = await ctx.db
      .query('habits')
      .withIndex('by_user_nameLower', (q) => q.eq('userId', user._id))
      .take(MAX_HABITS * 2);
    return habits.filter((h) => !h.archived).map((h) => ({ _id: h._id, name: h.name, groupId: h.groupId ?? null }));
  },
});

export const create = mutation({
  args: { name: v.string() },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const name = cleanName(args.name);
    const nameLower = name.toLowerCase();
    const existing = await ctx.db
      .query('habits')
      .withIndex('by_user_nameLower', (q) => q.eq('userId', user._id).eq('nameLower', nameLower))
      .first();
    if (existing && !existing.archived) throw new ConvexError(`You already track ${existing.name}.`);
    if (existing) {
      await ctx.db.patch('habits', existing._id, { archived: false, name });
      return existing._id;
    }
    const count = (
      await ctx.db
        .query('habits')
        .withIndex('by_user_nameLower', (q) => q.eq('userId', user._id))
        .take(MAX_HABITS * 2)
    ).filter((h) => !h.archived).length;
    if (count >= MAX_HABITS) throw new ConvexError(`You can track up to ${MAX_HABITS} habits.`);
    return await ctx.db.insert('habits', { userId: user._id, name, nameLower });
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
      if (clash && !clash.archived) throw new ConvexError(`You already track ${clash.name}.`);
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
