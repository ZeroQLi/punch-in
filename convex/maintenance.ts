import { internal } from './_generated/api';
import { internalMutation } from './_generated/server';

// Daily housekeeping, run by convex/crons.ts. Each pass is bounded; anything
// left over is picked up the next day.

const DAY_MS = 24 * 60 * 60 * 1000;
const BATCH = 500;

export const cleanup = internalMutation({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();

    // Webhook dedupe rows: Photon retries within hours, so two days is plenty.
    const oldMessages = await ctx.db
      .query('inboundMessages')
      .withIndex('by_creation_time', (q) => q.lt('_creationTime', now - 2 * DAY_MS))
      .take(BATCH);
    for (const row of oldMessages) await ctx.db.delete('inboundMessages', row._id);

    // Removal markers only matter while an older sync could still be running.
    const oldRemovals = await ctx.db
      .query('removedMemberships')
      .withIndex('by_creation_time', (q) => q.lt('_creationTime', now - DAY_MS))
      .take(BATCH);
    for (const row of oldRemovals) await ctx.db.delete('removedMemberships', row._id);

    // Expired link codes. Their shared number goes back to the pool unless
    // someone linked that phone anyway.
    const expired = await ctx.db
      .query('phoneLinks')
      .withIndex('by_expiresAt', (q) => q.lt('expiresAt', now))
      .take(BATCH);
    for (const link of expired) {
      const linked = await ctx.db
        .query('users')
        .withIndex('by_phone', (q) => q.eq('phone', link.handle))
        .first();
      if (!linked) {
        await ctx.scheduler.runAfter(0, internal.photonApi.releaseAssignment, {
          assignmentId: link.photonAssignmentId,
          channel: link.channel ?? 'imessage',
        });
      }
      await ctx.db.delete('phoneLinks', link._id);
    }
  },
});
