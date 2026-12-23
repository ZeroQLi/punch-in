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
