import React from 'react';
import { Badge } from '@/components/ui/badge';

const STATUS_MAP = {
  ACTIVE: { label: 'Active', variant: 'success', dot: 'bg-[#0C7C49]' },
  ON_LEAVE: { label: 'On Leave', variant: 'warning', dot: 'bg-amber-500' },
  INACTIVE: { label: 'Inactive', variant: 'secondary', dot: 'bg-slate-400' },
  TERMINATED: { label: 'Terminated', variant: 'danger', dot: 'bg-rose-500' },
  PRESENT: { label: 'Present', variant: 'success', dot: 'bg-[#0C7C49]' },
  LATE: { label: 'Late', variant: 'warning', dot: 'bg-amber-500' },
  HALF_DAY: { label: 'Half Day', variant: 'info', dot: 'bg-emerald-500' },
  ABSENT: { label: 'Absent', variant: 'danger', dot: 'bg-rose-500' },
  HOLIDAY: { label: 'Holiday', variant: 'default', dot: 'bg-[#0C7C49]' },
  PENDING: { label: 'Pending', variant: 'warning', dot: 'bg-amber-500' },
  APPROVED: { label: 'Approved', variant: 'success', dot: 'bg-[#0C7C49]' },
  REJECTED: { label: 'Rejected', variant: 'danger', dot: 'bg-rose-500' },
  CANCELLED: { label: 'Cancelled', variant: 'secondary', dot: 'bg-slate-400' },
  DRAFT: { label: 'Draft', variant: 'secondary', dot: 'bg-slate-400' },
  PROCESSED: { label: 'Processed', variant: 'info', dot: 'bg-emerald-500' },
  PAID: { label: 'Paid', variant: 'success', dot: 'bg-[#0C7C49]' },
  ADMIN: { label: 'HR Admin', variant: 'default', dot: 'bg-[#0C7C49]' },
  EMPLOYEE: { label: 'Employee', variant: 'secondary', dot: 'bg-slate-400' },
  FULL_TIME: { label: 'Full Time', variant: 'info', dot: 'bg-[#0C7C49]' },
  PART_TIME: { label: 'Part Time', variant: 'secondary', dot: 'bg-slate-400' },
  CONTRACT: { label: 'Contract', variant: 'warning', dot: 'bg-amber-500' },
  INTERN: { label: 'Intern', variant: 'default', dot: 'bg-[#0C7C49]' },
};

export function StatusBadge({ status }) {
  const meta = STATUS_MAP[status] || { label: status || 'Unknown', variant: 'secondary', dot: 'bg-slate-400' };
  return (
    <Badge variant={meta.variant}>
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
      {meta.label}
    </Badge>
  );
}
