import React from 'react';
import { BarChart3 } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/utils/cn';

export function ChartCard({
  title,
  description,
  actions = null,
  isEmpty = false,
  emptyText = 'No data available for this period.',
  heightClass = 'h-[270px]',
  className,
  children,
}) {
  return (
    <Card className={cn('flex flex-col', className)}>
      <CardHeader className="flex-col gap-2 sm:flex-row sm:items-start sm:justify-between pb-3 space-y-0">
        <div className="space-y-0.5">
          <CardTitle>{title}</CardTitle>
          {description ? <CardDescription>{description}</CardDescription> : null}
        </div>
        {actions ? <div className="shrink-0">{actions}</div> : null}
      </CardHeader>
      <CardContent className={cn('flex-1', heightClass)}>
        {isEmpty ? (
          <div className="flex h-full flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/20 text-center p-4">
            <BarChart3 className="h-6 w-6 text-muted-foreground/60 mb-2" />
            <p className="text-xs text-muted-foreground">{emptyText}</p>
          </div>
        ) : (
          children
        )}
      </CardContent>
    </Card>
  );
}
