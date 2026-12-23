import { describe, expect, test } from 'vitest';
import { splitByDay } from '../convex/lib/days';

// The one rule worth a test on Day 1: time is credited to the right local day.
describe('splitByDay', () => {
  test('a session across midnight in Dubai splits into two local days', () => {
    // 23:30 → 00:45 Asia/Dubai (UTC+4) on 22/23 Dec 2026
    const start = Date.UTC(2026, 11, 22, 19, 30);
    const end = Date.UTC(2026, 11, 22, 20, 45);
    expect(splitByDay(start, end, 'Asia/Dubai')).toEqual([
      { day: '2026-12-22', seconds: 30 * 60 },
      { day: '2026-12-23', seconds: 45 * 60 },
    ]);
  });

  test('a session inside one day stays whole', () => {
    const start = Date.UTC(2026, 11, 22, 8, 0);
    const end = Date.UTC(2026, 11, 22, 8, 49);
    expect(splitByDay(start, end, 'UTC')).toEqual([{ day: '2026-12-22', seconds: 49 * 60 }]);
  });
});
