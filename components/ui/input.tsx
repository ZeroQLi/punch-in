import * as React from 'react';
import { cn } from '@/lib/utils';

// Quiet Manuals §11 input: surface ground, 1px hair, 40px, square.
// Focus: ink border plus the global accent ring. Error: accent border.
function Input({ className, type, ...props }: React.ComponentProps<'input'>) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        'h-10 w-full min-w-0 rounded-none border border-hair bg-surface px-3 text-body text-ink transition-colors duration-(--dur-1) ease-(--ease) outline-none placeholder:text-ink-2 focus-visible:border-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-40 aria-invalid:border-accent',
        className,
      )}
      {...props}
    />
  );
}

export { Input };
