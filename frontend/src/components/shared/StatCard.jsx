import React from 'react';
import { Card } from '@/components/ui/card';
import { cn } from '@/utils/cn';

export function StatCard({ title, value, subtitle, icon: Icon, tone = 'green', trend = null, className, onClick }) {
  const toneClasses = {
    green: 'bg-[#EBF5F0] text-[#0C7C49] dark:bg-emerald-950/60 dark:text-emerald-300',
    indigo: 'bg-[#EBF5F0] text-[#0C7C49] dark:bg-emerald-950/60 dark:text-emerald-300',
    blue: 'bg-[#EBF5F0] text-[#0A683D] dark:bg-emerald-950/60 dark:text-emerald-300',
    emerald: 'bg-[#EBF5F0] text-[#0C7C49] dark:bg-emerald-950/60 dark:text-emerald-300',
    amber: 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300',
    rose: 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300',
    slate: 'bg-muted text-muted-foreground',
  };

  return (
    <Card
      onClick={onClick}
      className={cn(
        'p-5 animate-card-in hover-lift',
        onClick && 'cursor-pointer',
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1.5 min-w-0">
          <p className="text-xs font-medium text-muted-foreground truncate">{title}</p>
          <p className="text-2xl sm:text-[26px] font-semibold tracking-tight text-foreground tabular-nums">{value}</p>
          {subtitle ? (
            <p className="text-xs text-muted-foreground flex items-center gap-1.5">
              {trend ? (
                <span className="rounded-full bg-[#0C7C49] px-2 py-0.5 text-[10px] font-semibold text-white">
                  {trend}
                </span>
              ) : null}
              <span className="truncate">{subtitle}</span>
            </p>
          ) : null}
        </div>
        {Icon ? (
          <div className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-full', toneClasses[tone])}>
            <Icon className="h-4 w-4" />
          </div>
        ) : null}
      </div>
    </Card>
  );
}
