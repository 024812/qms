import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '@/lib/utils';

const buttonVariants = cva(
  "inline-flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium transition-[color,background-color,border-color,box-shadow,opacity] duration-150 disabled:pointer-events-none disabled:opacity-50 disabled:saturate-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:border-ring focus-visible:ring-ring/40 focus-visible:ring-[3px] focus-visible:ring-offset-0 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive active:opacity-90",
  {
    variants: {
      variant: {
        default:
          'bg-gradient-to-b from-indigo-500 to-indigo-600 text-white border border-indigo-400/25 shadow-[0_1px_2px_rgba(0,0,0,0.25),inset_0_1px_0_0_rgba(255,255,255,0.22)] hover:from-indigo-400 hover:to-indigo-500 hover:shadow-[0_4px_14px_-2px_rgba(99,102,241,0.45),inset_0_1px_0_0_rgba(255,255,255,0.28)]',
        destructive:
          'bg-destructive text-white border border-destructive/40 shadow-xs hover:bg-destructive/90 focus-visible:ring-destructive/20 dark:focus-visible:ring-destructive/40 dark:bg-destructive/85',
        outline:
          'border border-border bg-background/85 shadow-xs hover:bg-accent hover:text-accent-foreground hover:border-foreground/20 dark:bg-white/[0.03] dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] dark:hover:bg-white/[0.07] dark:hover:border-white/[0.16]',
        secondary:
          'bg-secondary text-secondary-foreground border border-border hover:bg-secondary/80 dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04)]',
        ghost: 'hover:bg-accent hover:text-accent-foreground dark:hover:bg-white/[0.06]',
        link: 'text-primary underline-offset-4 hover:underline active:text-primary/80',
      },
      size: {
        default: 'h-9 px-3.5 py-2 has-[>svg]:px-3',
        sm: 'h-8 rounded-lg gap-1.5 px-2.5 text-xs has-[>svg]:px-2.5',
        lg: 'h-10 rounded-lg px-5 has-[>svg]:px-4',
        icon: 'size-9',
        'icon-sm': 'size-8',
        'icon-lg': 'size-10',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  }) {
  const Comp = asChild ? Slot : 'button';

  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
