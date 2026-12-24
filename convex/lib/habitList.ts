import { ConvexError } from 'convex/values';
import type { Doc, Id } from '../_generated/dataModel';
import type { MutationCtx, QueryCtx } from '../_generated/server';

export const MAX_HABITS = 24;

/**
 * A user's active habits, read from the archived index so archived ones never
 * crowd them out. New writes leave `archived` unset; `false` is read too for
 * rows written before that.
 */
export async function activeHabits(ctx: QueryCtx | MutationCtx, userId: Id<'users'>): Promise<Doc<'habits'>[]> {
  const unset = await ctx.db
    .query('habits')
    .withIndex('by_user_archived', (q) => q.eq('userId', userId).eq('archived', undefined))
    .take(MAX_HABITS + 10);
  const restored = await ctx.db
    .query('habits')
    .withIndex('by_user_archived', (q) => q.eq('userId', userId).eq('archived', false))
    .take(MAX_HABITS + 10);
  return [...unset, ...restored].sort((a, b) => a.nameLower.localeCompare(b.nameLower));
}

/** The user's habit with this name, active or archived (names are unique per user). */
export async function habitNamed(ctx: QueryCtx | MutationCtx, userId: Id<'users'>, name: string) {
  return await ctx.db
    .query('habits')
    .withIndex('by_user_nameLower', (q) => q.eq('userId', userId).eq('nameLower', name.toLowerCase()))
    .first();
}

export function cleanName(name: string): string {
  const trimmed = name.trim().replace(/\s+/g, ' ');
  if (trimmed.length < 1 || trimmed.length > 32) {
    throw new ConvexError('Use 1 to 32 characters for the habit name.');
  }
  return trimmed;
}

/**
 * Add a habit for this user (the web form and the "create" text command both
 * use this). Re-adding an archived habit's name brings it back, with history.
 */
export async function createHabitFor(ctx: MutationCtx, userId: Id<'users'>, rawName: string) {
  const name = cleanName(rawName);
  const existing = await habitNamed(ctx, userId, name);
  if (existing && !existing.archived) throw new ConvexError(`You already track ${existing.name}.`);
  const count = (await activeHabits(ctx, userId)).length;
  if (count >= MAX_HABITS) throw new ConvexError(`You can track up to ${MAX_HABITS} habits.`);
  if (existing) {
    await ctx.db.patch('habits', existing._id, { archived: undefined, name });
    return { id: existing._id, name, restored: true };
  }
  const id = await ctx.db.insert('habits', { userId, name, nameLower: name.toLowerCase() });
  return { id, name, restored: false };
}
