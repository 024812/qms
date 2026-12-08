import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '@/lib/utils';

const cardVariants = cva('bg-card text-card-foreground flex flex-col gap-5 rounded-xl py-5', {
  variants: {
    variant: {
      default:
        'border border-border shadow-xs dark:bg-card/90 dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05),0_2px_12px_-4px_rgba(0,0,0,0.45)]',
      elevated:
        'border border-border shadow-sm hover:border-foreground/20 transition-[border-color,box-shadow,background-color] duration-200 dark:bg-card/90 dark:hover:border-white/[0.16] dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06),0_6px_20px_-6px_rgba(0,0,0,0.5)]',
      interactive:
        'border border-border hover:border-primary/40 hover:bg-card/95 transition-[border-color,box-shadow,background-color] duration-200 cursor-pointer dark:bg-card/85 dark:hover:bg-card dark:hover:border-white/[0.18] dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06),0_4px_16px_-4px_rgba(0,0,0,0.45)]',
      gradient:
        'bg-gradient-to-br from-primary/[0.06] via-card to-card border border-border shadow-xs dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.07),0_4px_18px_-4px_rgba(0,0,0,0.45)]',
      glass:
        'bg-card/75 backdrop-blur-xl border border-border shadow-md dark:bg-card/70 dark:border-white/[0.1] dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08),0_16px_40px_-12px_rgba(0,0,0,0.6)]',
    },
  },
  defaultVariants: {
    variant: 'default',
  },
});

export interface CardProps extends React.ComponentProps<'div'>, VariantProps<typeof cardVariants> {}

function Card({ className, variant, ...props }: CardProps) {
  return <div data-slot="card" className={cn(cardVariants({ variant }), className)} {...props} />;
}

function CardHeader({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="card-header"
      className={cn(
        '@container/card-header grid auto-rows-min grid-rows-[auto_auto] items-start gap-1.5 px-5 has-data-[slot=card-action]:grid-cols-[1fr_auto] [.border-b]:pb-5',
        className
      )}
      {...props}
    />
  );
}

function CardTitle({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="card-title"
      className={cn('leading-snug font-semibold tracking-tight', className)}
      {...props}
    />
  );
}

function CardDescription({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="card-description"
      className={cn('text-muted-foreground text-sm', className)}
      {...props}
    />
  );
}

function CardAction({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="card-action"
      className={cn('col-start-2 row-span-2 row-start-1 self-start justify-self-end', className)}
      {...props}
    />
  );
}

function CardContent({ className, ...props }: React.ComponentProps<'div'>) {
  return <div data-slot="card-content" className={cn('px-5', className)} {...props} />;
}

function CardFooter({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="card-footer"
      className={cn('flex items-center px-5 [.border-t]:pt-5', className)}
      {...props}
    />
  );
}

export { Card, CardHeader, CardFooter, CardTitle, CardAction, CardDescription, CardContent };
