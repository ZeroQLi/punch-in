// Local-day helpers. Pure functions so they can be tested without a backend.

const formatters = new Map<string, Intl.DateTimeFormat>();

function formatterFor(timeZone: string): Intl.DateTimeFormat {
  let f = formatters.get(timeZone);
  if (!f) {
    try {
      f = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' });
    } catch {
      f = new Intl.DateTimeFormat('en-CA', { timeZone: 'UTC', year: 'numeric', month: '2-digit', day: '2-digit' });
    }
    formatters.set(timeZone, f);
  }
  return f;
}

/** "YYYY-MM-DD" for the instant `ms` in `timeZone`. */
export function dayKey(ms: number, timeZone: string): string {
  const parts = formatterFor(timeZone).formatToParts(new Date(ms));
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

export function isValidTimeZone(timeZone: string): boolean {
  try {
    new Intl.DateTimeFormat('en-CA', { timeZone });
    return true;
  } catch {
    return false;
  }
}

/**
 * Split [startMs, endMs) into whole seconds per local day.
 * Finds each midnight by binary search, so DST changes are handled.
 */
export function splitByDay(startMs: number, endMs: number, timeZone: string): { day: string; seconds: number }[] {
  const out: { day: string; seconds: number }[] = [];
  let cursor = startMs;
  while (cursor < endMs) {
    const day = dayKey(cursor, timeZone);
    let next = endMs;
    if (dayKey(endMs - 1, timeZone) !== day) {
      // First instant after `cursor` that falls on a later day.
      let lo = cursor;
      let hi = endMs - 1;
      while (hi - lo > 1) {
        const mid = Math.floor((lo + hi) / 2);
        if (dayKey(mid, timeZone) === day) lo = mid;
        else hi = mid;
      }
      next = hi;
    }
    const seconds = Math.round((next - cursor) / 1000);
    if (seconds > 0) out.push({ day, seconds });
    cursor = next;
  }
  return out;
}

/** "18:05" in `timeZone`. */
export function clockTimeIn(ms: number, timeZone: string): string {
  const fmt = (tz: string) =>
    new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  try {
    return fmt(timeZone).format(new Date(ms));
  } catch {
    return fmt('UTC').format(new Date(ms));
  }
}

/** Local weekday (0 = Sunday) and hour (0-23) for the instant `ms` in `timeZone`. */
export function weekdayHour(ms: number, timeZone: string): { weekday: number; hour: number } {
  const fmt = (tz: string) =>
    new Intl.DateTimeFormat('en-US', { timeZone: tz, weekday: 'short', hour: '2-digit', hourCycle: 'h23' });
  let parts: Intl.DateTimeFormatPart[];
  try {
    parts = fmt(timeZone).formatToParts(new Date(ms));
  } catch {
    parts = fmt('UTC').formatToParts(new Date(ms));
  }
  const day = parts.find((p) => p.type === 'weekday')?.value ?? 'Sun';
  const hour = Number(parts.find((p) => p.type === 'hour')?.value ?? 0);
  return { weekday: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(day), hour };
}

/** "47 min", "1 h 05 min", "under 1 min". */
export function durationLabel(seconds: number): string {
  const min = Math.round(seconds / 60);
  if (min <= 0) return 'under 1 min';
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const rest = min % 60;
  return rest === 0 ? `${h} h` : `${h} h ${String(rest).padStart(2, '0')} min`;
}
