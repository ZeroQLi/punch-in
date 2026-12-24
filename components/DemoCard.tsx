'use client';

import { useMemo, useSyncExternalStore } from 'react';
import { MonthCardSmall } from '@/components/MonthCard';
import { daysInMonth, dayKey, recentMonths } from '@/lib/dates';

// Made-up practice data for the landing page. Seeded, so every visitor sees
// the same shape: patchy at first, a missed week in summer, steadier lately.

export function seeded(seed: number) {
  let t = seed;
  return () => {
    t = (t + 0x6d2b79f5) | 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export function demoDays(today: Date) {
  const rand = seeded(1207);
  const months = recentMonths(today, 12).reverse(); // oldest first
  const out = new Map<string, number>();
  months.forEach((month, m) => {
    const progress = m / months.length; // 0 → 1 across the year
    const awayWeek = m === 7; // a quiet stretch in one month
    for (const date of daysInMonth(month)) {
      if (date > today) continue;
      if (awayWeek && date.getDate() >= 10 && date.getDate() <= 18) continue;
      const weekend = date.getDay() === 0 || date.getDay() === 6;
      const chance = 0.35 + progress * 0.5 + (weekend ? 0.1 : 0);
      if (rand() > chance) continue;
      const base = weekend ? 40 : 20;
      const minutes = Math.round(base + rand() * (30 + progress * 70));
      out.set(dayKey(date), minutes * 60);
    }
  });
  return out;
}

export function DemoCard() {
  // "Today" only exists in the browser; the server renders the hatch placeholder.
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const today = useMemo(() => (mounted ? new Date() : null), [mounted]);

  const byDay = useMemo(() => (today ? demoDays(today) : new Map<string, number>()), [today]);

  if (!today) {
    return <div className="hatch-skeleton h-[260px] w-full border border-hair sm:h-[200px] lg:h-[120px]" aria-hidden />;
  }
  // A year of made-up piano practice, one card per month, newest first.
  return (
    <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-12">
      {recentMonths(today, 12).map((m) => (
        <MonthCardSmall key={`${m.year}-${m.month}`} month={m} byDay={byDay} today={today} label="Demo piano habit" />
      ))}
    </div>
  );
}
