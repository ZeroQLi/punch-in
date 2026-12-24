'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useMutation } from 'convex/react';
import { AlertTriangle, Check, MoreHorizontal } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { api } from '@/convex/_generated/api';
import type { Id } from '@/convex/_generated/dataModel';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { errorMessage } from '@/lib/errors';
import { cn } from '@/lib/utils';

type Habit = { _id: Id<'habits'>; name: string; groupId: Id<'groups'> | null };

function FieldError({ id, message }: { id: string; message: string }) {
  return (
    <p id={id} className="flex items-center gap-2 text-small text-accent-ink">
      <AlertTriangle className="size-4 shrink-0 stroke-[1.5]" aria-hidden />
      {message}
    </p>
  );
}

export function HabitList({
  habits,
  selectedId,
  runningHabitId,
  onSelect,
  inputId,
}: {
  habits: Habit[];
  selectedId: Id<'habits'> | null;
  runningHabitId: string | null;
  onSelect: (id: Id<'habits'>) => void;
  inputId: string;
}) {
  const create = useMutation(api.habits.create);
  const rename = useMutation(api.habits.rename);
  const archive = useMutation(api.habits.archive);

  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<Id<'habits'> | null>(null);
  const [editName, setEditName] = useState('');
  const [editError, setEditError] = useState<string | null>(null);

  async function onCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const id = await create({ name });
      setName('');
      onSelect(id);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function onRename(e: React.FormEvent) {
    e.preventDefault();
    if (!editingId) return;
    setEditError(null);
    try {
      await rename({ habitId: editingId, name: editName });
      setEditingId(null);
    } catch (err) {
      setEditError(errorMessage(err));
    }
  }

  async function onArchive(habit: Habit) {
    try {
      await archive({ habitId: habit._id });
      toast(`${habit.name} archived.`);
      // The row that had focus is gone; put focus somewhere useful.
      document.getElementById(inputId)?.focus();
    } catch (err) {
      toast(errorMessage(err));
    }
  }

  return (
    <section aria-labelledby="habits-title" className="flex flex-col gap-6">
      <div className="flex items-end justify-between border-b-2 border-ink pb-2">
        <h2 id="habits-title" className="text-h3 font-bold tracking-[-0.015em]">
          Habits
        </h2>
        <span className="micro tabular text-ink-2">
          {habits.length} {habits.length === 1 ? 'habit' : 'habits'}
        </span>
      </div>

      {habits.length > 0 && (
        <ul className="flex flex-col divide-y divide-hair border-b border-hair">
          {habits.map((habit) => {
            const selected = habit._id === selectedId;
            const running = habit._id === runningHabitId;
            if (editingId === habit._id) {
              return (
                <li key={habit._id} className="py-3">
                  <form onSubmit={onRename} className="flex flex-col gap-2">
                    <Label htmlFor={`rename-${habit._id}`}>Rename habit</Label>
                    <div className="flex gap-2">
                      <Input
                        id={`rename-${habit._id}`}
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        maxLength={32}
                        autoFocus
                        aria-invalid={!!editError}
                        aria-describedby={editError ? `rename-error-${habit._id}` : undefined}
                      />
                      <Button type="submit">Save</Button>
                      <Button type="button" variant="ghost" onClick={() => setEditingId(null)}>
                        Cancel
                      </Button>
                    </div>
                    {editError && <FieldError id={`rename-error-${habit._id}`} message={editError} />}
                  </form>
                </li>
              );
            }
            return (
              <li key={habit._id} className={cn('flex items-center', selected && 'bg-wash')}>
                <button
                  type="button"
                  onClick={() => onSelect(habit._id)}
                  aria-pressed={selected}
                  className="flex min-h-12 flex-1 items-center gap-3 px-3 text-left text-body transition-colors duration-(--dur-1) ease-(--ease) hover:bg-wash"
                >
                  <span className="flex size-4 items-center justify-center" aria-hidden>
                    {selected && <Check className="size-4 stroke-[1.5] text-primary" />}
                  </span>
                  <span className={cn('flex-1 truncate', selected && 'font-bold')}>{habit.name}</span>
                  {habit.groupId && <Badge variant="muted">Group</Badge>}
                  {running && (
                    <span className="flex items-center gap-2">
                      <span className="live-dot" aria-hidden />
                      <span className="sr-only">punched in</span>
                    </span>
                  )}
                </button>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" aria-label={`Options for ${habit.name}`}>
                      <MoreHorizontal aria-hidden />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="min-w-40">
                    {habit.groupId ? (
                      <DropdownMenuItem asChild>
                        <Link href={`/groups/${habit.groupId}`}>Open group board</Link>
                      </DropdownMenuItem>
                    ) : (
                      <>
                        <DropdownMenuItem
                          onSelect={() => {
                            setEditingId(habit._id);
                            setEditName(habit.name);
                            setEditError(null);
                          }}
                        >
                          Rename
                        </DropdownMenuItem>
                        <DropdownMenuItem variant="destructive" onSelect={() => void onArchive(habit)}>
                          Archive
                        </DropdownMenuItem>
                      </>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              </li>
            );
          })}
        </ul>
      )}

      <form onSubmit={onCreate} className="flex flex-col gap-2">
        <Label htmlFor={inputId}>New habit</Label>
        <div className="flex gap-2">
          <Input
            id={inputId}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Piano, reading, running"
            maxLength={32}
            aria-invalid={!!error}
            aria-describedby={error ? 'new-habit-error' : 'new-habit-help'}
          />
          <Button type="submit" variant="outline" disabled={saving || name.trim().length === 0}>
            Add habit
          </Button>
        </div>
        {error ? (
          <FieldError id="new-habit-error" message={error} />
        ) : (
          <p id="new-habit-help" className="text-small text-ink-2">
            Up to 32 characters.
          </p>
        )}
      </form>
    </section>
  );
}
