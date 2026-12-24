import type { Doc, Id } from '../_generated/dataModel';
import type { MutationCtx, QueryCtx } from '../_generated/server';

// Every group member has one habit linked to the group, named after it. Only
// time on that habit counts on the group board.

export async function groupHabit(ctx: QueryCtx | MutationCtx, groupId: Id<'groups'>, userId: Id<'users'>) {
  return await ctx.db
    .query('habits')
    .withIndex('by_group_user', (q) => q.eq('groupId', groupId).eq('userId', userId))
    .first();
}

async function habitNamed(ctx: MutationCtx, userId: Id<'users'>, name: string) {
  return await ctx.db
    .query('habits')
    .withIndex('by_user_nameLower', (q) => q.eq('userId', userId).eq('nameLower', name.toLowerCase()))
    .first();
}

/** A name for the group habit that doesn't clash with the user's other habits. */
async function freeName(ctx: MutationCtx, userId: Id<'users'>, base: string, except?: Id<'habits'>) {
  for (let n = 1; n < 10; n++) {
    const name = n === 1 ? base : `${base} (${n})`;
    const clash = await habitNamed(ctx, userId, name);
    if (!clash || clash._id === except) return name;
  }
  return `${base} (${Date.now() % 1000})`;
}

/**
 * Make sure the user has the group's habit. Reuses a personal habit with the
 * same name (so earlier time counts), otherwise creates one.
 */
export async function ensureGroupHabit(ctx: MutationCtx, group: Doc<'groups'>, userId: Id<'users'>) {
  const linked = await groupHabit(ctx, group._id, userId);
  if (linked) {
    if (linked.archived) await ctx.db.patch('habits', linked._id, { archived: undefined });
    return linked._id;
  }
  const same = await habitNamed(ctx, userId, group.name);
  if (same && !same.groupId) {
    await ctx.db.patch('habits', same._id, { groupId: group._id, archived: undefined });
    return same._id;
  }
  const name = await freeName(ctx, userId, group.name);
  return await ctx.db.insert('habits', { userId, name, nameLower: name.toLowerCase(), groupId: group._id });
}

/** Leaving a group keeps the habit and its history as a personal habit. */
export async function unlinkGroupHabit(ctx: MutationCtx, groupId: Id<'groups'>, userId: Id<'users'>) {
  const habit = await groupHabit(ctx, groupId, userId);
  if (habit) await ctx.db.patch('habits', habit._id, { groupId: undefined });
}

/** Follow a group rename, skipping anyone whose other habit already has the name. */
export async function renameGroupHabit(ctx: MutationCtx, groupId: Id<'groups'>, userId: Id<'users'>, name: string) {
  const habit = await groupHabit(ctx, groupId, userId);
  if (!habit) return;
  const next = await freeName(ctx, userId, name, habit._id);
  if (next !== habit.name) await ctx.db.patch('habits', habit._id, { name: next, nameLower: next.toLowerCase() });
}
