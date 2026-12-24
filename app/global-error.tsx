'use client';

import * as Sentry from '@sentry/nextjs';
import { useEffect } from 'react';
import './globals.css';

// Replaces the root layout when it crashes, so it brings its own styles.
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="en">
      <body className="bg-paper font-sans text-ink">
        <main className="mx-auto flex min-h-svh max-w-[1280px] flex-col items-start justify-center gap-4 px-5 sm:px-8 lg:px-12">
          <p className="micro text-ink-2">punchcard</p>
          <h1 className="text-h2 font-bold tracking-[-0.02em]">Something stopped the clock.</h1>
          <p className="max-w-[52ch] text-body text-ink-2">
            The error was reported. Your punches are saved. Try again, or reload the page.
          </p>
          <button
            type="button"
            onClick={reset}
            className="h-10 bg-primary px-4 text-small font-bold text-on-primary hover:bg-primary-hover"
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
