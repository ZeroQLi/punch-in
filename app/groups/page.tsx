'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useAction, useQuery } from 'convex/react';
import { useRouter } from 'next/navigation';
import { AlertTriangle } from 'lucide-react';
import { api } from '@/convex/_generated/api';
import { AppHeader } from '@/components/AppHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { errorMessage } from '@/lib/errors';

export default function GroupsPage() {
  const router = useRouter();
  const me = useQuery(api.users.me);
  const groups = useQuery(api.groups.mine);
  const createGroup = useAction(api.workos.createGroup);
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function onCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const id = await createGroup({ name });
      router.push(`/groups/${id}`);
    } catch (err) {
      setError(errorMessage(err));
      setSaving(false);
    }
  }

  return (
    <div className="app-page min-h-svh">
      <AppHeader />
      <main className="mx-auto grid max-w-[1280px] gap-12 px-5 py-12 sm:px-8 lg:grid-cols-12 lg:gap-6 lg:px-12">
        <section aria-labelledby="groups-title" className="flex flex-col gap-6 lg:col-span-7">
          <div className="flex items-end justify-between border-b-2 border-ink pb-2">
            <h1 id="groups-title" className="text-h2 font-bold tracking-[-0.02em]">
              Groups
            </h1>
            <span className="text-small text-ink-2">See who is on the clock, live.</span>
          </div>

          {groups === undefined || !me ? (
            <div role="status" className="hatch-skeleton h-40 border border-hair">
              <span className="sr-only">Loading groups</span>
            </div>
          ) : groups.length === 0 ? (
            <div className="hatch border border-hair p-4 sm:p-8">
              <div className="flex w-fit max-w-full flex-col items-start gap-3 border border-hair bg-paper px-6 py-8 sm:px-8">
                <p className="text-h2 font-bold tracking-[-0.02em]">No groups yet.</p>
                <p className="text-lead text-ink-2">
                  Start one and invite friends by email. Invites you accept show up here.
                </p>
              </div>
            </div>
          ) : (
            <ul className="flex flex-col divide-y divide-hair border-b border-hair">
              {groups.map((g) => (
                <li key={g._id}>
                  <Link
                    href={`/groups/${g._id}`}
                    className="group flex min-h-16 items-center justify-between gap-4 px-3 transition-colors duration-(--dur-1) ease-(--ease) hover:bg-wash"
                  >
                    <span className="flex min-w-0 items-center gap-3">
                      <span className="min-w-0 text-body font-bold break-words group-hover:underline group-hover:underline-offset-[3px]">
                        {g.name}
                      </span>
                      {g.role === 'owner' && <Badge>Owner</Badge>}
                    </span>
                    <span className="flex items-center gap-4 text-small text-ink-2">
                      {g.punchedIn > 0 && (
                        <span className="flex items-center gap-2 text-ink">
                          <span className="live-dot" aria-hidden />
                          {g.punchedIn} punched in
                        </span>
                      )}
                      <span className="tabular">
                        {g.memberCount} {g.memberCount === 1 ? 'person' : 'people'}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="new-group-title" className="flex flex-col gap-6 lg:col-span-4 lg:col-start-9">
          <h2 id="new-group-title" className="border-b-2 border-ink pb-2 text-h3 font-bold tracking-[-0.015em]">
            Start a group
          </h2>
          <form onSubmit={onCreate} className="flex flex-col gap-2">
            <Label htmlFor="group-name">Group name</Label>
            <Input
              id="group-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Study crew"
              maxLength={40}
              aria-invalid={!!error}
              aria-describedby={error ? 'group-error' : 'group-help'}
            />
            {error ? (
              <p id="group-error" className="flex items-center gap-2 text-small text-accent-ink">
                <AlertTriangle className="size-4 shrink-0 stroke-[1.5]" aria-hidden />
                {error}
              </p>
            ) : (
              <p id="group-help" className="text-small text-ink-2">
                You will be the owner. You can invite people next.
              </p>
            )}
            <Button type="submit" className="mt-2 w-fit" disabled={saving || name.trim().length === 0}>
              {saving ? 'Creating group' : 'Create group'}
            </Button>
          </form>
        </section>
      </main>
    </div>
  );
}
