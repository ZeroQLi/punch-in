// Text commands, parsed without any Convex dependencies so they can be tested.

export type Command =
  | { kind: 'start'; habit: string }
  | { kind: 'create'; habit: string }
  | { kind: 'week' }
  | { kind: 'mute' }
  | { kind: 'unmute' }
  | { kind: 'stop' }
  | { kind: 'status' }
  | { kind: 'help' }
  | { kind: 'link'; code: string }
  | { kind: 'unknown' };

export function parseCommand(raw: string): Command {
  const text = raw
    .trim()
    .replace(/[.!?]+$/, '')
    .replace(/\s+/g, ' ');
  const lower = text.toLowerCase();

  const link = /^link\s*(\d{6})$/.exec(lower);
  if (link) return { kind: 'link', code: link[1] };

  if (/^(stop|out|punch out|clock out|done)$/.test(lower)) return { kind: 'stop' };
  if (/^(status|now|\?)$/.test(lower)) return { kind: 'status' };
  if (/^(week|this week|weekly)$/.test(lower)) return { kind: 'week' };
  if (/^(mute|quiet|reminders off|check-?ins off)$/.test(lower)) return { kind: 'mute' };
  if (/^(unmute|reminders on|check-?ins on)$/.test(lower)) return { kind: 'unmute' };

  const create = /^(?:create|add|new)(?: habit)?\s+(.+)$/i.exec(text);
  if (create) {
    const habit = create[1].trim();
    if (habit.length > 0 && habit.length <= 40) return { kind: 'create', habit };
  }
  if (/^(help|commands|hi|hello)$/.test(lower)) return { kind: 'help' };

  const start = /^(?:start|in|punch in|clock in)(?: to)?\s+(.+)$/i.exec(text);
  if (start) {
    const habit = start[1].trim();
    if (habit.length > 0 && habit.length <= 40) return { kind: 'start', habit };
  }
  return { kind: 'unknown' };
}

/** Phone numbers keep + and digits; email-style iMessage handles are lowercased. */
export function normalizeHandle(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.includes('@')) return trimmed.toLowerCase();
  const digits = trimmed.replace(/[^\d+]/g, '');
  if (digits.startsWith('+')) return `+${digits.slice(1).replace(/\+/g, '')}`;
  // "00" is the international prefix outside North America: 00971... = +971...
  if (digits.startsWith('00')) return `+${digits.slice(2)}`;
  return digits;
}

export const HELP_TEXT =
  'punchcard commands: "start <habit>" to punch in, "stop" to punch out, "status" for today, "week" for this week, "create <habit>" to add one, "mute" to pause check-ins. Example: start piano';
