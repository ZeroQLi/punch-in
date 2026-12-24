import { ConvexError, v } from 'convex/values';
import type { Doc, Id } from './_generated/dataModel';
import { internalMutation, internalQuery, mutation, query, type QueryCtx } from './_generated/server';
import { getUser } from './lib/auth';
import { ensureGroupHabit, groupHabit, renameGroupHabit, unlinkGroupHabit } from './lib/groupHabits';

// Reads and mirror writes for groups. Anything that talks to WorkOS lives in
// convex/workos.ts (Node actions), which calls the internal functions here.

const MAX_MEMBERS = 50;
const role = v.union(v.literal('owner'), v.literal('member'));

async function membership(ctx: QueryCtx, groupId: Id<'groups'>, userId: Id<'users'>) {
  return await ctx.db
    .query('groupMembers')
    .withIndex('by_group_user', (q) => q.eq('groupId', groupId).eq('userId', userId))
    .unique();
}

/** The member's running session on their group habit, if any. */
async function runningOnGroup(ctx: QueryCtx, groupId: Id<'groups'>, userId: Id<'users'>) {
  const user = await ctx.db.get('users', userId);
  if (!user?.activeSessionId) return null;
  const session = await ctx.db.get('sessions', user.activeSessionId);
  if (!session || session.endedAt !== undefined) return null;
  const habit = await ctx.db.get('habits', session.habitId);
  if (!habit || habit.groupId !== groupId) return null;
  return { session, habit };
}

/** The caller and their membership, or null if they are not in the group. */
async function memberOf(ctx: QueryCtx, groupId: Id<'groups'>) {
  const user = await getUser(ctx);
  if (!user) return null;
  const member = await membership(ctx, groupId, user._id);
  if (!member) return null;
  return { user, member };
}

/** The signed-in user's groups. */
export const mine = query({
  args: {},
  handler: async (ctx) => {
    const user = await getUser(ctx);
    if (!user) return [];
    const rows = await ctx.db
      .query('groupMembers')
      .withIndex('by_user', (q) => q.eq('userId', user._id))
      .take(MAX_MEMBERS);
    const out = [];
    for (const row of rows) {
      const group = await ctx.db.get('groups', row.groupId);
      if (!group) continue;
      const members = await ctx.db
        .query('groupMembers')
        .withIndex('by_group_user', (q) => q.eq('groupId', group._id))
        .take(MAX_MEMBERS);
      let punchedIn = 0;
      for (const m of members) {
        if (await runningOnGroup(ctx, group._id, m.userId)) punchedIn++;
      }
      out.push({ _id: group._id, name: group.name, role: row.role, memberCount: members.length, punchedIn });
    }
    return out;
  },
});

/**
 * The card rack: every member, whether they're punched in to the group's
 * habit right now, and that habit's daily totals for the range asked for.
 * Time on other habits never shows here.
 */
export const board = query({
  args: {
    groupId: v.string(),
    from: v.string(),
    to: v.string(),
    // This week (Monday to Sunday, in the viewer's time), for the weekly goal.
    weekFrom: v.optional(v.string()),
    weekTo: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    // The id comes from the URL, so a bad or foreign id just returns null.
    const groupId = ctx.db.normalizeId('groups', args.groupId);
    if (!groupId) return null;
    const access = await memberOf(ctx, groupId);
    const group = await ctx.db.get('groups', groupId);
    if (!access || !group) return null;
    const { user, member: me } = access;
    const rows = await ctx.db
      .query('groupMembers')
      .withIndex('by_group_user', (q) => q.eq('groupId', groupId))
      .take(MAX_MEMBERS);

    const members = [];
    for (const row of rows) {
      const u = await ctx.db.get('users', row.userId);
      if (!u) continue;
      const live = await runningOnGroup(ctx, groupId, u._id);
      const running = live ? { habitName: live.habit.name, startedAt: live.session.startedAt } : null;
      const habit = await groupHabit(ctx, groupId, u._id);
      const totals = habit
        ? await ctx.db
            .query('dailyTotals')
            .withIndex('by_habit_day', (q) => q.eq('habitId', habit._id).gte('day', args.from).lte('day', args.to))
            // The board shows one month per member; this also bounds reads for wide ranges.
            .take(62)
        : [];
      const byDay = new Map<string, number>();
      for (const t of totals) byDay.set(t.day, (byDay.get(t.day) ?? 0) + t.seconds);
      let weekSeconds = 0;
      if (habit && args.weekFrom && args.weekTo) {
        const week = await ctx.db
          .query('dailyTotals')
          .withIndex('by_habit_day', (q) => q.eq('habitId', habit._id).gte('day', args.weekFrom!).lte('day', args.weekTo!))
          .take(8);
        weekSeconds = week.reduce((sum, t) => sum + t.seconds, 0);
      }
      members.push({
        userId: u._id,
        name: u.name,
        role: row.role,
        isYou: u._id === user._id,
        // Only your own habit id, so you can punch in from the board.
        habitId: u._id === user._id ? (habit?._id ?? null) : null,
        running,
        weekSeconds,
        days: [...byDay].map(([day, seconds]) => ({ day, seconds })),
      });
    }
    return {
      _id: group._id,
      name: group.name,
      yourRole: me.role,
      weeklyGoalMinutes: group.weeklyGoalMinutes ?? null,
      weekSeconds: members.reduce((sum, m) => sum + m.weekSeconds, 0),
      members,
    };
  },
});

/** Owners set (or clear, with null) the group's weekly goal, in minutes. */
export const setWeeklyGoal = mutation({
  args: { groupId: v.id('groups'), minutes: v.union(v.number(), v.null()) },
  handler: async (ctx, args) => {
    const access = await memberOf(ctx, args.groupId);
    if (!access) throw new ConvexError('You are not in this group.');
    if (access.member.role !== 'owner') throw new ConvexError('Only the group owner can set the weekly goal.');
    if (args.minutes !== null && (!Number.isFinite(args.minutes) || args.minutes < 60 || args.minutes > 500 * 60)) {
      throw new ConvexError('Set a goal between 1 and 500 hours a week.');
    }
    await ctx.db.patch('groups', args.groupId, {
      weeklyGoalMinutes: args.minutes === null ? undefined : Math.round(args.minutes),
    });
  },
});

/** Pending invitations. Owners only. */
export const invites = query({
  args: { groupId: v.id('groups') },
  handler: async (ctx, args) => {
    const access = await memberOf(ctx, args.groupId);
    if (access?.member.role !== 'owner') return [];
    const rows = await ctx.db
      .query('groupInvites')
      .withIndex('by_group_email', (q) => q.eq('groupId', args.groupId))
      .take(MAX_MEMBERS);
    return rows.map((r) => ({ _id: r._id, email: r.email, expiresAt: r.expiresAt }));
  },
});

// ── Internal: used by convex/workos.ts ─────────────────────────────────────

export const userByWorkosId = internalQuery({
  args: { workosId: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query('users')
      .withIndex('by_workosId', (q) => q.eq('workosId', args.workosId))
      .unique();
  },
});

/** The caller's group, membership and (for owners) every member's WorkOS ids. */
export const access = internalQuery({
  args: { groupId: v.id('groups'), workosId: v.string() },
  handler: async (ctx, args) => {
    const user = await ctx.db
      .query('users')
      .withIndex('by_workosId', (q) => q.eq('workosId', args.workosId))
      .unique();
    const group = await ctx.db.get('groups', args.groupId);
    if (!user || !group) throw new ConvexError('That group no longer exists.');
    const member = await membership(ctx, group._id, user._id);
    if (!member) throw new ConvexError('You are not in this group.');
    const members = await ctx.db
      .query('groupMembers')
      .withIndex('by_group_user', (q) => q.eq('groupId', group._id))
      .take(MAX_MEMBERS);
    const pendingInvites = (
      await ctx.db
        .query('groupInvites')
        .withIndex('by_group_email', (q) => q.eq('groupId', group._id))
        .take(MAX_MEMBERS)
    ).length;
    return { user, group, member, members, pendingInvites };
  },
});

export const inviteById = internalQuery({
  args: { inviteId: v.id('groupInvites') },
  handler: async (ctx, args) => await ctx.db.get('groupInvites', args.inviteId),
});

export const insertGroup = internalMutation({
  args: { workosOrgId: v.string(), name: v.string(), userId: v.id('users'), workosMembershipId: v.string() },
  handler: async (ctx, args) => {
    const groupId = await ctx.db.insert('groups', { workosOrgId: args.workosOrgId, name: args.name });
    await ctx.db.insert('groupMembers', {
      groupId,
      userId: args.userId,
      role: 'owner',
      workosMembershipId: args.workosMembershipId,
    });
    await ensureGroupHabit(ctx, (await ctx.db.get('groups', groupId))!, args.userId);
    return groupId;
  },
});

export const renameGroup = internalMutation({
  args: { groupId: v.id('groups'), name: v.string() },
  handler: async (ctx, args) => {
    await ctx.db.patch('groups', args.groupId, { name: args.name });
    const members = await ctx.db
      .query('groupMembers')
      .withIndex('by_group_user', (q) => q.eq('groupId', args.groupId))
      .take(MAX_MEMBERS);
    for (const m of members) await renameGroupHabit(ctx, args.groupId, m.userId, args.name);
  },
});

export const deleteGroup = internalMutation({
  args: { groupId: v.id('groups') },
  handler: async (ctx, args) => {
    const members = await ctx.db
      .query('groupMembers')
      .withIndex('by_group_user', (q) => q.eq('groupId', args.groupId))
      .take(MAX_MEMBERS);
    for (const row of members) {
      await unlinkGroupHabit(ctx, args.groupId, row.userId);
      await ctx.db.delete('groupMembers', row._id);
    }
    const invites = await ctx.db
      .query('groupInvites')
      .withIndex('by_group_email', (q) => q.eq('groupId', args.groupId))
      .take(MAX_MEMBERS * 2);
    for (const row of invites) await ctx.db.delete('groupInvites', row._id);
    await ctx.db.delete('groups', args.groupId);
  },
});

export const removeMember = internalMutation({
  args: { groupId: v.id('groups'), userId: v.id('users') },
  handler: async (ctx, args) => {
    const row = await membership(ctx, args.groupId, args.userId);
    if (row) {
      await ctx.db.delete('groupMembers', row._id);
      // A sync that read WorkOS before this removal must not add the row back.
      await ctx.db.insert('removedMemberships', { workosMembershipId: row.workosMembershipId });
    }
    await unlinkGroupHabit(ctx, args.groupId, args.userId);
  },
});

export const insertInvite = internalMutation({
  args: { groupId: v.id('groups'), email: v.string(), workosInvitationId: v.string(), expiresAt: v.number() },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query('groupInvites')
      .withIndex('by_group_email', (q) => q.eq('groupId', args.groupId).eq('email', args.email))
      .unique();
    if (existing) await ctx.db.delete('groupInvites', existing._id);
    await ctx.db.insert('groupInvites', args);
  },
});

export const deleteInvite = internalMutation({
  args: { inviteId: v.id('groupInvites') },
  handler: async (ctx, args) => {
    if (await ctx.db.get('groupInvites', args.inviteId)) await ctx.db.delete('groupInvites', args.inviteId);
  },
});

/**
 * Make Convex match the user's WorkOS memberships: add or update rows for
 * groups we know, drop rows WorkOS no longer has, clear their accepted invites.
 */
export const applyMemberships = internalMutation({
  args: {
    userId: v.id('users'),
    name: v.string(),
    email: v.optional(v.string()),
    // When the action read WorkOS. Rows changed after this are left alone.
    fetchedAt: v.number(),
    memberships: v.array(v.object({ workosOrgId: v.string(), workosMembershipId: v.string(), role })),
  },
  handler: async (ctx, args) => {
    const user = await ctx.db.get('users', args.userId);
    if (user && user.name !== args.name) await ctx.db.patch('users', args.userId, { name: args.name });
    const keep = new Set<Id<'groups'>>();
    for (const m of args.memberships) {
      const group = await ctx.db
        .query('groups')
        .withIndex('by_workosOrgId', (q) => q.eq('workosOrgId', m.workosOrgId))
        .unique();
      if (!group) continue;
      keep.add(group._id);
      const row = await membership(ctx, group._id, args.userId);
      const removed = await ctx.db
        .query('removedMemberships')
        .withIndex('by_workosMembershipId', (q) => q.eq('workosMembershipId', m.workosMembershipId))
        .first();
      if (removed && !row) continue; // removed after this sync read WorkOS
      if (row) {
        if (row.role !== m.role || row.workosMembershipId !== m.workosMembershipId) {
          await ctx.db.patch('groupMembers', row._id, { role: m.role, workosMembershipId: m.workosMembershipId });
        }
      } else {
        await ctx.db.insert('groupMembers', {
          groupId: group._id,
          userId: args.userId,
          role: m.role,
          workosMembershipId: m.workosMembershipId,
        });
      }
      // Joining (or already being in) a group means having its habit.
      await ensureGroupHabit(ctx, group, args.userId);
      if (args.email) {
        const invite = await ctx.db
          .query('groupInvites')
          .withIndex('by_group_email', (q) => q.eq('groupId', group._id).eq('email', args.email!))
          .unique();
        if (invite) await ctx.db.delete('groupInvites', invite._id);
      }
    }
    const rows: Doc<'groupMembers'>[] = await ctx.db
      .query('groupMembers')
      .withIndex('by_user', (q) => q.eq('userId', args.userId))
      .take(MAX_MEMBERS);
    for (const row of rows) {
      // Rows created after the sync read WorkOS (e.g. a group just made) stay.
      if (!keep.has(row.groupId) && row._creationTime <= args.fetchedAt) {
        await ctx.db.delete('groupMembers', row._id);
        await unlinkGroupHabit(ctx, row.groupId, args.userId);
      }
    }
  },
});
