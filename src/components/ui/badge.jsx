import * as React from 'react';
import { cva } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors',
  {
    variants: {
      variant: {
        default: 'border-transparent bg-primary text-primary-foreground',
        secondary: 'border-transparent bg-secondary text-secondary-foreground',
        destructive:
          'border-red-500/20 bg-red-500/10 text-red-600 dark:text-red-400',
        outline: 'border-border text-muted-foreground',
        gold: 'border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-400',
        indigo:
          'border-slate-500/25 bg-slate-500/10 text-slate-600 dark:text-slate-300',
        emerald:
          'border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

function Badge({ className, variant, ...props }) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
