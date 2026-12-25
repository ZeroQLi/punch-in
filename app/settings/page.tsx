'use client';

import { useState } from 'react';
import { useAction, useMutation, useQuery } from 'convex/react';
import { AlertTriangle, MessageSquareText, Send } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/convex/_generated/api';
import { AppHeader } from '@/components/AppHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { clockTime } from '@/lib/dates';
import { errorMessage } from '@/lib/errors';
import { CHANNEL_NAME, chatHref, formatPhone, type Channel } from '@/lib/phone';
import { cn } from '@/lib/utils';
import { useNow } from '@/lib/use-now';

const COMMANDS = [
  { text: 'start piano', does: 'Punch in to a habit by its name.' },
  { text: 'stop', does: 'Punch out of whatever is running.' },
  { text: 'status', does: 'What is running, and your time today.' },
  { text: 'week', does: 'Your time this week, habit by habit.' },
  { text: 'create guitar', does: 'Add a new habit without opening the app.' },
  { text: 'mute', does: 'Pause check-ins and the Sunday recap. "unmute" turns them back on.' },
  { text: 'help', does: 'The list of commands.' },
];

export default function SettingsPage() {
  const phone = useQuery(api.messages.myPhone);
  const requestPhoneLink = useAction(api.photonApi.requestPhoneLink);
  const unlinkPhone = useAction(api.photonApi.unlinkPhone);
  const setTextReminders = useMutation(api.reminders.setTextReminders);
  const [busy, setBusy] = useState(false);
  const [number, setNumber] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [changing, setChanging] = useState(false);
  // WhatsApp first: it works from any country; iMessage needs a blue bubble.
  const [channel, setChannel] = useState<Channel>('whatsapp');
  const [confirmUnlink, setConfirmUnlink] = useState(false);
  const now = useNow(!!phone?.pendingCode);

  async function onRequest(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFormError(null);
    try {
      await requestPhoneLink({ phone: number, channel });
      setChanging(false);
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function act(fn: () => Promise<unknown>, done?: string) {
    setBusy(true);
    try {
      await fn();
      if (done) toast(done);
    } catch (err) {
      toast(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="app-page min-h-svh">
      <AppHeader />
      <main className="mx-auto grid max-w-[1280px] gap-12 px-5 py-8 sm:px-8 sm:py-12 lg:grid-cols-12 lg:gap-6 lg:px-12">
        <section aria-labelledby="texts-title" className="flex flex-col gap-6 lg:col-span-7">
          <div className="flex flex-col gap-2 border-b-2 border-ink pb-2 sm:flex-row sm:items-end sm:justify-between">
            <h1 id="texts-title" className="text-h2 font-bold tracking-[-0.02em]">
              Punch in by text
            </h1>
            <span className="text-small text-ink-2">WhatsApp or iMessage, through Photon</span>
          </div>

          {!phone ? (
            // undefined while loading; null until your account row exists.
            <div role="status" className="hatch-skeleton h-48 border border-hair">
              <span className="sr-only">Loading</span>
            </div>
          ) : !phone.configured ? (
            <div className="flex flex-col gap-2 border border-hair bg-surface p-6">
              <p className="text-lead">Texting is not switched on for this copy of punchcard yet.</p>
              <p className="text-body text-ink-2">Everything else works as usual.</p>
            </div>
          ) : phone.linked ? (
            <div className="flex flex-col gap-4 border border-hair bg-surface p-6">
              <p className="micro flex items-center gap-2 text-ink">
                <span className="inline-block size-2 rounded-full bg-primary" aria-hidden />
                Linked
              </p>
              <p className="text-lead">
                Your number ending in <span className="tabular font-bold">{phone.hint}</span> is linked on{' '}
                {CHANNEL_NAME[phone.channel]}. Send your commands to
              </p>
              {phone.photonNumber && (
                <a
                  href={chatHref(phone.channel, phone.photonNumber)}
                  className="tabular w-fit text-[40px] leading-[44px] font-bold tracking-[-0.03em] break-all text-primary underline decoration-1 underline-offset-[6px] hover:text-accent-ink"
                >
                  {formatPhone(phone.photonNumber)}
                </a>
              )}
              <p className="text-small text-ink-2">Save it as a contact called punchcard so it is one tap away.</p>
              <div className="flex flex-col gap-3 border-t border-hair pt-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-col gap-1">
                  <p className="text-body font-bold">Check-ins {phone.checkIns ? 'on' : 'off'}</p>
                  <p className="max-w-[48ch] text-small text-ink-2">
                    {phone.checkIns
                      ? 'A text every 30 minutes while you are punched in, and a recap of your week on Sunday evening.'
                      : 'No check-ins and no Sunday recap. Commands still work.'}
                    {phone.checkIns && !phone.checkInsReady && ' They start after your next text to punchcard.'}
                  </p>
                </div>
                <Button
                  variant="outline"
                  className="w-fit shrink-0"
                  disabled={busy}
                  onClick={() =>
                    void act(
                      () => setTextReminders({ on: !phone.checkIns }),
                      phone.checkIns ? 'Check-ins are off.' : 'Check-ins are on.',
                    )
                  }
                >
                  {phone.checkIns ? 'Turn off' : 'Turn on'}
                </Button>
              </div>
              {confirmUnlink ? (
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="destructive"
                    disabled={busy}
                    onClick={() =>
                      void act(() => unlinkPhone({}), 'Number unlinked.').then(() => setConfirmUnlink(false))
                    }
                  >
                    Yes, unlink it
                  </Button>
                  <Button variant="ghost" onClick={() => setConfirmUnlink(false)}>
                    Keep it
                  </Button>
                </div>
              ) : (
                <Button variant="outline" className="w-fit" onClick={() => setConfirmUnlink(true)}>
                  Unlink number
                </Button>
              )}
            </div>
          ) : phone.pendingCode && phone.pendingCode.expiresAt > now && !changing ? (
            <div className="flex flex-col gap-4 border border-hair bg-surface p-6">
              <p className="micro text-ink-2">
                On {CHANNEL_NAME[phone.pendingCode.channel]}, from your number ending in {phone.pendingCode.hint}, send
                this to
              </p>
              <a
                href={chatHref(
                  phone.pendingCode.channel,
                  phone.pendingCode.photonNumber,
                  `LINK ${phone.pendingCode.code}`,
                )}
                className="tabular w-fit text-h3 font-bold tracking-[-0.015em] break-all text-primary underline decoration-1 underline-offset-[4px] hover:text-accent-ink"
              >
                {formatPhone(phone.pendingCode.photonNumber)}
              </a>
              <p className="tabular text-[40px] leading-[44px] font-bold tracking-[-0.03em] break-all sm:text-h1">
                LINK {phone.pendingCode.code}
              </p>
              <Button asChild variant="accent" size="lg" className="w-full sm:w-fit">
                <a
                  href={chatHref(
                    phone.pendingCode.channel,
                    phone.pendingCode.photonNumber,
                    `LINK ${phone.pendingCode.code}`,
                  )}
                >
                  <Send aria-hidden />
                  Open {phone.pendingCode.channel === 'whatsapp' ? 'WhatsApp' : 'Messages'} with the code
                </a>
              </Button>
              <p className="text-body text-ink-2">
                The code works until {clockTime(phone.pendingCode.expiresAt)}. This page updates by itself once your
                number is linked.
              </p>
              <Button variant="outline" className="w-fit" onClick={() => setChanging(true)}>
                Use a different number
              </Button>
            </div>
          ) : (
            <form onSubmit={onRequest} className="flex flex-col gap-4 border border-hair bg-surface p-6">
              {phone.pendingCode && phone.pendingCode.expiresAt <= now && !changing && (
                <p role="status" className="flex items-center gap-2 text-small text-accent-ink">
                  <AlertTriangle className="size-4 shrink-0 stroke-[1.5]" aria-hidden />
                  Your code expired at {clockTime(phone.pendingCode.expiresAt)}. Get a new one below.
                </p>
              )}
              <MessageSquareText className="size-8 stroke-[1.5] text-primary" aria-hidden />
              <p className="text-lead">
                Link your phone once, then punch in and out from a chat without opening the app.
              </p>
              <div className="flex flex-col gap-2">
                <span className="micro text-ink-2" id="channel-label">
                  Send commands with
                </span>
                <div role="group" aria-labelledby="channel-label" className="flex gap-2">
                  {(['whatsapp', 'imessage'] as const).map((c) => (
                    <button
                      key={c}
                      type="button"
                      aria-pressed={channel === c}
                      onClick={() => setChannel(c)}
                      className={cn(
                        'h-10 border px-4 text-small font-bold transition-colors duration-(--dur-1) ease-(--ease)',
                        channel === c
                          ? 'border-ink bg-ink text-paper'
                          : 'border-hair bg-surface text-ink hover:bg-wash',
                      )}
                    >
                      {CHANNEL_NAME[c]}
                    </button>
                  ))}
                </div>
                <p className="text-small text-ink-2">
                  {channel === 'whatsapp'
                    ? 'Works from any country.'
                    : 'iPhone only. Send as iMessage (a blue bubble), not SMS.'}
                </p>
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="phone">Your mobile number</Label>
                <Input
                  id="phone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  value={number}
                  onChange={(e) => setNumber(e.target.value)}
                  placeholder="+971 50 123 4567"
                  aria-invalid={!!formError}
                  aria-describedby={formError ? 'phone-error' : 'phone-help'}
                />
                {formError ? (
                  <p id="phone-error" className="flex items-center gap-2 text-small text-accent-ink">
                    <AlertTriangle className="size-4 shrink-0 stroke-[1.5]" aria-hidden />
                    {formError}
                  </p>
                ) : (
                  <p id="phone-help" className="text-small text-ink-2">
                    Include the country code. You will get a punchcard number to text and a one-time code.
                  </p>
                )}
              </div>
              <Button
                type="submit"
                variant="accent"
                size="lg"
                className="w-fit"
                disabled={busy || number.trim().length < 6}
              >
                {busy ? 'Setting up' : 'Get my punchcard number'}
              </Button>
            </form>
          )}

          <div className="flex flex-col gap-3">
            <h2 className="micro text-ink-2">Commands</h2>
            <ul className="flex flex-col divide-y divide-hair border-y border-hair">
              {COMMANDS.map((c) => (
                <li key={c.text} className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:gap-6">
                  <span className="w-fit border border-ink px-2 py-0.5 font-mono text-small">{c.text}</span>
                  <span className="text-body text-ink-2">{c.does}</span>
                </li>
              ))}
            </ul>
            <p className="text-small text-ink-2">
              Group habits work too: texting <span className="font-bold text-ink">start book club</span> shows you as
              punched in on that group&rsquo;s board.
            </p>
          </div>
        </section>

        <aside aria-labelledby="privacy-title" className="flex flex-col gap-4 lg:col-span-4 lg:col-start-9">
          <h2 id="privacy-title" className="border-b-2 border-ink pb-2 text-h3 font-bold tracking-[-0.015em]">
            What is stored
          </h2>
          <ul className="flex flex-col gap-3 text-body text-ink-2">
            <li className="flex gap-3">
              <Badge variant="muted">Kept</Badge>
              <span>Your number, so texts can find your account. Groupmates never see it.</span>
            </li>
            <li className="flex gap-3">
              <Badge variant="muted">Not kept</Badge>
              <span>The text of your messages. Each one is read, acted on, and dropped.</span>
            </li>
            <li className="flex gap-3">
              <Badge variant="muted">Limits</Badge>
              <span>
                Up to 10 texts an hour per number and one short reply per text. Check-ins come at most every 30
                minutes, only while you are punched in.
              </span>
            </li>
          </ul>
        </aside>
      </main>
    </div>
  );
}
