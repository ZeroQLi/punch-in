import Link from 'next/link';
import { cn } from '@/lib/utils';

// §6: lowercase Schibsted 700, tracking -0.03em, in ink. Never below 96px wide.
export function Wordmark({ href = '/', className }: { href?: string; className?: string }) {
  return (
    <Link
      href={href}
      className={cn(
        'inline-flex min-h-10 min-w-24 items-center text-lead font-bold tracking-[-0.03em] text-ink lowercase',
        className,
      )}
    >
      punchcard
    </Link>
  );
}
