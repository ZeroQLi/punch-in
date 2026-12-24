'use client';

import { useEffect, useMemo, useState } from 'react';
import { dayKey } from '@/lib/dates';

/**
 * Today's date, kept current. The installed app can stay open for days, so
 * this re-checks every minute and whenever the tab becomes visible again. The
 * returned Date only changes identity when the day changes.
 */
export function useToday(): Date {
  const [key, setKey] = useState(() => dayKey(new Date()));
  useEffect(() => {
    const check = () => setKey(dayKey(new Date()));
    const id = setInterval(check, 60_000);
    document.addEventListener('visibilitychange', check);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', check);
    };
  }, []);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- recompute only when the day changes
  return useMemo(() => new Date(), [key]);
}
