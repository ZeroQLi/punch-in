import { defineSchema, defineTable } from 'convex/server';
import { v } from 'convex/values';

export default defineSchema({
  users: defineTable({
    workosId: v.string(),
    name: v.string(),
    // IANA zone from the browser, e.g. "Asia/Dubai". Days on the heatmap are local days.
    timezone: v.string(),
    activeSessionId: v.optional(v.id('sessions')),
    // The phone number (or iMessage handle) linked for text commands.
    // Never logged, never shown to groupmates, never sent to Sentry.
    phone: v.optional(v.string()),
    // The shared Photon number assigned to this person, its assignment id, and
    // the channel it's on. Unset channel means iMessage (rows from before WhatsApp).
    photonNumber: v.optional(v.string()),
    photonAssignmentId: v.optional(v.string()),
    photonChannel: v.optional(v.union(v.literal('imessage'), v.literal('whatsapp'))),
    // The chat to send in, from this person's latest text. Photon ids only. A
    // shared line can message someone once they have texted it, in that chat.
    photonSpaceId: v.optional(v.string()),
    photonAgentId: v.optional(v.string()),
    // Check-in texts while punched in, and the Sunday recap. Unset means on.
    textReminders: v.optional(v.boolean()),
    // Last WorkOS membership sync, so page loads don't each trigger one.
    lastSyncedAt: v.optional(v.number()),
  })
    .index('by_workosId', ['workosId'])
    .index('by_phone', ['phone']),

  habits: defineTable({
    userId: v.id('users'),
    name: v.string(),
    // Lowercased name, used for uniqueness and (later) text commands.
    nameLower: v.string(),
    archived: v.optional(v.boolean()),
    // Set when this habit is the user's habit for a group. Only time on this
    // habit shows on that group's board.
    groupId: v.optional(v.id('groups')),
  })
    .index('by_user_nameLower', ['userId', 'nameLower'])
    // Active habits are stored with `archived` unset.
    .index('by_user_archived', ['userId', 'archived'])
    .index('by_group_user', ['groupId', 'userId']),

  sessions: defineTable({
    userId: v.id('users'),
    habitId: v.id('habits'),
    startedAt: v.number(),
    endedAt: v.optional(v.number()),
    source: v.union(v.literal('web'), v.literal('message')),
    autoStopId: v.optional(v.id('_scheduled_functions')),
    // The next 30-minute check-in text for this session.
    reminderId: v.optional(v.id('_scheduled_functions')),
  })
    .index('by_user', ['userId'])
    .index('by_habit', ['habitId']),

  // One row per habit per local day, written when a session stops.
  dailyTotals: defineTable({
    userId: v.id('users'),
    habitId: v.id('habits'),
    day: v.string(), // YYYY-MM-DD in the user's timezone
    seconds: v.number(),
  })
    .index('by_user_day', ['userId', 'day'])
    .index('by_habit_day', ['habitId', 'day']),

  // Groups mirror WorkOS Organizations; WorkOS is the source of truth.
  groups: defineTable({
    workosOrgId: v.string(),
    name: v.string(),
    // Shared goal for the group habit, Monday to Sunday. Unset means no goal.
    weeklyGoalMinutes: v.optional(v.number()),
  }).index('by_workosOrgId', ['workosOrgId']),

  // Mirrors WorkOS organization memberships. WorkOS role "admin" = owner.
  groupMembers: defineTable({
    groupId: v.id('groups'),
    userId: v.id('users'),
    role: v.union(v.literal('owner'), v.literal('member')),
    workosMembershipId: v.string(),
  })
    .index('by_user', ['userId'])
    .index('by_group_user', ['groupId', 'userId']),

  // Pending WorkOS invitations, so owners can see and revoke them.
  groupInvites: defineTable({
    groupId: v.id('groups'),
    email: v.string(),
    workosInvitationId: v.string(),
    expiresAt: v.number(),
  }).index('by_group_email', ['groupId', 'email']),

  // One-time codes for linking a phone: the user texts "LINK 123456" from
  // `handle` to the Photon number assigned to that handle.
  phoneLinks: defineTable({
    userId: v.id('users'),
    code: v.string(),
    expiresAt: v.number(),
    handle: v.string(),
    photonNumber: v.string(),
    photonAssignmentId: v.string(),
    channel: v.optional(v.union(v.literal('imessage'), v.literal('whatsapp'))),
  })
    .index('by_handle_code', ['handle', 'code'])
    .index('by_user', ['userId'])
    .index('by_expiresAt', ['expiresAt']),

  // Memberships just removed in WorkOS. A membership sync that started before
  // the removal must not add the row back. Cleared daily.
  removedMemberships: defineTable({
    workosMembershipId: v.string(),
  }).index('by_workosMembershipId', ['workosMembershipId']),

  // Photon message ids already handled, so retries never punch twice.
  // Stores no phone number and no message text.
  inboundMessages: defineTable({
    photonMessageId: v.string(),
  }).index('by_photonMessageId', ['photonMessageId']),
});
