'use client';

import { useMemo, useState } from 'react';
import { useMutation, useQuery } from 'convex/react';
import { toast } from 'sonner';
import { api } from '@/convex/_generated/api';
import type { Id } from '@/convex/_generated/dataModel';
import { Button } from '@/components/ui/button';
import { HabitList } from '@/components/HabitList';
import { MonthCards } from '@/components/MonthCards';
import { PunchClock } from '@/components/PunchClock';
import { AppHeader } from '@/components/AppHeader';
import { clockTime, longDate, minutesLabel, monthsRange } from '@/lib/dates';
import { errorMessage } from '@/lib/errors';
import { useToday } from '@/lib/use-today';
import { cn } from '@/lib/utils';

const NEW_HABIT_INPUT = 'new-habit';

export default function AppPage() {
  const me = useQuery(api.users.me);
  const habits = useQuery(api.habits.list);
  const current = useQuery(api.timer.current);
  const punchIn = useMutation(api.timer.punchIn);
  const punchOut = useMutation(api.timer.punchOut);

  const [picked, setPicked] = useState<Id<'habits'> | null>(null);
  const [scope, setScope] = useState<'habit' | 'all'>('habit');
  const [busy, setBusy] = useState(false);
  const today = useToday();
  const range = useMemo(() => monthsRange(today, 12), [today]);

  const inList = (id: string | undefined | null) => (id && habits?.some((h) => h._id === id) ? (id as Id<'habits'>) : null);
  const selectedId = inList(picked) ?? inList(current?.habitId) ?? habits?.[0]?._id ?? null;
  const selected = habits?.find((h) => h._id === selectedId) ?? null;

  const days = useQuery(
    api.heatmap.days,
    me ? { ...range, habitId: scope === 'habit' && selectedId ? selectedId : undefined } : 'skip',
  );
  const punches = useQuery(api.timer.recentPunches, me ? {} : 'skip');

  async function run(action: () => Promise<unknown>, done: string) {
    setBusy(true);
    try {
      await action();
      toast(done);
    } catch (err) {
      toast(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  // `me` is null until the first ensureUser lands: still loading, not "empty".
  const loading = !me || habits === undefined || current === undefined;
  const habitName = (id: string) => habits?.find((h) => h._id === id)?.name ?? 'Archived habit';

  return (
    <div className="app-page min-h-svh">
      <AppHeader />

      {/* Phones: clock, habits, cards, punches. Desktop: habits and punches on
          the left, clock and month cards on the right. */}
      <main className="mx-auto grid max-w-[1280px] gap-10 px-5 py-8 sm:px-8 sm:py-12 lg:grid-cols-12 lg:grid-rows-[auto_1fr] lg:gap-x-6 lg:gap-y-12 lg:px-12">
        <div className="lg:col-span-8 lg:col-start-5 lg:row-start-1">
          {loading ? (
            <div role="status" className="hatch-skeleton h-72 border border-hair">
              <span className="sr-only">Loading the clock</span>
            </div>
          ) : selected ? (
            <PunchClock
              habitName={selected.name}
              running={current}
              isSelectedRunning={current?.habitId === selected._id}
              busy={busy}
              onPunchIn={() => void run(() => punchIn({ habitId: selected._id }), `Punched in to ${selected.name}.`)}
              onPunchOut={() => void run(() => punchOut({}), 'Punched out. Today’s slot is updated.')}
            />
          ) : (
            <section className="hatch border border-hair p-4 sm:p-8">
              {/* Text sits on a solid panel above the hatch, never on the lines. */}
              <div className="flex w-fit max-w-full flex-col items-start gap-4 border border-hair bg-paper px-6 py-8 sm:px-8">
                <h2 className="text-[40px] leading-[44px] font-bold tracking-[-0.025em]">Nothing on the clock yet.</h2>
                <p className="text-lead text-ink-2">Add a habit, then punch in when you start.</p>
                <Button variant="accent" size="lg" onClick={() => document.getElementById(NEW_HABIT_INPUT)?.focus()}>
                  Add a habit
                </Button>
              </div>
            </section>
          )}
        </div>

        <div className="lg:col-span-4 lg:col-start-1 lg:row-start-1 lg:self-start">
          {loading ? (
            <div role="status" className="hatch-skeleton h-64 border border-hair">
              <span className="sr-only">Loading habits</span>
            </div>
          ) : (
            <HabitList
              habits={habits}
              selectedId={selectedId}
              runningHabitId={current?.habitId ?? null}
              onSelect={setPicked}
              inputId={NEW_HABIT_INPUT}
            />
          )}
        </div>

        <section
          aria-labelledby="card-title"
          className="flex flex-col gap-6 lg:col-span-8 lg:col-start-5 lg:row-start-2 lg:self-start"
        >
          <div className="flex flex-col gap-3 border-b-2 border-ink pb-2 sm:flex-row sm:items-end sm:justify-between">
            <h2 id="card-title" className="text-h3 font-bold tracking-[-0.015em]">
              Punch cards
            </h2>
            <div role="group" aria-label="Show the cards for" className="flex gap-6">
              {(
                [
                  ['habit', selected ? selected.name : 'This habit'],
                  ['all', 'All habits'],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={scope === value}
                  onClick={() => setScope(value)}
                  className={cn(
                    'min-h-10 border-b-2 text-small font-bold transition-colors duration-(--dur-1) ease-(--ease)',
                    scope === value ? 'border-accent text-ink' : 'border-transparent text-ink-2 hover:text-ink',
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          {days === undefined ? (
            <div role="status" className="hatch-skeleton h-96 border border-hair">
              <span className="sr-only">Loading the cards</span>
            </div>
          ) : (
            <MonthCards
              days={days}
              today={today}
              label={scope === 'habit' && selected ? selected.name : 'All habits'}
            />
          )}
        </section>

        <section
          aria-labelledby="punches-title"
          className="flex flex-col gap-4 lg:col-span-4 lg:col-start-1 lg:row-start-2 lg:self-start"
        >
          <h2 id="punches-title" className="border-b-2 border-ink pb-2 text-h3 font-bold tracking-[-0.015em]">
            Recent punches
          </h2>
          {punches === undefined ? (
            <div role="status" className="hatch-skeleton h-32 border border-hair">
              <span className="sr-only">Loading punches</span>
            </div>
          ) : punches.length === 0 ? (
            <p className="text-body text-ink-2">No punches yet. Your first one shows up here.</p>
          ) : (
            <ul className="flex flex-col divide-y divide-hair border-b border-hair">
              {punches.map((p) => (
                <li key={p._id} className="flex flex-col gap-2 py-3">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="truncate text-body font-bold">{habitName(p.habitId)}</span>
                    <span className="tabular shrink-0 text-small text-ink-2">
                      {p.endedAt ? minutesLabel((p.endedAt - p.startedAt) / 1000) : 'Running'}
                    </span>
                  </div>
                  <div className="micro tabular flex flex-wrap items-center gap-2 text-ink-2">
                    <span>{longDate(new Date(p.startedAt))}</span>
                    <span className="border border-ink px-1.5 py-0.5 text-ink">IN {clockTime(p.startedAt)}</span>
                    {p.endedAt ? (
                      <span className="border border-ink px-1.5 py-0.5 text-ink">OUT {clockTime(p.endedAt)}</span>
                    ) : (
                      <span className="flex items-center gap-2 text-ink">
                        <span className="live-dot" aria-hidden />
                        On the clock
                      </span>
                    )}
                    {p.autoStopped && <span>Stopped at 12 h</span>}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}
