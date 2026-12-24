'use client';

import { useState } from 'react';
import {
  daysInMonth,
  dayKey,
  longDate,
  minutesLabel,
  monthName,
  shortTotal,
  weekdayColumn,
  type Month,
} from '@/lib/dates';
import { LEVELS, levelFor } from '@/lib/levels';
import { cn } from '@/lib/utils';

// One month as a time card: a Monday-first grid of slots with the date printed
// in each. A slot fills darker the more time went into that day; today has
// the accent outline; days still to come, or before you joined, are hatched.

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

type Props = {
  month: Month;
  byDay: Map<string, number>;
  today: Date;
  /** Used in labels, e.g. "Piano" or a person's name. */
  label: string;
  /** "YYYY-MM-DD" you joined. Earlier days are no data (hatched), not zero. */
  since?: string;
};

function monthTotals(month: Month, byDay: Map<string, number>) {
  let seconds = 0;
  let days = 0;
  for (const d of daysInMonth(month)) {
    const s = byDay.get(dayKey(d)) ?? 0;
    seconds += s;
    if (s > 0) days++;
  }
  return { seconds, days };
}

function Slots({ month, byDay, today, size, since }: Omit<Props, 'label'> & { size: 'lg' | 'sm' }) {
  const days = daysInMonth(month);
  const todayKey = dayKey(today);
  const lead = weekdayColumn(days[0]);
  return (
    <div className={cn('grid grid-cols-7', size === 'lg' ? 'gap-1 sm:gap-1.5' : 'gap-0.5')}>
      {Array.from({ length: lead }, (_, i) => (
        <span key={`lead-${i}`} aria-hidden />
      ))}
      {days.map((date) => {
        const key = dayKey(date);
        const seconds = byDay.get(key) ?? 0;
        const level = LEVELS[levelFor(seconds)];
        // Days still to come and days before you joined have no data: hatched.
        const future = (date.getTime() > today.getTime() && key !== todayKey) || (!!since && key < since);
        const isToday = key === todayKey;
        return (
          <span
            key={key}
            data-day={future ? undefined : key}
            title={future ? undefined : `${longDate(date)}: ${minutesLabel(seconds)}`}
            className={cn(
              'relative border border-hair',
              level.fill,
              future && 'hatch-fine',
              isToday && 'outline-2 outline-offset-1 outline-accent',
              size === 'lg' ? 'h-10 sm:h-12' : 'aspect-square',
            )}
          >
            {size === 'lg' && (
              <span
                className={cn(
                  'micro tabular absolute top-1 left-1.5 tracking-normal',
                  future ? 'text-ink-2 opacity-60' : level.text,
                )}
              >
                {date.getDate()}
              </span>
            )}
          </span>
        );
      })}
    </div>
  );
}

/** The month you're looking at: dated slots, weekday header, hover readout. */
export function MonthCardLarge({ month, byDay, today, label, since }: Props) {
  const [hovered, setHovered] = useState<string | null>(null);
  const { seconds, days } = monthTotals(month, byDay);
  const hoveredDate = hovered ? new Date(`${hovered}T12:00:00`) : null;

  return (
    <article className="border border-hair bg-surface">
      <header className="flex flex-col gap-1 border-b border-hair px-4 py-4 sm:flex-row sm:items-end sm:justify-between sm:gap-4 sm:px-6">
        <h3 className="text-h3 font-bold tracking-[-0.015em]">
          {monthName(month)} <span className="font-normal text-ink-2">{month.year}</span>
        </h3>
        <p className="sm:text-right">
          <span className="tabular block text-h3 font-bold tracking-[-0.015em]">{minutesLabel(seconds)}</span>
          <span className="micro text-ink-2">
            {days} {days === 1 ? 'day' : 'days'} punched
          </span>
        </p>
      </header>
      <div className="flex flex-col gap-2 px-4 py-4 sm:px-6 sm:py-6">
        <div className="micro grid grid-cols-7 gap-1 text-ink-2 sm:gap-1.5" aria-hidden>
          {WEEKDAYS.map((d, i) => (
            <span key={i} className="pl-1.5">
              {d}
            </span>
          ))}
        </div>
        <div
          role="img"
          aria-label={`${label}, ${monthName(month)} ${month.year}: ${minutesLabel(seconds)} over ${days} days.`}
          onMouseOver={(e) => {
            const key = (e.target as HTMLElement).closest<HTMLElement>('[data-day]')?.dataset.day;
            if (key) setHovered(key);
          }}
          onClick={(e) => {
            const key = (e.target as HTMLElement).closest<HTMLElement>('[data-day]')?.dataset.day;
            if (key) setHovered(key);
          }}
          onMouseLeave={() => setHovered(null)}
        >
          <Slots month={month} byDay={byDay} today={today} size="lg" since={since} />
        </div>
        {/* Keyboard and screen-reader users get every punched day, not just the total. */}
        <ul className="sr-only">
          {daysInMonth(month)
            .filter((d) => (byDay.get(dayKey(d)) ?? 0) > 0)
            .map((d) => (
              <li key={dayKey(d)}>
                {longDate(d)}: {minutesLabel(byDay.get(dayKey(d)) ?? 0)}
              </li>
            ))}
        </ul>
      </div>
      <footer className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-hair px-4 py-3 sm:px-6">
        <p className="min-h-5 text-small text-ink-2" aria-live="polite">
          {hoveredDate ? (
            <>
              <span className="font-bold text-ink">{longDate(hoveredDate)}</span>:{' '}
              {minutesLabel(byDay.get(hovered!) ?? 0)}
            </>
          ) : (
            'Tap or point at a day to see its time.'
          )}
        </p>
        <div className="micro flex items-center gap-1.5 text-ink-2" aria-hidden>
          <span className="mr-1">0</span>
          {LEVELS.map((l, i) => (
            <span key={i} className={cn('size-3 border border-hair', l.fill)} />
          ))}
          <span className="ml-1">2 h+</span>
        </div>
      </footer>
    </article>
  );
}

/** A compact month: no dates, just the shape. Optionally a button. */
export function MonthCardSmall({
  month,
  byDay,
  today,
  label,
  since,
  selected,
  onSelect,
}: Props & { selected?: boolean; onSelect?: () => void }) {
  const { seconds } = monthTotals(month, byDay);
  const days = daysInMonth(month);
  // A whole month before you joined says so, instead of a misleading "0m".
  const beforeJoining = !!since && dayKey(days[days.length - 1]) < since;
  const body = (
    <>
      <span className="flex flex-col">
        <span className={cn('text-small font-bold', selected && 'underline decoration-2 underline-offset-[3px]')}>
          {monthName(month, 'short')}
          {month.month === 0 || today.getFullYear() !== month.year ? (
            <span className="font-normal text-ink-2"> {month.year}</span>
          ) : null}
        </span>
        <span className="tabular text-small text-ink-2">
          {beforeJoining ? 'Before you joined' : shortTotal(seconds)}
        </span>
      </span>
      <Slots month={month} byDay={byDay} today={today} size="sm" since={since} />
    </>
  );

  const className = cn(
    'flex flex-col gap-2 border bg-surface p-2.5 text-left sm:p-3',
    selected ? 'border-ink' : 'border-hair',
  );

  if (!onSelect) {
    return (
      <div
        className={className}
        role="img"
        aria-label={`${label}, ${monthName(month)} ${month.year}: ${minutesLabel(seconds)}.`}
      >
        {body}
      </div>
    );
  }
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      aria-label={`${monthName(month)} ${month.year}: ${minutesLabel(seconds)}. Show this month.`}
      className={cn(className, 'transition-colors duration-(--dur-1) ease-(--ease) hover:bg-wash')}
    >
      {body}
    </button>
  );
}
