import React from 'react';
import { cva } from 'class-variance-authority';
import { cn } from '@/utils/cn';

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors border whitespace-nowrap',
  {
    variants: {
      variant: {
        default: 'bg-brand-50 text-brand-600 border-brand-200/70 dark:bg-brand-900/50 dark:text-brand-200 dark:border-brand-700',
        secondary: 'bg-muted text-muted-foreground border-border',
        success: 'bg-[#EBF5F0] text-[#0C7C49] border-[#CBE7D8] dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800',
        warning: 'bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800',
        danger: 'bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800',
        info: 'bg-[#EBF5F0] text-[#0A683D] border-[#CBE7D8] dark:bg-emerald-950/40 dark:text-emerald-200 dark:border-emerald-800',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

function Badge({ className, variant, ...props }) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
