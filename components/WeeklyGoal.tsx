'use client';

import { useState } from 'react';
import { AlertTriangle, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { minutesLabel } from '@/lib/dates';
import { errorMessage } from '@/lib/errors';
import { cn } from '@/lib/utils';

const SLOTS = 20; // each slot is 5% of the goal

/**
 * The group's shared weekly goal as a strip of punch slots. Owners can set,
 * change or clear it; everyone else just sees progress.
 */
export function WeeklyGoal({
  goalMinutes,
  weekSeconds,
  canEdit,
  onSave,
}: {
  goalMinutes: number | null;
  weekSeconds: number;
  canEdit: boolean;
  onSave?: (minutes: number | null) => Promise<void>;
}) {
  const [editing, setEditing] = useState(false);
  const [hours, setHours] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const goalSeconds = (goalMinutes ?? 0) * 60;
  const share = goalSeconds > 0 ? Math.min(1, weekSeconds / goalSeconds) : 0;
  const filled = Math.floor(share * SLOTS);
  const met = goalSeconds > 0 && weekSeconds >= goalSeconds;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!onSave || busy) return;
    const value = Number(hours);
    if (!Number.isFinite(value) || value < 1 || value > 500) {
      setError('Enter between 1 and 500 hours.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onSave(Math.round(value * 60));
      setEditing(false);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby="goal-title" className="flex flex-col gap-4">
      <div className="flex items-end justify-between border-b-2 border-ink pb-2">
        <h2 id="goal-title" className="text-h3 font-bold tracking-[-0.015em]">
          This week
        </h2>
        <span className="text-small text-ink-2">Monday to Sunday</span>
      </div>

      {goalMinutes ? (
        <div className="flex flex-col gap-3">
          <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="tabular text-numeral font-bold tracking-[-0.04em]">{minutesLabel(weekSeconds)}</span>
            <span className="text-body text-ink-2">of {minutesLabel(goalSeconds)} together</span>
            {met && (
              <span className="micro flex items-center gap-1 text-primary">
                <Check className="size-4 stroke-[1.5]" aria-hidden />
                Goal met
              </span>
            )}
          </p>
          <div
            role="progressbar"
            aria-label="Weekly goal"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(share * 100)}
            aria-valuetext={`${minutesLabel(weekSeconds)} of ${minutesLabel(goalSeconds)}`}
            className="grid grid-cols-20 gap-1"
          >
            {Array.from({ length: SLOTS }, (_, i) => (
              <span
                key={i}
                className={cn('h-6 border', i < filled ? 'border-primary bg-primary' : 'border-hair bg-surface')}
              />
            ))}
          </div>
        </div>
      ) : (
        <p className="text-body text-ink-2">
          {canEdit ? 'Set a goal the whole group works toward each week.' : 'No weekly goal yet.'}
        </p>
      )}

      {canEdit &&
        (editing ? (
          <form onSubmit={save} className="flex flex-col gap-2">
            <Label htmlFor="goal-hours">Hours a week, for everyone together</Label>
            <div className="flex gap-2">
              <Input
                id="goal-hours"
                type="number"
                inputMode="decimal"
                min={1}
                max={500}
                step={0.5}
                value={hours}
                onChange={(e) => setHours(e.target.value)}
                className="max-w-32"
                aria-invalid={!!error}
                aria-describedby={error ? 'goal-error' : undefined}
                autoFocus
              />
              <Button type="submit" disabled={busy}>
                {busy ? 'Saving' : 'Save'}
              </Button>
              <Button type="button" variant="ghost" onClick={() => setEditing(false)}>
                Cancel
              </Button>
            </div>
            {error && (
              <p id="goal-error" className="flex items-center gap-2 text-small text-accent-ink">
                <AlertTriangle className="size-4 shrink-0 stroke-[1.5]" aria-hidden />
                {error}
              </p>
            )}
          </form>
        ) : (
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setHours(goalMinutes ? String(goalMinutes / 60) : '10');
                setError(null);
                setEditing(true);
              }}
            >
              {goalMinutes ? 'Change goal' : 'Set a weekly goal'}
            </Button>
            {goalMinutes && onSave && (
              <Button variant="ghost" disabled={busy} onClick={() => void onSave(null)}>
                Clear goal
              </Button>
            )}
          </div>
        ))}
    </section>
  );
}
