// Browser-side date helpers. Days are local "YYYY-MM-DD" strings, matching
// what Convex stores in dailyTotals for the user's time zone.

export function dayKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** "07:42" */
export function clockTime(ms: number): string {
  return new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
}

/** Elapsed as "1:02:07" (or "2:07" under an hour). */
export function elapsed(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = String(m).padStart(h > 0 ? 2 : 1, '0');
  const ss = String(s).padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

/** "45 min", "1 h 05 min", "no time" */
export function minutesLabel(seconds: number): string {
  const min = Math.round(seconds / 60);
  if (min <= 0) return seconds > 0 ? 'under 1 min' : 'no time';
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const rest = min % 60;
  return rest === 0 ? `${h} h` : `${h} h ${String(rest).padStart(2, '0')} min`;
}

export function longDate(d: Date): string {
  return d.toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' });
}

// ── Months: one punch card per month ────────────────────────────────────────

export type Month = { year: number; month: number }; // month is 0-11

/** The last `count` months, newest first, ending with the month of `today`. */
export function recentMonths(today: Date, count = 12): Month[] {
  const out: Month[] = [];
  for (let i = 0; i < count; i++) {
    const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
    out.push({ year: d.getFullYear(), month: d.getMonth() });
  }
  return out;
}

export function daysInMonth({ year, month }: Month): Date[] {
  const n = new Date(year, month + 1, 0).getDate();
  return Array.from({ length: n }, (_, i) => new Date(year, month, i + 1));
}

/** Day range covering the last `count` months, for the heatmap query. */
export function monthsRange(today: Date, count = 12): { from: string; to: string } {
  const months = recentMonths(today, count);
  const oldest = months[months.length - 1];
  return {
    from: dayKey(new Date(oldest.year, oldest.month, 1)),
    to: dayKey(new Date(today.getFullYear(), today.getMonth() + 1, 0)),
  };
}

/** Monday-first column (0-6) for a date. */
export function weekdayColumn(d: Date): number {
  return (d.getDay() + 6) % 7;
}

export function monthName({ year, month }: Month, style: 'long' | 'short' = 'long'): string {
  return new Date(year, month, 1).toLocaleDateString('en-US', { month: style });
}

export function sameMonth(a: Month, b: Month): boolean {
  return a.year === b.year && a.month === b.month;
}

/** Compact total for small cards: "45m", "3h", "13h 45m". */
export function shortTotal(seconds: number): string {
  const min = Math.round(seconds / 60);
  if (min <= 0) return '0m';
  if (min < 60) return `${min}m`;
  const h = Math.floor(min / 60);
  const rest = min % 60;
  return rest === 0 ? `${h}h` : `${h}h ${String(rest).padStart(2, '0')}m`;
}

/** This week, Monday to Sunday, as local "YYYY-MM-DD" keys. */
export function weekRange(today: Date): { weekFrom: string; weekTo: string } {
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate() - ((today.getDay() + 6) % 7));
  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6);
  return { weekFrom: dayKey(start), weekTo: dayKey(end) };
}
