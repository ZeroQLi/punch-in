'use client';

import { useEffect, useRef } from 'react';
import { elapsed } from '@/lib/dates';
import { useNow } from '@/lib/use-now';

type Badging = Navigator & {
  setAppBadge?: (n?: number) => Promise<void>;
  clearAppBadge?: () => Promise<void>;
};

/**
 * While a timer runs: the tab title reads "0:42 Reading | punchcard", and the
 * installed app's icon shows the minutes so far (where the browser supports
 * badges). Both go back to normal when the timer stops.
 */
export function useLiveTitle(running: { habitName: string; startedAt: number } | null | undefined) {
  const now = useNow(!!running);
  const baseTitle = useRef<string | null>(null);

  useEffect(() => {
    if (baseTitle.current === null) baseTitle.current = document.title;
    const nav = navigator as Badging;
    if (running) {
      document.title = `${elapsed(now - running.startedAt)} ${running.habitName} | punchcard`;
      const minutes = Math.max(1, Math.floor((now - running.startedAt) / 60_000));
      nav.setAppBadge?.(minutes).catch(() => undefined);
    } else {
      document.title = baseTitle.current ?? 'punchcard';
      nav.clearAppBadge?.().catch(() => undefined);
    }
  }, [running, now]);

  // Leaving the page puts the title back.
  useEffect(
    () => () => {
      if (baseTitle.current !== null) document.title = baseTitle.current;
    },
    [],
  );
}
