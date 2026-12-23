// How dark a day's slot is punched: the primary tint ladder (§2.7), in
// minutes. Text on the two darkest levels switches to on-primary for contrast.

export const LEVELS = [
  { min: 0, fill: 'bg-transparent', text: 'text-ink-2' },
  { min: 1, fill: 'bg-primary-20 border-primary-20', text: 'text-ink' },
  { min: 15, fill: 'bg-primary-40 border-primary-40', text: 'text-ink' },
  { min: 30, fill: 'bg-primary-60 border-primary-60', text: 'text-ink' },
  { min: 60, fill: 'bg-primary-80 border-primary-80', text: 'text-on-primary' },
  { min: 120, fill: 'bg-primary border-primary', text: 'text-on-primary' },
] as const;

export function levelFor(seconds: number): number {
  if (seconds <= 0) return 0;
  const minutes = seconds / 60;
  let level = 1;
  LEVELS.forEach((l, i) => {
    if (i > 0 && minutes >= l.min) level = i;
  });
  return level;
}
