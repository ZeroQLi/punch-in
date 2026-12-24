import { ConvexError, v } from 'convex/values';
import { internal } from './_generated/api';
import { mutation, query } from './_generated/server';
import { getUser } from './lib/auth';
import { dayKey, isValidTimeZone } from './lib/days';

const SYNC_EVERY_MS = 2 * 60 * 1000;

/** Create or refresh the signed-in user's row. Called on signed-in pages. */
export const ensureUser = mutation({
  args: { timezone: v.string() },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new ConvexError('Sign in to continue.');
    const timezone = isValidTimeZone(args.timezone) ? args.timezone : 'UTC';
    // WorkOS access tokens carry no profile, so the sync fills in the name and
    // picks up group memberships (e.g. an invite accepted by email). At most
    // once every two minutes per user, not on every page load.
    const now = Date.now();
    const existing = await getUser(ctx);
    const due = !existing?.lastSyncedAt || now - existing.lastSyncedAt > SYNC_EVERY_MS;
    if (due) await ctx.scheduler.runAfter(0, internal.workos.syncUser, { workosId: identity.subject });

    if (existing) {
      const patch: { timezone?: string; lastSyncedAt?: number } = {};
      if (existing.timezone !== timezone) patch.timezone = timezone;
      if (due) patch.lastSyncedAt = now;
      if (Object.keys(patch).length) await ctx.db.patch('users', existing._id, patch);
      return existing._id;
    }
    return await ctx.db.insert('users', { workosId: identity.subject, name: 'New member', timezone, lastSyncedAt: now });
  },
});

export const me = query({
  args: {},
  handler: async (ctx) => {
    const user = await getUser(ctx);
    if (!user) return null;
    // The day you joined: earlier days on your cards show as "no data", not zero.
    return { _id: user._id, name: user.name, timezone: user.timezone, joinedDay: dayKey(user._creationTime, user.timezone) };
  },
});
