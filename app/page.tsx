import Link from 'next/link';
import { CornerRightUp } from 'lucide-react';
import { withAuth } from '@workos-inc/authkit-nextjs';
import { Button } from '@/components/ui/button';
import { DemoCard } from '@/components/DemoCard';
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

export default async function Home() {
  const { user } = await withAuth();

  return (
    <div className="mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-12">
      {/* Band budget §4.3: nav 4 / hero 26 / gap 2 / info 8 / sign-off 2 */}
      <section className="flex flex-col lg:grid lg:min-h-svh lg:grid-rows-[4fr_26fr_2fr_8fr_2fr]">
        <header className="flex h-14 items-center justify-between border-b border-hair lg:h-auto">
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
                <span className="pointer-events-none absolute top-full right-1/2 mt-9 flex items-start gap-1 whitespace-nowrap">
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

        <div className="flex flex-col justify-end gap-8 pt-8 lg:gap-12 lg:pt-12">
          <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <p className="micro mb-4 text-ink-2">A time clock for habits</p>
              <h1 className="text-display font-bold tracking-[-0.045em]">Punch in.</h1>
            </div>
            <p className="max-w-[44ch] text-lead text-ink-2 lg:col-span-5 lg:pb-3">
              Start the clock when you practise, stop it when you are done. Every day’s time is punched into that
              month’s card, so a whole year fits on one screen.
            </p>
          </div>
          <div className="border-t-2 border-ink pt-6">
            <DemoCard />
            <p className="mt-3 text-small text-ink-2">Demo cards, newest month first. The habit and its times are made up.</p>
          </div>
        </div>

        <span className="hidden lg:block" />

        <div className="flex flex-col justify-center gap-6 border-t border-hair py-8 sm:flex-row sm:items-center sm:justify-between">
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
        </div>

        <footer className="micro flex items-center border-t border-hair py-4 text-ink-2 lg:py-0">
          Built for Build Break, December 2026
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
    </div>
  );
}
