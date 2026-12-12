import React from 'react';
import { cn } from '@/utils/cn';

export function PageHeader({ eyebrow = null, title, description, actions, className }) {
  return (
    <div className={cn('flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between', className)}>
      <div className="space-y-0.5">
        {eyebrow ? (
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#0C7C49] dark:text-emerald-400">
            {eyebrow}
          </p>
        ) : null}
        <h1 className="text-xl sm:text-[22px] font-semibold tracking-tight text-foreground">{title}</h1>
        {description ? <p className="text-sm text-muted-foreground">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div> : null}
    </div>
  );
}
