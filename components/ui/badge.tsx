import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { Slot } from 'radix-ui';
import { cn } from '@/lib/utils';

// Quiet Manuals §11 badge: micro mono, 18px tall, 1px ink border, square.
const badgeVariants = cva(
  'micro inline-flex h-[18px] w-fit shrink-0 items-center gap-2 rounded-none border px-2 whitespace-nowrap [&>svg]:pointer-events-none [&>svg]:size-3',
  {
    variants: {
      variant: {
        outline: 'border-ink text-ink',
        solid: 'border-ink bg-ink text-paper',
        dashed: 'border-dashed border-ink text-ink',
        muted: 'border-hair text-ink-2',
      },
    },
    defaultVariants: {
      variant: 'outline',
    },
  },
);

function Badge({
  className,
  variant = 'outline',
  asChild = false,
  ...props
}: React.ComponentProps<'span'> & VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : 'span';

  return <Comp data-slot="badge" data-variant={variant} className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
