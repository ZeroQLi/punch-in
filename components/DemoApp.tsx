'use client';

import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { toast } from 'sonner';
import { demoDays, seeded } from '@/components/DemoCard';
import { MonthCardLarge } from '@/components/MonthCard';
import { PunchClock } from '@/components/PunchClock';
import { WeeklyGoal } from '@/components/WeeklyGoal';
import { clockTime, dayKey, elapsed, minutesLabel, recentMonths } from '@/lib/dates';
import { splitByDay } from '@/convex/lib/days';
import { useLiveTitle } from '@/lib/use-live-title';
import { useNow } from '@/lib/use-now';

// The whole demo runs in the browser. Your punches are kept in localStorage on
// this device only; the club and its members are made up and simulated.

const STORAGE_KEY = 'punchcard-demo-v1';
const HABIT = 'Reading';
const GOAL_MINUTES = 15 * 60;
const FRIENDS = ['Maya', 'Sam', 'Ana', 'Leo', 'Noor'];

type Session = { startedAt: number; endedAt: number | null };
type Friend = { name: string; weekSeconds: number; runningSince: number | null };

function loadSessions(): Session[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as Session[]) : [];
    return Array.isArray(parsed) ? parsed.slice(-200) : [];
  } catch {
    return [];
  }
}

/** Made-up friends with believable weekly totals; two start the demo punched in. */
function initialFriends(today: Date): Friend[] {
  const rand = seeded(Number(dayKey(today).replace(/-/g, '')));
  const weekday = (today.getDay() + 6) % 7; // Monday = 0
  return FRIENDS.map((name, i) => ({
    name,
    weekSeconds: Math.round((weekday + 1) * (20 + rand() * 40) * 60),
    runningSince: i < 2 ? Date.now() - Math.round((5 + rand() * 40) * 60_000) : null,
  }));
}

export function DemoApp() {
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  if (!mounted) {
    return (
      <div role="status" className="hatch-skeleton h-[480px] border border-hair">
        <span className="sr-only">Loading the demo</span>
      </div>
    );
  }
  return <DemoInner />;
}

function DemoInner() {
  const [today] = useState(() => new Date());
  const [sessions, setSessions] = useState<Session[]>(loadSessions);
  const [friends, setFriends] = useState<Friend[]>(() => initialFriends(today));

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
  }, [sessions]);

  // Every few seconds one friend punches in or out, so the board moves.
  useEffect(() => {
    const id = setInterval(() => {
      setFriends((list) => {
        const i = Math.floor(Math.random() * list.length);
        return list.map((f, j) => {
          if (j !== i) return f;
          if (f.runningSince) {
            return {
              ...f,
              weekSeconds: f.weekSeconds + Math.round((Date.now() - f.runningSince) / 1000),
              runningSince: null,
            };
          }
          return { ...f, runningSince: Date.now() };
        });
      });
    }, 9000);
    return () => clearInterval(id);
  }, []);

  const running = sessions.find((s) => s.endedAt === null) ?? null;
  useLiveTitle(useMemo(() => (running ? { habitName: HABIT, startedAt: running.startedAt } : null), [running]));
  const anyRunning = !!running || friends.some((f) => f.runningSince);
  const now = useNow(anyRunning);

  // Your month: made-up history for past days, plus your real demo punches.
  const tz = useMemo(() => Intl.DateTimeFormat().resolvedOptions().timeZone, []);
  const byDay = useMemo(() => {
    const map = new Map(demoDays(today));
    map.delete(dayKey(today));
    for (const s of sessions) {
      if (s.endedAt === null) continue;
      for (const { day, seconds } of splitByDay(s.startedAt, s.endedAt, tz)) {
        map.set(day, (map.get(day) ?? 0) + seconds);
      }
    }
    return map;
  }, [sessions, today, tz]);

  const yourWeekSeconds = sessions.reduce((sum, s) => {
    const end = s.endedAt ?? now;
    const weekStart = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate() - ((today.getDay() + 6) % 7),
    ).getTime();
    return sum + Math.max(0, (end - Math.max(s.startedAt, weekStart)) / 1000);
  }, 0);
  const clubWeekSeconds =
    yourWeekSeconds +
    friends.reduce((sum, f) => sum + f.weekSeconds + (f.runningSince ? (now - f.runningSince) / 1000 : 0), 0);

  const people = [
    { name: 'You', isYou: true, runningSince: running?.startedAt ?? null, weekSeconds: yourWeekSeconds },
    ...friends.map((f) => ({
      ...f,
      isYou: false,
      weekSeconds: f.weekSeconds + (f.runningSince ? (now - f.runningSince) / 1000 : 0),
    })),
  ];
  const punchedIn = people.filter((p) => p.runningSince);

  return (
    <div className="grid gap-12 lg:grid-cols-12 lg:gap-6">
      <div className="flex flex-col gap-8 lg:col-span-7">
        <PunchClock
          habitName={HABIT}
          running={running ? { habitId: 'demo', habitName: HABIT, startedAt: running.startedAt } : null}
          isSelectedRunning={!!running}
          busy={false}
          onPunchIn={() => {
            setSessions((list) => [...list, { startedAt: Date.now(), endedAt: null }]);
            toast(`Punched in to ${HABIT}. The club board shows you now.`);
          }}
          onPunchOut={() => {
            setSessions((list) => list.map((s) => (s.endedAt === null ? { ...s, endedAt: Date.now() } : s)));
            toast("Punched out. Today's slot and the club's week are updated.");
          }}
        />
        <MonthCardLarge month={recentMonths(today, 1)[0]} byDay={byDay} today={today} label="Your demo reading" />
      </div>

      <aside className="flex flex-col gap-8 lg:col-span-5">
        <div className="flex flex-col gap-2">
          <p className="micro text-ink-2">A made-up group</p>
          <h2 className="text-h2 font-bold tracking-[-0.02em]">Reading club</h2>
          <p className="text-body text-ink-2">Five pretend friends. Punch in and you join them on the board.</p>
        </div>

        <WeeklyGoal goalMinutes={GOAL_MINUTES} weekSeconds={clubWeekSeconds} canEdit={false} />

        <section aria-labelledby="demo-in" className="flex flex-col gap-4">
          <div className="flex items-end justify-between border-b-2 border-ink pb-2">
            <h3 id="demo-in" className="text-h3 font-bold tracking-[-0.015em]">
              Punched in
            </h3>
            <span className="tabular text-small text-ink-2" aria-live="polite">
              {punchedIn.length} of {people.length}
            </span>
          </div>
          <ul className="flex flex-col divide-y divide-hair border-b border-hair">
            {people.map((p) => (
              <li key={p.name} className="flex min-h-14 items-center justify-between gap-3 py-2">
                <span className="flex min-w-0 items-center gap-3">
                  {p.runningSince ? (
                    <span className="live-dot shrink-0" aria-hidden />
                  ) : (
                    <span className="inline-block size-2 shrink-0 rounded-full bg-ink-2" aria-hidden />
                  )}
                  <span className="truncate text-body font-bold">{p.name}</span>
                </span>
                <span className="flex shrink-0 flex-col items-end">
                  <span className="tabular text-body">
                    {p.runningSince ? elapsed(now - p.runningSince) : 'Off the clock'}
                  </span>
                  <span className="micro tabular text-ink-2">
                    {p.runningSince ? `IN ${clockTime(p.runningSince)}, ` : ''}
                    {minutesLabel(p.weekSeconds)} this week
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      </aside>
    </div>
  );
}
