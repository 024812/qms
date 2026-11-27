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
        'relative overflow-hidden rounded-2xl border border-border bg-card/85 text-card-foreground backdrop-blur-xl shadow-sm',
        hoverEffect &&
          'transition-all duration-300 hover:bg-card hover:border-border/80 hover:shadow-md cursor-pointer',
        variant === 'slab' && 'bg-gradient-to-br from-card/95 to-card/70 border-border shadow-lg',
        className
      )}
      {...props}
    >
      {/* Glossy gradient overlay */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/30 via-transparent to-transparent opacity-50 dark:from-white/5" />

      <div className="relative z-10">{children}</div>
    </motion.div>
  );
}
