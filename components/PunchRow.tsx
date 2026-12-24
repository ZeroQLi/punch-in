'use client';

import { useState } from 'react';
import { useMutation } from 'convex/react';
import { AlertTriangle, Pencil } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/convex/_generated/api';
import type { Id } from '@/convex/_generated/dataModel';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { clockTime, longDate, minutesLabel } from '@/lib/dates';
import { errorMessage } from '@/lib/errors';

type Punch = {
  _id: Id<'sessions'>;
  startedAt: number;
  endedAt: number | null;
  autoStopped: boolean;
};

/** "HH:MM" on the same local day as `anchor` (or the next day, if before `after`). */
function atTime(anchor: number, hhmm: string, after?: number): number {
  const [h, m] = hhmm.split(':').map(Number);
  const d = new Date(anchor);
  d.setHours(h, m, 0, 0);
  let ms = d.getTime();
  if (after !== undefined && ms <= after) ms += 24 * 60 * 60 * 1000;
  return ms;
}

/** One stamped punch. Finished punches can be trimmed or deleted. */
export function PunchRow({ punch, habitName }: { punch: Punch; habitName: string }) {
  const trim = useMutation(api.timer.trimSession);
  const remove = useMutation(api.timer.deleteSession);
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [inTime, setInTime] = useState('');
  const [outTime, setOutTime] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function open() {
    setInTime(clockTime(punch.startedAt));
    setOutTime(punch.endedAt ? clockTime(punch.endedAt) : '');
    setError(null);
    setConfirmDelete(false);
    setEditing(true);
  }

  async function onSave(e: React.FormEvent) {
    e.preventDefault();
    if (!punch.endedAt || busy) return;
    const startedAt = atTime(punch.startedAt, inTime);
    const endedAt = atTime(punch.startedAt, outTime, startedAt);
    if (startedAt < punch.startedAt || endedAt > punch.endedAt) {
      setError(`Keep it between ${clockTime(punch.startedAt)} and ${clockTime(punch.endedAt)}. A fix can only shorten a punch.`);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await trim({ sessionId: punch._id, startedAt, endedAt });
      toast('Punch fixed. Your card is updated.');
      setEditing(false);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function onDelete() {
    if (busy) return;
    setBusy(true);
    try {
      await remove({ sessionId: punch._id });
      toast('Punch deleted. Your card is updated.');
    } catch (err) {
      toast(errorMessage(err));
      setBusy(false);
    }
  }

  const errorId = `punch-error-${punch._id}`;

  return (
    <li className="flex flex-col gap-2 py-3">
      <div className="flex items-baseline justify-between gap-3">
        <span className="min-w-0 truncate text-body font-bold">{habitName}</span>
        <span className="flex shrink-0 items-center gap-1">
          <span className="tabular text-small text-ink-2">
            {punch.endedAt ? minutesLabel((punch.endedAt - punch.startedAt) / 1000) : 'Running'}
          </span>
          {punch.endedAt && !editing && (
            <Button variant="ghost" size="icon" aria-label={`Fix this ${habitName} punch`} onClick={open}>
              <Pencil aria-hidden />
            </Button>
          )}
        </span>
      </div>
      <div className="micro tabular flex flex-wrap items-center gap-2 text-ink-2">
        <span>{longDate(new Date(punch.startedAt))}</span>
        <span className="border border-ink px-1.5 py-0.5 text-ink">IN {clockTime(punch.startedAt)}</span>
        {punch.endedAt ? (
          <span className="border border-ink px-1.5 py-0.5 text-ink">OUT {clockTime(punch.endedAt)}</span>
        ) : (
          <span className="flex items-center gap-2 text-ink">
            <span className="live-dot" aria-hidden />
            On the clock
          </span>
        )}
        {punch.autoStopped && <span>Stopped at 12 h</span>}
      </div>

      {editing && punch.endedAt && (
        <form onSubmit={onSave} className="mt-2 flex flex-col gap-3 border border-hair bg-surface p-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-2">
              <Label htmlFor={`in-${punch._id}`}>In</Label>
              <Input
                id={`in-${punch._id}`}
                type="time"
                value={inTime}
                onChange={(e) => setInTime(e.target.value)}
                aria-invalid={!!error}
                aria-describedby={error ? errorId : undefined}
                required
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor={`out-${punch._id}`}>Out</Label>
              <Input
                id={`out-${punch._id}`}
                type="time"
                value={outTime}
                onChange={(e) => setOutTime(e.target.value)}
                aria-invalid={!!error}
                aria-describedby={error ? errorId : undefined}
                required
              />
            </div>
          </div>
          {error ? (
            <p id={errorId} className="flex items-center gap-2 text-small text-accent-ink">
              <AlertTriangle className="size-4 shrink-0 stroke-[1.5]" aria-hidden />
              {error}
            </p>
          ) : (
            <p className="text-small text-ink-2">Forgot to punch out? Move Out back to when you stopped.</p>
          )}
          {confirmDelete ? (
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="destructive" disabled={busy} onClick={() => void onDelete()}>
                Yes, delete it
              </Button>
              <Button type="button" variant="ghost" onClick={() => setConfirmDelete(false)}>
                Keep it
              </Button>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={busy}>
                {busy ? 'Saving' : 'Save'}
              </Button>
              <Button type="button" variant="ghost" onClick={() => setEditing(false)}>
                Cancel
              </Button>
              <Button type="button" variant="destructive" className="ml-auto" onClick={() => setConfirmDelete(true)}>
                Delete punch
              </Button>
            </div>
          )}
        </form>
      )}
    </li>
  );
}
