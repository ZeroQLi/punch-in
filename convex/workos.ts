'use node';

import { WorkOS } from '@workos-inc/node';
import { ConvexError, v } from 'convex/values';
import { internal } from './_generated/api';
import type { Id } from './_generated/dataModel';
import { action, env, internalAction, type ActionCtx } from './_generated/server';
import { reportError } from './lib/sentry';

// Groups are WorkOS Organizations. Every change goes to WorkOS first, then the
// Convex mirror (convex/groups.ts) is updated so the board stays live.
// WorkOS role "admin" is shown as "owner" in the app.

const OWNER_ROLE = 'admin';
const MEMBER_ROLE = 'member';
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function workos() {
  return new WorkOS(env.WORKOS_API_KEY, { clientId: env.WORKOS_CLIENT_ID });
}

function cleanName(name: string): string {
  const trimmed = name.trim().replace(/\s+/g, ' ');
  if (trimmed.length < 1 || trimmed.length > 40) throw new ConvexError('Use 1 to 40 characters for the group name.');
  return trimmed;
}

/** Turn WorkOS API failures into a sentence the user can act on. */
async function call<T>(what: string, fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    if (error instanceof ConvexError) throw error;
    console.error(`WorkOS ${what} failed`, error instanceof Error ? error.message : error);
    await reportError(error, { where: 'workos', tags: { action: what } });
    throw new ConvexError(`Could not ${what}. Try again in a moment.`);
  }
}

async function identity(ctx: ActionCtx) {
  const id = await ctx.auth.getUserIdentity();
  if (!id) throw new ConvexError('Sign in to continue.');
  return id;
}

async function ownerAccess(ctx: ActionCtx, groupId: Id<'groups'>) {
  const id = await identity(ctx);
  const access = await ctx.runQuery(internal.groups.access, { groupId, workosId: id.subject });
  if (access.member.role !== 'owner') throw new ConvexError('Only the group owner can do that.');
  return { id, ...access };
}

export const createGroup = action({
  args: { name: v.string() },
  handler: async (ctx, args): Promise<Id<'groups'>> => {
    const id = await identity(ctx);
    const name = cleanName(args.name);
    const user = await ctx.runQuery(internal.groups.userByWorkosId, { workosId: id.subject });
    if (!user) throw new ConvexError('Open your card once before creating a group.');
    const w = workos();
    const org = await call('create the group', () => w.organizations.createOrganization({ name }));
    try {
      const membership = await call('add you to the group', () =>
        w.userManagement.createOrganizationMembership({
          organizationId: org.id,
          userId: id.subject,
          roleSlug: OWNER_ROLE,
        }),
      );
      return await ctx.runMutation(internal.groups.insertGroup, {
        workosOrgId: org.id,
        name,
        userId: user._id,
        workosMembershipId: membership.id,
      });
    } catch (error) {
      // Don't leave an empty organization behind in WorkOS.
      await w.organizations
        .deleteOrganization(org.id)
        .catch((e) => reportError(e, { where: 'workos.createGroup.cleanup' }));
      throw error;
    }
  },
});

export const renameGroup = action({
  args: { groupId: v.id('groups'), name: v.string() },
  handler: async (ctx, args) => {
    const { group } = await ownerAccess(ctx, args.groupId);
    const name = cleanName(args.name);
    await call('rename the group', () =>
      workos().organizations.updateOrganization({ organization: group.workosOrgId, name }),
    );
    await ctx.runMutation(internal.groups.renameGroup, { groupId: group._id, name });
  },
});

export const invite = action({
  args: { groupId: v.id('groups'), email: v.string() },
  handler: async (ctx, args) => {
    const { id, group, members, pendingInvites } = await ownerAccess(ctx, args.groupId);
    const email = args.email.trim().toLowerCase();
    if (!EMAIL.test(email)) throw new ConvexError('Enter an email address like name@example.com.');
    if (members.length + pendingInvites >= 50) {
      throw new ConvexError('A group can have up to 50 people, counting pending invites.');
    }
    const invitation = await call('send the invite', () =>
      workos().userManagement.sendInvitation({
        email,
        organizationId: group.workosOrgId,
        inviterUserId: id.subject,
        roleSlug: MEMBER_ROLE,
      }),
    );
    await ctx.runMutation(internal.groups.insertInvite, {
      groupId: group._id,
      email,
      workosInvitationId: invitation.id,
      expiresAt: new Date(invitation.expiresAt).getTime(),
    });
  },
});

export const revokeInvite = action({
  args: { inviteId: v.id('groupInvites') },
  handler: async (ctx, args) => {
    const invite = await ctx.runQuery(internal.groups.inviteById, { inviteId: args.inviteId });
    if (!invite) return;
    await ownerAccess(ctx, invite.groupId);
    await call('cancel the invite', () => workos().userManagement.revokeInvitation(invite.workosInvitationId));
    await ctx.runMutation(internal.groups.deleteInvite, { inviteId: invite._id });
  },
});

export const removeMember = action({
  args: { groupId: v.id('groups'), userId: v.id('users') },
  handler: async (ctx, args) => {
    const { user, members } = await ownerAccess(ctx, args.groupId);
    if (args.userId === user._id) throw new ConvexError('To leave a group you own, use Leave group.');
    const target = members.find((m) => m.userId === args.userId);
    if (!target) return;
    await call('remove them', () => workos().userManagement.deleteOrganizationMembership(target.workosMembershipId));
    await ctx.runMutation(internal.groups.removeMember, { groupId: args.groupId, userId: args.userId });
  },
});

/** Members leave. An owner can only leave when alone, which deletes the group. */
export const leaveGroup = action({
  args: { groupId: v.id('groups') },
  handler: async (ctx, args) => {
    const id = await identity(ctx);
    const { user, group, member, members } = await ctx.runQuery(internal.groups.access, {
      groupId: args.groupId,
      workosId: id.subject,
    });
    const w = workos();
    if (member.role === 'owner') {
      if (members.length > 1) throw new ConvexError('You own this group. Remove the other members first.');
      await call('delete the group', () => w.organizations.deleteOrganization(group.workosOrgId));
      await ctx.runMutation(internal.groups.deleteGroup, { groupId: group._id });
      return;
    }
    await call('leave the group', () => w.userManagement.deleteOrganizationMembership(member.workosMembershipId));
    await ctx.runMutation(internal.groups.removeMember, { groupId: group._id, userId: user._id });
  },
});

/** Pull the user's memberships from WorkOS. Runs after every sign-in. */
export const syncUser = internalAction({
  args: { workosId: v.string() },
  handler: async (ctx, args) => {
    const user = await ctx.runQuery(internal.groups.userByWorkosId, { workosId: args.workosId });
    if (!user) return;
    const fetchedAt = Date.now();
    try {
      const w = workos();
      const profile = await w.userManagement.getUser(args.workosId);
      // Groupmates see a first name, never the full email address.
      const name = profile.firstName?.trim() || profile.email.split('@')[0];
      const list = await w.userManagement.listOrganizationMemberships({
        userId: args.workosId,
        statuses: ['active'],
      });
      const all = await list.autoPagination();
      await ctx.runMutation(internal.groups.applyMemberships, {
        userId: user._id,
        name,
        fetchedAt,
        email: profile.email.toLowerCase(),
        memberships: all.map((m) => ({
          workosOrgId: m.organizationId,
          workosMembershipId: m.id,
          role: m.role.slug === OWNER_ROLE ? ('owner' as const) : ('member' as const),
        })),
      });
    } catch (error) {
      await reportError(error, { where: 'workos.syncUser' });
    }
  },
});
