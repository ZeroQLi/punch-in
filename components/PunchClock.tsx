'use client';

import { LogIn, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { clockTime, elapsed } from '@/lib/dates';
import { useNow } from '@/lib/use-now';

type Running = { habitId: string; habitName: string; startedAt: number };

/**
 * The clock face. Shows the selected habit; if a different habit is running,
 * it says so, and punching in here punches out of that one first.
 */
export function PunchClock({
  habitName,
  running,
  isSelectedRunning,
  busy,
  onPunchIn,
  onPunchOut,
}: {
  habitName: string;
  running: Running | null;
  isSelectedRunning: boolean;
  busy: boolean;
  onPunchIn: () => void;
  onPunchOut: () => void;
}) {
  const now = useNow(running !== null);
  const shown = isSelectedRunning && running ? now - running.startedAt : 0;

  return (
    <section aria-labelledby="clock-habit" className="border border-hair bg-surface">
      <div className="flex items-center justify-between gap-4 border-b border-hair px-6 py-3">
        <h2 id="clock-habit" className="text-h3 font-bold tracking-[-0.015em]">
          {habitName}
        </h2>
        {isSelectedRunning ? (
          <span className="micro flex items-center gap-2 text-ink">
            <span className="live-dot" aria-hidden />
            Punched in
          </span>
        ) : (
          <span className="micro flex items-center gap-2 text-ink-2">
            <span className="inline-block size-2 rounded-full bg-ink-2" aria-hidden />
            Off the clock
          </span>
        )}
      </div>

      <div className="flex flex-col gap-8 px-6 py-8 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-3">
          <p
            className="tabular text-display font-bold tracking-[-0.045em]"
            role="timer"
            aria-label={isSelectedRunning ? `Elapsed time ${elapsed(shown)}` : 'Not running'}
          >
            {elapsed(shown)}
          </p>
          <p className="micro tabular text-ink-2">
            {isSelectedRunning && running ? (
              <span className="border border-ink px-2 py-1 text-ink">IN {clockTime(running.startedAt)}</span>
            ) : running ? (
              <>Punched in to {running.habitName} since {clockTime(running.startedAt)}</>
            ) : (
              <>Stops by itself after 12 hours</>
            )}
          </p>
        </div>

        {isSelectedRunning ? (
          <Button size="xl" onClick={onPunchOut} disabled={busy}>
            <LogOut aria-hidden />
            Punch out
          </Button>
        ) : (
          <Button size="xl" variant="accent" onClick={onPunchIn} disabled={busy}>
            <LogIn aria-hidden />
            {running ? `Switch to ${habitName}` : 'Punch in'}
          </Button>
        )}
      </div>
    </section>
  );
}
