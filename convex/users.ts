import { ConvexError, v } from 'convex/values';
import { internal } from './_generated/api';
import { mutation, query } from './_generated/server';
import { getUser } from './lib/auth';
import { isValidTimeZone } from './lib/days';

/** Create or refresh the signed-in user's row. Called once after sign-in. */
export const ensureUser = mutation({
  args: { timezone: v.string() },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new ConvexError('Sign in to continue.');
    const timezone = isValidTimeZone(args.timezone) ? args.timezone : 'UTC';
    // WorkOS access tokens carry no profile, so the sync fills in the name and
    // picks up group memberships (e.g. an invite accepted by email).
    await ctx.scheduler.runAfter(0, internal.workos.syncUser, { workosId: identity.subject });

    const existing = await getUser(ctx);
    if (existing) {
      if (existing.timezone !== timezone) await ctx.db.patch('users', existing._id, { timezone });
      return existing._id;
    }
    return await ctx.db.insert('users', { workosId: identity.subject, name: 'New member', timezone });
  },
});

export const me = query({
  args: {},
  handler: async (ctx) => {
    const user = await getUser(ctx);
    if (!user) return null;
    return { _id: user._id, name: user.name, timezone: user.timezone };
  },
});
