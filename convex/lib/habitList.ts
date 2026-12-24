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
