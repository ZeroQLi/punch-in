'use client';

import { useMemo, useState } from 'react';
import { MonthCardLarge, MonthCardSmall } from '@/components/MonthCard';
import { recentMonths, sameMonth, type Month } from '@/lib/dates';

// A year of punch cards, newest month first: the chosen month large, the
// other eleven as small cards you can open.
export function MonthCards({
  days,
  today,
  label,
  since,
}: {
  days: { day: string; seconds: number }[];
  today: Date;
  label: string;
  /** The day you joined; earlier days show as no data. */
  since?: string;
}) {
  const months = useMemo(() => recentMonths(today, 12), [today]);
  const byDay = useMemo(() => new Map(days.map((d) => [d.day, d.seconds])), [days]);
  // null means "the newest month", so the card rolls over by itself on the 1st.
  const [picked, setPicked] = useState<Month | null>(null);
  const chosen = picked && months.some((m) => sameMonth(m, picked)) ? picked : months[0];

  return (
    <div className="flex flex-col gap-4">
      <MonthCardLarge month={chosen} byDay={byDay} today={today} label={label} since={since} />
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-3 xl:grid-cols-6">
        {months.map((m) => (
          <MonthCardSmall
            key={`${m.year}-${m.month}`}
            month={m}
            byDay={byDay}
            today={today}
            label={label}
            since={since}
            selected={sameMonth(m, chosen)}
            onSelect={() => setPicked(sameMonth(m, months[0]) ? null : m)}
          />
        ))}
      </div>
    </div>
  );
}
