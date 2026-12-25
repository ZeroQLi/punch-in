import Image from 'next/image';
import Link from 'next/link';
import { CornerRightUp, Heart, MessageSquare, TimerOff, User, Users } from 'lucide-react';
import { withAuth } from '@workos-inc/authkit-nextjs';
import { Button } from '@/components/ui/button';
import { DemoCard } from '@/components/DemoCard';
import { WeeklyGoal } from '@/components/WeeklyGoal';
import { Wordmark } from '@/components/Wordmark';

const STEPS = [
  {
    n: '01',
    title: 'Punch in',
    body: 'Pick a habit and start the clock when you sit down to it.',
    stamp: 'IN 18:05',
  },
  {
    n: '02',
    title: 'Punch out',
    body: 'Stop when you are done. The clock records the time, so there is nothing to type in later.',
    stamp: 'OUT 18:52',
  },
  {
    n: '03',
    title: 'The card fills',
    body: 'Each day’s time is punched into that month’s card. Darker slots mean longer days.',
    stamp: '0:47',
  },
];

// The four things to know, right under the headline.
const HIGHLIGHTS = [
  { icon: User, title: 'Work on your own.', body: 'Up to 24 habits, each with its own cards.' },
  { icon: Users, title: 'Work with friends.', body: 'A live board shows who is punched in right now.' },
  { icon: MessageSquare, title: 'Work by text.', body: 'WhatsApp or iMessage: start, stop, week.' },
  { icon: TimerOff, title: 'Never forget to stop.', body: 'The clock stops itself after 12 hours.' },
];

const COMMANDS = [
  { text: 'start piano', does: 'Punch in to a habit.' },
  { text: 'stop', does: 'Punch out. The reply says how long you were on the clock.' },
  { text: 'status', does: 'What you are on right now, and today’s total.' },
  { text: 'week', does: 'This week’s total, split by habit.' },
  { text: 'create guitar', does: 'Add a new habit without opening the app.' },
];

const GROUP_FEATURES = [
  { title: 'A live board', body: 'Everyone’s card sits in “Punched in” or “Off the clock”, and moves the moment they punch.' },
  { title: 'One shared habit', body: 'Joining adds the group’s habit to your list, so you can punch in straight away.' },
  { title: 'A weekly goal', body: 'The owner sets a target and the strip fills as everyone logs time.' },
  { title: 'Invite by email', body: 'Owners invite and remove people. Anyone can leave.' },
];

// A made-up board for the landing page. Nobody here is real.
const BOARD = [
  { name: 'Maya', inAt: '17:58', week: '4 h 26 min' },
  { name: 'You', inAt: '18:05', week: '2 h 50 min' },
  { name: 'Sam', inAt: null, week: '2 h 55 min' },
  { name: 'Ana', inAt: null, week: '1 h 41 min' },
  { name: 'Leo', inAt: null, week: '42 min' },
];

export default async function Home() {
  const { user } = await withAuth();

  return (
    <div className="mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-12">
      <section className="flex flex-col">
        <header className="flex h-14 items-center justify-between border-b border-hair md:h-16">
          <Wordmark />
          {user ? (
            <Button asChild variant="accent">
              <Link href="/app">Open your card</Link>
            </Button>
          ) : (
            <div className="flex items-center gap-2">
              <Button asChild variant="accent" className="hidden md:inline-flex">
                <a href="/sign-up">Start your card</a>
              </Button>
              <span className="relative hidden md:inline-flex">
                <Button asChild variant="outline">
                  <Link href="/demo">Try the demo</Link>
                </Button>
                {/* A margin note in the empty space under the header, pointing up at the demo. */}
                <span className="pointer-events-none absolute top-full right-1/2 mt-4 flex items-start gap-1 whitespace-nowrap">
                  <span className="pt-4 text-small text-ink-2">No sign-in needed. Try it here.</span>
                  <CornerRightUp className="size-[23px] shrink-0 stroke-[1.5] text-primary" aria-hidden />
                </span>
              </span>
              <Button asChild variant="ghost">
                <a href="/sign-in">Sign in</a>
              </Button>
            </div>
          )}
        </header>

        <div className="flex flex-col gap-8 pt-8 md:pt-20 lg:gap-10">
          <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <p className="mb-3 font-mono text-small font-medium tracking-[0.08em] text-ink-2 uppercase md:text-body">
                A time clock for habits
              </p>
              <h1 className="text-display font-bold tracking-[-0.045em]">Punch in.</h1>
            </div>
            <p className="max-w-[44ch] text-lead text-ink-2 lg:col-span-5 lg:pb-3">
              Start the clock when you practise, stop it when you are done. Every day’s time is punched into that
              month’s card, so a whole year fits on one screen.
            </p>
          </div>
          <ul className="grid gap-x-6 sm:grid-cols-2 lg:grid-cols-4">
            {HIGHLIGHTS.map(({ icon: Icon, title, body }) => (
              <li key={title} className="flex flex-col gap-1 border-t border-hair py-4">
                <span className="flex items-center gap-2 text-body font-bold">
                  <Icon className="size-4 shrink-0 stroke-[1.5] text-primary" aria-hidden />
                  {title}
                </span>
                <span className="text-small text-ink-2">{body}</span>
              </li>
            ))}
          </ul>
          <div className="border-t-2 border-ink pt-6">
            <DemoCard />
          </div>
        </div>

        <footer className="mt-10 flex flex-col gap-6 border-t border-hair py-8 md:flex-row-reverse md:items-center md:justify-between">
          <p className="max-w-[52ch] text-body">
            Track piano, reading, running or anything you want more time for. One habit or twenty, one card each.
          </p>
          {/* On phones the header has no room for these, so they stay here. */}
          <div className="flex gap-3 md:hidden">
            {user ? (
              <Button asChild variant="accent" size="lg">
                <Link href="/app">Open your card</Link>
              </Button>
            ) : (
              <>
                <Button asChild variant="accent" size="lg">
                  <a href="/sign-up">Start your card</a>
                </Button>
                <Button asChild variant="outline" size="lg">
                  <Link href="/demo">Try the demo</Link>
                </Button>
              </>
            )}
          </div>
          <p className="micro text-ink-2">Built for Build Break, December 2026</p>
        </footer>
      </section>

      <section className="py-16 lg:py-24" aria-labelledby="how">
        <div className="flex flex-col gap-2 border-b-2 border-ink pb-2 sm:flex-row sm:items-end sm:justify-between">
          <h2 id="how" className="text-h2 font-bold tracking-[-0.02em]">
            How the clock works
          </h2>
          <p className="text-small text-ink-2">Three steps, in order.</p>
        </div>
        <ol className="grid divide-y divide-hair md:grid-cols-3 md:divide-x md:divide-y-0">
          {STEPS.map((step) => (
            <li key={step.n} className="flex flex-col gap-4 py-8 md:px-6 md:first:pl-0 md:last:pr-0">
              <span className="text-numeral font-bold tracking-[-0.04em] text-accent" aria-hidden>
                {step.n}
              </span>
              <h3 className="text-h3 font-bold tracking-[-0.015em]">{step.title}</h3>
              <p className="max-w-[36ch] text-body text-ink-2">{step.body}</p>
              <span className="micro tabular mt-auto w-fit border border-ink px-2 py-1">{step.stamp}</span>
            </li>
          ))}
        </ol>
      </section>

      <section className="pb-16 lg:pb-24" aria-labelledby="text">
        <div className="flex flex-col gap-2 border-b-2 border-ink pb-2 sm:flex-row sm:items-end sm:justify-between">
          <h2 id="text" className="text-h2 font-bold tracking-[-0.02em]">
            Use the app, or just text
          </h2>
          <p className="text-small text-ink-2">WhatsApp or iMessage, through Photon.</p>
        </div>
        <div className="grid gap-12 pt-8 lg:grid-cols-12 lg:gap-6">
          <div className="flex flex-col gap-6 lg:col-span-6">
            <p className="max-w-[52ch] text-lead text-ink-2">
              Link your phone once in Settings and you get your own punchcard number. Text it from the piano bench and
              your card, and your group’s board, update while you play. While you are punched in it checks in every 30
              minutes, and on Sunday evening it texts you your week.
            </p>
            <dl className="flex flex-col divide-y divide-hair border-y border-hair">
              {COMMANDS.map((c) => (
                <div key={c.text} className="grid gap-1 py-3 sm:grid-cols-[12rem_1fr] sm:gap-4">
                  <dt className="font-mono text-body font-medium">{c.text}</dt>
                  <dd className="text-body text-ink-2">{c.does}</dd>
                </div>
              ))}
            </dl>
          </div>

          <figure className="flex flex-col gap-3 lg:col-span-4 lg:col-start-9 lg:items-end">
            <Image
              src="/text-thread.webp"
              width={627}
              height={1280}
              sizes="(min-width: 1024px) 320px, 80vw"
              className="w-full max-w-[320px] border border-hair"
              alt="An iMessage thread with punchcard. Texting “start hollow knight” gets “Punched in to hollow knight at 18:13.”, “Status” gets “Off the clock. Today so far: 1 h 09 min.”, and “Week” gets “This week: 1 h 09 min. work on build break 1 h 04 min, hollow knight 6 min.”"
            />
            <figcaption className="text-small text-ink-2">A real thread. The shared number is hidden.</figcaption>
          </figure>
        </div>
      </section>

      <section className="pb-16 lg:pb-24" aria-labelledby="friends">
        <div className="flex flex-col gap-2 border-b-2 border-ink pb-2 sm:flex-row sm:items-end sm:justify-between">
          <h2 id="friends" className="text-h2 font-bold tracking-[-0.02em]">
            Bring your friends
          </h2>
          <p className="text-small text-ink-2">Solo works too. Groups are better.</p>
        </div>
        <div className="grid gap-12 pt-8 lg:grid-cols-12 lg:gap-6">
          <div className="flex flex-col gap-6 lg:order-2 lg:col-span-6 lg:col-start-7">
            <p className="max-w-[52ch] text-lead text-ink-2">
              Make a group for your band, your study club or your running crew. Everyone’s time lands on one board, live,
              with no refresh.
            </p>
            <dl className="flex flex-col divide-y divide-hair border-y border-hair">
              {GROUP_FEATURES.map((f) => (
                <div key={f.title} className="grid gap-1 py-3 sm:grid-cols-[12rem_1fr] sm:gap-4">
                  <dt className="text-body font-bold">{f.title}</dt>
                  <dd className="text-body text-ink-2">{f.body}</dd>
                </div>
              ))}
            </dl>
          </div>

          <figure className="flex flex-col gap-6 border border-hair bg-surface p-4 sm:p-6 lg:order-1 lg:col-span-5">
            <figcaption className="flex items-end justify-between gap-4">
              <span className="text-h3 font-bold tracking-[-0.015em]">Reading club</span>
              <span className="text-small text-ink-2">Made-up group</span>
            </figcaption>
            <WeeklyGoal goalMinutes={15 * 60} weekSeconds={12 * 3600 + 34 * 60} canEdit={false} />
            <div className="flex flex-col gap-2">
              <div className="flex items-end justify-between border-b-2 border-ink pb-2">
                <span className="text-body font-bold">Punched in</span>
                <span className="tabular text-small text-ink-2">2 of 5</span>
              </div>
              <ul className="flex flex-col divide-y divide-hair">
                {BOARD.map((p) => (
                  <li key={p.name} className="flex min-h-12 items-center justify-between gap-3 py-2">
                    <span className="flex items-center gap-3">
                      {p.inAt ? (
                        <span className="live-dot shrink-0" aria-hidden />
                      ) : (
                        <span className="inline-block size-2 shrink-0 rounded-full bg-ink-2" aria-hidden />
                      )}
                      <span className="text-body font-bold">{p.name}</span>
                    </span>
                    <span className="flex flex-col items-end">
                      <span className="text-body">{p.inAt ? 'On the clock' : 'Off the clock'}</span>
                      <span className="micro tabular text-ink-2">
                        {p.inAt ? `IN ${p.inAt}, ` : ''}
                        {p.week} this week
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </figure>
        </div>
      </section>

      <section
        aria-labelledby="start"
        className="flex flex-col gap-6 border-t-2 border-ink py-16 md:flex-row md:items-end md:justify-between lg:py-24"
      >
        <div className="flex flex-col gap-3">
          <h2 id="start" className="text-h1 font-bold tracking-[-0.03em]">
            Start your card.
          </h2>
          <p className="max-w-[48ch] text-lead text-ink-2">
            Free, and it takes a minute. Not sure yet? The demo needs no sign-in.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          {user ? (
            <Button asChild variant="accent" size="lg">
              <Link href="/app">Open your card</Link>
            </Button>
          ) : (
            <>
              <Button asChild variant="accent" size="lg">
                <a href="/sign-up">Start your card</a>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link href="/demo">Try the demo</Link>
              </Button>
            </>
          )}
        </div>
      </section>

      <footer className="flex flex-col gap-2 border-t border-hair py-6 text-small text-ink-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-center gap-1.5">
          Made with
          <Heart className="size-4 fill-accent stroke-[1.5] text-accent" aria-label="love" role="img" />
          and a whole lot of coffee.
        </p>
        <p>
          <a href="https://github.com/ZeroQLi" className="font-bold text-ink underline-offset-4 hover:underline">
            ZeroQL
          </a>{' '}
          for{' '}
          <a href="https://buildbreak.sh" className="font-bold text-ink underline-offset-4 hover:underline">
            #buildbreak
          </a>
        </p>
      </footer>
    </div>
  );
}
