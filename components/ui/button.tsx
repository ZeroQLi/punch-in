import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { Slot } from 'radix-ui';

import { cn } from '@/lib/utils';

// Quiet Manuals §11: square, 40px tall, 14px bold labels, no shadows.
// Focus uses the global :focus-visible accent ring.
const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-none border border-transparent font-sans text-small font-bold whitespace-nowrap transition-colors duration-(--dur-1) ease-(--ease) select-none disabled:pointer-events-none disabled:opacity-40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_svg]:stroke-[1.5]",
  {
    variants: {
      variant: {
        default: 'bg-primary text-on-primary hover:bg-primary-hover',
        // The one orange call to action per view. Ink label; hover underlines, never darkens.
        accent: 'bg-accent text-on-accent underline-offset-[3px] hover:underline',
        outline: 'border-ink bg-transparent text-ink hover:bg-wash',
        secondary: 'border-ink bg-transparent text-ink hover:bg-wash',
        ghost: 'text-ink underline-offset-[3px] hover:underline',
        destructive: 'border-accent bg-transparent text-accent-ink hover:bg-accent-10',
        link: 'h-auto px-0 text-primary underline decoration-1 underline-offset-[3px] hover:text-accent-ink',
      },
      size: {
        default: 'h-10 px-4',
        sm: 'h-8 px-3',
        lg: 'h-12 px-6',
        xl: 'h-16 px-8 text-body',
        icon: 'size-10',
        'icon-sm': 'size-8',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);

function Button({
  className,
  variant = 'default',
  size = 'default',
  asChild = false,
  ...props
}: React.ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  }) {
  const Comp = asChild ? Slot.Root : 'button';

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
