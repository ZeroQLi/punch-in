// @vitest-environment edge-runtime
import { convexTest } from 'convex-test';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import rateLimiter from '@convex-dev/rate-limiter/test';
import { api, internal } from '../convex/_generated/api';
import schema from '../convex/schema';

// Check-ins and the Sunday recap, end to end, with Photon's send API mocked.

const modules = import.meta.glob('../convex/**/*.ts');
const MIN = 60 * 1000;

let sent: { key: string; text: string }[] = [];

beforeEach(() => {
  vi.useFakeTimers();
  process.env.PHOTON_SENDING_ENABLED = 'true';
  process.env.PHOTON_PROJECT_ID = 'pho_prj_test';
  process.env.PHOTON_API_KEY = 'test-key';
  sent = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (_url: string, init: { headers: Record<string, string>; body: string }) => {
      sent.push({ key: init.headers['Idempotency-Key'], text: JSON.parse(init.body).content.text });
      return new Response('{"id":"pho_msg_test"}', { status: 202 });
    }),
  );
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

async function setup() {
  const t = convexTest(schema, modules);
  rateLimiter.register(t);
  const ids = await t.run(async (ctx) => {
    const userId = await ctx.db.insert('users', {
      workosId: 'user_sam',
      name: 'Sam',
      timezone: 'Asia/Dubai',
      phone: '+15550100123',
      photonSpaceId: 'pho_spc_test',
      photonAgentId: 'pho_usr_agent',
    });
    const habitId = await ctx.db.insert('habits', { userId, name: 'Piano', nameLower: 'piano' });
    return { userId, habitId };
  });
  // Run whatever is due: the check-in, then the send it queues.
  const advance = async (ms: number) => {
    vi.advanceTimersByTime(ms);
    await t.finishInProgressScheduledFunctions();
    vi.advanceTimersByTime(1);
    await t.finishInProgressScheduledFunctions();
  };
  return { t, ...ids, sam: t.withIdentity({ subject: 'user_sam' }), advance };
}

describe('check-ins', () => {
  test('text every 30 minutes while punched in, and stop with the punch', async () => {
    vi.setSystemTime(Date.UTC(2026, 11, 22, 14, 0));
    const { habitId, sam, advance } = await setup();
    await sam.mutation(api.timer.punchIn, { habitId });

    await advance(30 * MIN);
    expect(sent.map((s) => s.text)).toEqual([
      '30 min on Piano so far. Text "stop" when you are done, or "mute" to pause these check-ins.',
    ]);
    expect(sent[0].key).toMatch(/^checkin-.+-1$/);

    await advance(30 * MIN);
    expect(sent[1].text).toBe('1 h on Piano so far. Text "stop" when you are done.');

    await sam.mutation(api.timer.punchOut, {});
    await advance(2 * 60 * MIN);
    expect(sent).toHaveLength(2);
  });

  test('"mute" stops the texts but not the punch', async () => {
    vi.setSystemTime(Date.UTC(2026, 11, 22, 14, 0));
    const { t, userId, habitId, sam, advance } = await setup();
    await sam.mutation(api.timer.punchIn, { habitId });
    await t.run((ctx) => ctx.db.patch('users', userId, { textReminders: false }));
    await advance(90 * MIN);
    expect(sent).toHaveLength(0);

    // Unmuting mid-punch picks up at the next check-in.
    await sam.mutation(api.reminders.setTextReminders, { on: true });
    await advance(30 * MIN);
    expect(sent.map((s) => s.text)).toEqual(['2 h on Piano so far. Text "stop" when you are done.']);
  });

  test('nobody is texted before they have texted punchcard', async () => {
    vi.setSystemTime(Date.UTC(2026, 11, 22, 14, 0));
    const { t, userId, habitId, sam, advance } = await setup();
    await t.run((ctx) => ctx.db.patch('users', userId, { photonSpaceId: undefined }));
    await sam.mutation(api.timer.punchIn, { habitId });
    await advance(30 * MIN);
    expect(sent).toHaveLength(0);
  });
});

describe('Sunday recap', () => {
  test('sends your week and your group standing at 19:00 local time', async () => {
    // Sunday 27 December, 15:07 UTC = 19:07 in Dubai.
    vi.setSystemTime(Date.UTC(2026, 11, 27, 15, 7));
    const { t, userId, habitId, advance } = await setup();
    await t.run(async (ctx) => {
      const groupId = await ctx.db.insert('groups', { workosOrgId: 'org_test', name: 'Piano club', weeklyGoalMinutes: 900 });
      const mayaId = await ctx.db.insert('users', { workosId: 'user_maya', name: 'Maya', timezone: 'Asia/Dubai' });
      const mayaHabit = await ctx.db.insert('habits', { userId: mayaId, name: 'Piano club', nameLower: 'piano club', groupId });
      await ctx.db.patch('habits', habitId, { groupId });
      for (const [uid, role] of [[userId, 'owner'], [mayaId, 'member']] as const) {
        await ctx.db.insert('groupMembers', { groupId, userId: uid, role, workosMembershipId: `om_${role}` });
      }
      await ctx.db.insert('dailyTotals', { userId, habitId, day: '2026-12-21', seconds: 3600 });
      await ctx.db.insert('dailyTotals', { userId: mayaId, habitId: mayaHabit, day: '2026-12-22', seconds: 7200 });
    });

    await t.mutation(internal.reminders.weeklyRecaps, {});
    await advance(1);
    await advance(1);
    expect(sent.map((s) => s.text)).toEqual([
      'Your week: 1 h. Piano 1 h. Piano club: 3 h of the 15 h goal, Maya leads. A fresh week starts tomorrow.',
    ]);
    expect(sent[0].key).toBe(`recap-${userId}-2026-12-21`);
  });

  test('skips everyone for whom it is not Sunday evening', async () => {
    vi.setSystemTime(Date.UTC(2026, 11, 27, 9, 7)); // 13:07 in Dubai
    const { t, advance } = await setup();
    await t.mutation(internal.reminders.weeklyRecaps, {});
    await advance(1);
    expect(sent).toHaveLength(0);
  });
});
