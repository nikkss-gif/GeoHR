import React from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import { TableHead } from '@/components/ui/table';
import { cn } from '@/utils/cn';

export function SortableHead({ label, sortKey, sortState, onSort, className }) {
  const active = sortState?.key === sortKey;
  const dir = active ? sortState.dir : null;

  return (
    <TableHead className={className}>
      <button
        type="button"
        onClick={() => onSort(sortKey)}
        className={cn(
          'inline-flex items-center gap-1.5 font-semibold uppercase tracking-wider transition-colors hover:text-foreground',
          active && 'text-foreground'
        )}
      >
        <span>{label}</span>
        {dir === 'asc' ? (
          <ArrowUp className="h-3 w-3 text-[#0C7C49]" />
        ) : dir === 'desc' ? (
          <ArrowDown className="h-3 w-3 text-[#0C7C49]" />
        ) : (
          <ArrowUpDown className="h-3 w-3 opacity-45" />
        )}
      </button>
    </TableHead>
  );
}
