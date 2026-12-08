import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center justify-center rounded-md border px-2 py-0.5 text-[11px] font-medium tabular-nums w-fit whitespace-nowrap shrink-0 [&>svg]:size-3 gap-1 [&>svg]:pointer-events-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive transition-[color,box-shadow,background-color,border-color] duration-150 ease-in-out overflow-hidden',
  {
    variants: {
      variant: {
        default:
          'border-primary/30 bg-primary/12 text-indigo-700 hover:bg-primary/18 dark:border-indigo-400/25 dark:bg-indigo-500/15 dark:text-indigo-300',
        secondary:
          'border-border bg-secondary/80 text-secondary-foreground hover:bg-secondary dark:bg-white/[0.06]',
        destructive:
          'border-destructive/30 bg-destructive/12 text-red-700 hover:bg-destructive/18 dark:border-red-400/25 dark:bg-red-500/15 dark:text-red-300',
        outline:
          'border-border text-foreground hover:bg-accent hover:text-accent-foreground dark:bg-white/[0.02]',
        success:
          'border-emerald-500/30 bg-emerald-500/12 text-emerald-700 dark:border-emerald-400/25 dark:bg-emerald-500/15 dark:text-emerald-300',
        warning:
          'border-amber-500/30 bg-amber-500/12 text-amber-700 dark:border-amber-400/25 dark:bg-amber-500/15 dark:text-amber-300',
        info: 'border-sky-500/30 bg-sky-500/12 text-sky-700 dark:border-sky-400/25 dark:bg-sky-500/15 dark:text-sky-300',
        neutral:
          'border-border bg-muted/70 text-muted-foreground hover:bg-muted dark:bg-white/[0.04]',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

function Badge({
  className,
  variant,
  asChild = false,
  ...props
}: React.ComponentProps<'span'> & VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : 'span';

  return (
    <Comp data-slot="badge" className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
