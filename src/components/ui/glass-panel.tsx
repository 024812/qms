'use client';

import { HTMLMotionProps, motion } from 'framer-motion';

import { useReducedMotion } from '@/hooks/useReducedMotion';
import { cn } from '@/lib/utils';

interface GlassPanelProps extends HTMLMotionProps<'div'> {
  children: React.ReactNode;
  className?: string;
  hoverEffect?: boolean;
  variant?: 'default' | 'defaut' | 'slab';
}

const panelVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.5,
      ease: [0.22, 1, 0.36, 1] as [number, number, number, number],
    },
  },
};

export function GlassPanel({
  children,
  className,
  hoverEffect = false,
  variant = 'default',
  ...props
}: GlassPanelProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.div
      variants={panelVariants}
      initial={prefersReducedMotion ? false : 'hidden'}
      whileInView={prefersReducedMotion ? undefined : 'visible'}
      viewport={{ once: true, margin: '-50px' }}
      className={cn(
        'relative overflow-hidden rounded-lg border border-border bg-card/95 text-card-foreground backdrop-blur-md shadow-xs dark:shadow-none',
        hoverEffect &&
          'transition-colors duration-150 hover:bg-card hover:border-foreground/20 cursor-pointer',
        variant === 'slab' && 'bg-card border-border shadow-sm dark:shadow-none',
        className
      )}
      {...props}
    >
      <div className="relative z-10">{children}</div>
    </motion.div>
  );
}
