'use client';

import { memo, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useAction, useMutation, useQuery } from 'convex/react';
import { AlertTriangle, ArrowLeft, LogIn, LogOut, X } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/convex/_generated/api';
import type { Id } from '@/convex/_generated/dataModel';
import { AppHeader } from '@/components/AppHeader';
import { MonthCardSmall } from '@/components/MonthCard';
import { WeeklyGoal } from '@/components/WeeklyGoal';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { clockTime, elapsed, minutesLabel, monthsRange, recentMonths, weekRange } from '@/lib/dates';
import { errorMessage } from '@/lib/errors';
import { useToday } from '@/lib/use-today';
import { useNow } from '@/lib/use-now';

type Member = {
  userId: Id<'users'>;
  name: string;
  role: 'owner' | 'member';
  isYou: boolean;
  habitId: Id<'habits'> | null;
  running: { habitName: string; startedAt: number } | null;
  weekSeconds: number;
  days: { day: string; seconds: number }[];
};

function FieldError({ id, message }: { id: string; message: string }) {
  return (
    <p id={id} className="flex items-center gap-2 text-small text-accent-ink">
      <AlertTriangle className="size-4 shrink-0 stroke-[1.5]" aria-hidden />
      {message}
    </p>
  );
}

/** One member's card in the rack. */
const RackCard = memo(function RackCard({
  member,
  now,
  today,
  onPunch,
  busy,
}: {
  member: Member;
  now: number;
  today: Date;
  onPunch?: () => void;
  busy?: boolean;
}) {
  const byDay = useMemo(() => new Map(member.days.map((d) => [d.day, d.seconds])), [member.days]);
  return (
    <li className="flex flex-col gap-6 border border-hair bg-surface p-6">
      <div className="flex items-start justify-between gap-3">
        <h3 className="min-w-0 truncate text-h3 font-bold tracking-[-0.015em]">{member.name}</h3>
        <span className="flex shrink-0 gap-2">
          {member.isYou && <Badge variant="muted">You</Badge>}
          {member.role === 'owner' && <Badge>Owner</Badge>}
        </span>
      </div>
      {member.running ? (
        <div className="flex flex-col gap-2">
          <p className="micro flex items-center gap-2 text-ink">
            <span className="live-dot" aria-hidden />
            {member.running.habitName}
          </p>
          <p className="tabular text-numeral font-bold tracking-[-0.04em]">{elapsed(now - member.running.startedAt)}</p>
          <p className="micro tabular w-fit border border-ink px-2 py-1">IN {clockTime(member.running.startedAt)}</p>
        </div>
      ) : (
        <p className="micro flex items-center gap-2 text-ink-2">
          <span className="inline-block size-2 rounded-full bg-ink-2" aria-hidden />
          Off the clock
        </p>
      )}
      {onPunch && (
        <Button
          variant={member.running ? 'default' : 'accent'}
          className="w-full sm:w-fit"
          onClick={onPunch}
          disabled={busy}
        >
          {member.running ? <LogOut aria-hidden /> : <LogIn aria-hidden />}
          {member.running ? 'Punch out' : 'Punch in'}
        </Button>
      )}
      <p className="micro tabular text-ink-2">{minutesLabel(member.weekSeconds)} this week</p>
      <MonthCardSmall month={recentMonths(today, 1)[0]} byDay={byDay} today={today} label={member.name} />
    </li>
  );
});

export default function GroupBoardPage() {
  const params = useParams<{ id: string }>();
  const groupId = params.id as Id<'groups'>;
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState<string | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [leaving, setLeaving] = useState(false);
  const router = useRouter();
  const me = useQuery(api.users.me);
  const today = useToday();
  const range = useMemo(() => ({ ...monthsRange(today, 1), ...weekRange(today) }), [today]);

  const board = useQuery(api.groups.board, { groupId, ...range });
  const setWeeklyGoal = useMutation(api.groups.setWeeklyGoal);
  const isOwner = board?.yourRole === 'owner';
  const invites = useQuery(api.groups.invites, isOwner ? { groupId } : 'skip');

  const invite = useAction(api.workos.invite);
  const revokeInvite = useAction(api.workos.revokeInvite);
  const removeMember = useAction(api.workos.removeMember);
  const renameGroup = useAction(api.workos.renameGroup);
  const leaveGroup = useAction(api.workos.leaveGroup);
  const punchIn = useMutation(api.timer.punchIn);
  const punchOut = useMutation(api.timer.punchOut);
  const [punching, setPunching] = useState(false);

  const [email, setEmail] = useState('');
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [inviting, setInviting] = useState(false);
  const [newName, setNewName] = useState<string | null>(null);
  const [renameError, setRenameError] = useState<string | null>(null);

  const anyRunning = board?.members.some((m) => m.running) ?? false;
  const now = useNow(anyRunning);

  async function onInvite(e: React.FormEvent) {
    e.preventDefault();
    setInviting(true);
    setInviteError(null);
    try {
      await invite({ groupId, email });
      toast(`Invite sent to ${email.trim()}.`);
      setEmail('');
    } catch (err) {
      setInviteError(errorMessage(err));
    } finally {
      setInviting(false);
    }
  }

  async function onRename(e: React.FormEvent) {
    e.preventDefault();
    if (newName === null || busyKey) return;
    setRenameError(null);
    setBusyKey('rename');
    try {
      await renameGroup({ groupId, name: newName });
      setNewName(null);
      toast('Group renamed.');
    } catch (err) {
      setRenameError(errorMessage(err));
    } finally {
      setBusyKey(null);
    }
  }

  /** Run one slow owner action at a time; a second tap while busy does nothing. */
  async function act(key: string, fn: () => Promise<unknown>, done: string) {
    if (busyKey) return;
    setBusyKey(key);
    try {
      await fn();
      toast(done);
    } catch (err) {
      toast(errorMessage(err));
    } finally {
      setBusyKey(null);
    }
  }

  async function onLeave() {
    if (busyKey) return;
    setBusyKey('leave');
    setLeaving(true);
    try {
      await leaveGroup({ groupId });
      toast(isOwner ? 'Group deleted.' : 'You left the group.');
      router.replace('/groups');
    } catch (err) {
      setLeaving(false);
      toast(errorMessage(err));
    } finally {
      setBusyKey(null);
    }
  }

  // While leaving, or before your account and memberships have synced (e.g.
  // straight after accepting an invite), "not in your list" would be wrong.
  if (leaving || board === undefined || (board === null && !me)) {
    return (
      <div className="app-page min-h-svh">
        <AppHeader />
        <main className="mx-auto max-w-[1280px] px-5 py-12 sm:px-8 lg:px-12">
          <div role="status" className="hatch-skeleton h-96 border border-hair">
            <span className="sr-only">{leaving ? 'Leaving the group' : 'Loading the board'}</span>
          </div>
        </main>
      </div>
    );
  }

  if (board === null) {
    return (
      <div className="app-page min-h-svh">
        <AppHeader />
        <main className="mx-auto flex max-w-[1280px] flex-col items-start gap-4 px-5 py-12 sm:px-8 lg:px-12">
          <h1 className="text-h2 font-bold tracking-[-0.02em]">This group is not in your list.</h1>
          <p className="text-body text-ink-2">
            It may have been deleted, or you are not a member of it. If you just accepted an invite, give it a minute.
          </p>
          <Button asChild variant="outline">
            <Link href="/groups">See your groups</Link>
          </Button>
        </main>
      </div>
    );
  }

  async function punch(m: Member) {
    if (!m.habitId) return;
    setPunching(true);
    try {
      if (m.running) {
        await punchOut({});
        toast('Punched out.');
      } else {
        await punchIn({ habitId: m.habitId });
        toast(`Punched in to ${board!.name}.`);
      }
    } catch (err) {
      toast(errorMessage(err));
    } finally {
      setPunching(false);
    }
  }
  const punchFor = (m: Member) => (m.isYou && m.habitId ? () => void punch(m) : undefined);

  const punchedIn = board.members.filter((m) => m.running);
  const offClock = board.members.filter((m) => !m.running);

  return (
    <div className="app-page min-h-svh">
      <AppHeader />
      <main className="mx-auto grid max-w-[1280px] gap-12 px-5 py-12 sm:px-8 lg:grid-cols-12 lg:gap-6 lg:px-12">
        <div className="flex flex-col gap-12 lg:col-span-8">
          <div className="flex flex-col gap-4">
            <Link
              href="/groups"
              className="flex min-h-10 w-fit items-center gap-2 text-small text-ink-2 hover:text-ink"
            >
              <ArrowLeft className="size-4 stroke-[1.5]" aria-hidden />
              All groups
            </Link>
            <h1 className="min-w-0 text-[40px] leading-[44px] font-bold tracking-[-0.03em] break-words sm:text-h1">
              {board.name}
            </h1>
            <p className="max-w-[60ch] text-body text-ink-2">
              Everyone here has a {board.name} habit. Only time on that habit shows on this board.
            </p>
          </div>

          <WeeklyGoal
            goalMinutes={board.weeklyGoalMinutes}
            weekSeconds={board.weekSeconds}
            canEdit={isOwner}
            onSave={async (minutes) => {
              await setWeeklyGoal({ groupId, minutes });
              toast(minutes === null ? 'Weekly goal cleared.' : 'Weekly goal set.');
            }}
          />

          <section aria-labelledby="in-title" className="flex flex-col gap-6">
            <div className="flex items-end justify-between border-b-2 border-ink pb-2">
              <h2 id="in-title" className="text-h3 font-bold tracking-[-0.015em]">
                Punched in
              </h2>
              <span className="tabular text-small text-ink-2" aria-live="polite">
                {punchedIn.length} of {board.members.length}
              </span>
            </div>
            {punchedIn.length === 0 ? (
              <p className="text-body text-ink-2">Nobody is on the clock right now.</p>
            ) : (
              <ul className="grid gap-4 sm:grid-cols-2">
                {punchedIn.map((m) => (
                  <RackCard key={m.userId} member={m} now={now} today={today} onPunch={punchFor(m)} busy={punching} />
                ))}
              </ul>
            )}
          </section>

          <section aria-labelledby="out-title" className="flex flex-col gap-6">
            <h2 id="out-title" className="border-b-2 border-ink pb-2 text-h3 font-bold tracking-[-0.015em]">
              Off the clock
            </h2>
            {offClock.length === 0 ? (
              <p className="text-body text-ink-2">Everyone is punched in.</p>
            ) : (
              <ul className="grid gap-4 sm:grid-cols-2">
                {offClock.map((m) => (
                  // Off-clock cards don't tick, so they don't need the live clock.
                  <RackCard key={m.userId} member={m} now={0} today={today} onPunch={punchFor(m)} busy={punching} />
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="flex flex-col gap-12 lg:col-span-4">
          {isOwner && (
            <section aria-labelledby="invite-title" className="flex flex-col gap-4">
              <h2 id="invite-title" className="border-b-2 border-ink pb-2 text-h3 font-bold tracking-[-0.015em]">
                Invite people
              </h2>
              <form onSubmit={onInvite} className="flex flex-col gap-2">
                <Label htmlFor="invite-email">Email address</Label>
                <div className="flex gap-2">
                  <Input
                    id="invite-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="friend@example.com"
                    autoComplete="off"
                    aria-invalid={!!inviteError}
                    aria-describedby={inviteError ? 'invite-error' : 'invite-help'}
                  />
                  <Button type="submit" disabled={inviting || email.trim().length === 0}>
                    Send invite
                  </Button>
                </div>
                {inviteError ? (
                  <FieldError id="invite-error" message={inviteError} />
                ) : (
                  <p id="invite-help" className="text-small text-ink-2">
                    They get an email from WorkOS and join when they accept.
                  </p>
                )}
              </form>

              {invites && invites.length > 0 && (
                <ul className="flex flex-col divide-y divide-hair border-y border-hair">
                  {invites.map((inv) => (
                    <li key={inv._id} className="flex min-h-12 items-center justify-between gap-3 pl-3">
                      <span className="flex min-w-0 items-center gap-3">
                        <Badge variant="dashed">Pending</Badge>
                        <span className="truncate text-small">{inv.email}</span>
                      </span>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Cancel invite for ${inv.email}`}
                        disabled={!!busyKey}
                        onClick={() =>
                          void act(`revoke-${inv._id}`, () => revokeInvite({ inviteId: inv._id }), 'Invite cancelled.')
                        }
                      >
                        <X aria-hidden />
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          <section aria-labelledby="people-title" className="flex flex-col gap-4">
            <h2 id="people-title" className="border-b-2 border-ink pb-2 text-h3 font-bold tracking-[-0.015em]">
              People
            </h2>
            <ul className="flex flex-col divide-y divide-hair border-b border-hair">
              {board.members.map((m) => (
                <li key={m.userId} className="flex min-h-12 items-center justify-between gap-3 pl-3">
                  <span className="flex min-w-0 items-center gap-3">
                    <span className="truncate text-body">{m.name}</span>
                    {m.role === 'owner' && <Badge>Owner</Badge>}
                    {m.isYou && <Badge variant="muted">You</Badge>}
                  </span>
                  {isOwner &&
                    !m.isYou &&
                    (confirmRemove === m.userId ? (
                      <span className="flex shrink-0 gap-1">
                        <Button
                          variant="destructive"
                          disabled={!!busyKey}
                          onClick={() =>
                            void act(
                              `remove-${m.userId}`,
                              () => removeMember({ groupId, userId: m.userId }),
                              `${m.name} removed from the group.`,
                            ).then(() => setConfirmRemove(null))
                          }
                        >
                          {busyKey === `remove-${m.userId}` ? 'Removing' : 'Remove'}
                        </Button>
                        <Button variant="ghost" onClick={() => setConfirmRemove(null)}>
                          Keep
                        </Button>
                      </span>
                    ) : (
                      <Button variant="ghost" disabled={!!busyKey} onClick={() => setConfirmRemove(m.userId)}>
                        Remove
                      </Button>
                    ))}
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="settings-title" className="flex flex-col gap-4">
            <h2 id="settings-title" className="border-b-2 border-ink pb-2 text-h3 font-bold tracking-[-0.015em]">
              Group
            </h2>
            {isOwner &&
              (newName === null ? (
                <Button variant="outline" className="w-fit" onClick={() => setNewName(board.name)}>
                  Rename group
                </Button>
              ) : (
                <form onSubmit={onRename} className="flex flex-col gap-2">
                  <Label htmlFor="group-rename">Group name</Label>
                  <div className="flex gap-2">
                    <Input
                      id="group-rename"
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      maxLength={40}
                      autoFocus
                      aria-invalid={!!renameError}
                      aria-describedby={renameError ? 'rename-error' : undefined}
                    />
                    <Button type="submit" disabled={busyKey === 'rename'}>
                      {busyKey === 'rename' ? 'Saving' : 'Save'}
                    </Button>
                    <Button type="button" variant="ghost" onClick={() => setNewName(null)}>
                      Cancel
                    </Button>
                  </div>
                  {renameError && <FieldError id="rename-error" message={renameError} />}
                </form>
              ))}
            {confirmDelete ? (
              <div className="flex flex-wrap items-center gap-2">
                <Button variant="destructive" disabled={!!busyKey} onClick={() => void onLeave()}>
                  {isOwner ? 'Yes, delete the group' : 'Yes, leave'}
                </Button>
                <Button variant="ghost" onClick={() => setConfirmDelete(false)}>
                  Keep it
                </Button>
              </div>
            ) : (
              <Button
                variant="destructive"
                className="w-fit"
                disabled={isOwner && board.members.length > 1}
                onClick={() => setConfirmDelete(true)}
              >
                {isOwner ? 'Delete group' : 'Leave group'}
              </Button>
            )}
            {isOwner && board.members.length > 1 && (
              <p className="text-small text-ink-2">You can delete the group once you are the only person in it.</p>
            )}
          </section>
        </aside>
      </main>
    </div>
  );
}
