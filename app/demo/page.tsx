import type { Metadata } from 'next';
import Link from 'next/link';
import { DemoApp } from '@/components/DemoApp';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Wordmark } from '@/components/Wordmark';

export const metadata: Metadata = {
  title: 'Try punchcard',
  description: 'Punch in and out of a demo habit and watch a made-up reading club update live. No sign-in.',
};

// Public, no sign-in, nothing saved on a server: a judge can try it in seconds.
export default function DemoPage() {
  return (
    <div className="mx-auto min-h-svh max-w-[1280px] px-5 pb-16 sm:px-8 lg:px-12">
      <header className="flex h-14 items-center justify-between gap-4 border-b border-hair">
        <span className="flex items-center gap-3">
          <Wordmark />
          <Badge variant="dashed">Demo</Badge>
        </span>
        <Button asChild variant="outline">
          <a href="/sign-up">Start your own card</a>
        </Button>
      </header>

      <div className="flex flex-col gap-2 py-8">
        <h1 className="text-h1 font-bold tracking-[-0.03em]">Try the clock.</h1>
        <p className="max-w-[60ch] text-lead text-ink-2">
          Punch in to Reading, then punch out and watch today&rsquo;s slot fill. Your punches stay in this browser. The
          reading club and its members are made up.
        </p>
      </div>

      <DemoApp />

      <p className="mt-12 text-small text-ink-2">
        Liked it?{' '}
        <Link href="/" className="text-primary underline underline-offset-[3px] hover:text-accent-ink">
          See how punchcard works
        </Link>
        , or start your own card to track real habits with friends.
      </p>
    </div>
  );
}
