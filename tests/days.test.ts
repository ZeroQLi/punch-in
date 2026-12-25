import { describe, expect, test } from 'vitest';
import { splitByDay, weekdayHour } from '../convex/lib/days';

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

describe('weekdayHour', () => {
  test('reads the local weekday and hour', () => {
    // 2026-12-27 15:00 UTC is Sunday 19:00 in Dubai and Sunday 10:00 in New York.
    const ms = Date.UTC(2026, 11, 27, 15, 0);
    expect(weekdayHour(ms, 'Asia/Dubai')).toEqual({ weekday: 0, hour: 19 });
    expect(weekdayHour(ms, 'America/New_York')).toEqual({ weekday: 0, hour: 10 });
    expect(weekdayHour(ms, 'Not/AZone')).toEqual({ weekday: 0, hour: 15 });
  });
});
