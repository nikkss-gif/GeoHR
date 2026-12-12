import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { CalendarDays, Eye, Plus, XCircle } from 'lucide-react';
import { leaveApi } from '@/api/services';
import { useToast } from '@/contexts/ToastContext';
import { PageHeader } from '@/components/shared/PageHeader';
import { DataTableToolbar } from '@/components/shared/DataTableToolbar';
import { SortableHead } from '@/components/shared/SortableHead';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { EmptyState } from '@/components/shared/EmptyState';
import { ErrorState } from '@/components/shared/ErrorState';
import { TableSkeleton } from '@/components/shared/Skeletons';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { formatDate } from '@/utils/formatters';

export function MyLeavesPage() {
  const { toast } = useToast();
  const [balances, setBalances] = useState([]);
  const [leaveTypes, setLeaveTypes] = useState([]);
  const [leaves, setLeaves] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [sortState, setSortState] = useState({ key: 'startDate', dir: 'desc' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [detailLeave, setDetailLeave] = useState(null);
  const [applyOpen, setApplyOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    leaveTypeId: '',
    startDate: '',
    endDate: '',
    isHalfDay: false,
    reason: '',
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [balRes, typesRes, listRes] = await Promise.all([
        leaveApi.myBalances(),
        leaveApi.listTypes(false),
        leaveApi.list({ limit: 50 }),
      ]);
      setBalances(balRes || []);
      setLeaveTypes(typesRes || []);
      setLeaves(listRes?.items || []);
      if (typesRes?.length && !form.leaveTypeId) {
        setForm((f) => ({ ...f, leaveTypeId: typesRes[0].id }));
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSort = (key) => {
    setSortState((prev) =>
      prev.key === key ? { key, dir: prev.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' }
    );
  };

  const filteredLeaves = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = leaves.filter((l) => {
      if (statusFilter && l.status !== statusFilter) return false;
      if (q && !l.leaveType.name.toLowerCase().includes(q) && !l.reason.toLowerCase().includes(q)) return false;
      return true;
    });
    const mult = sortState.dir === 'asc' ? 1 : -1;
    list.sort((a, b) => {
      if (sortState.key === 'totalDays') return (a.totalDays - b.totalDays) * mult;
      if (sortState.key === 'status') return a.status.localeCompare(b.status) * mult;
      return (new Date(a.startDate) - new Date(b.startDate)) * mult;
    });
    return list;
  }, [leaves, statusFilter, search, sortState]);

  const handleApply = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await leaveApi.apply({
        ...form,
        endDate: form.isHalfDay ? form.startDate : form.endDate,
      });
      toast({ title: 'Leave request submitted', description: 'HR has been notified for approval.', variant: 'success' });
      setApplyOpen(false);
      setForm({
        leaveTypeId: leaveTypes[0]?.id || '',
        startDate: '',
        endDate: '',
        isHalfDay: false,
        reason: '',
      });
      load();
    } catch (err) {
      toast({ title: 'Application failed', description: err.message, variant: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async (id) => {
    try {
      await leaveApi.cancel(id);
      toast({ title: 'Leave application cancelled', variant: 'success' });
      if (detailLeave?.id === id) setDetailLeave(null);
      load();
    } catch (err) {
      toast({ title: 'Cancel failed', description: err.message, variant: 'error' });
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Time Off"
        title="My Leaves"
        description="Track your leave balances, submit new applications, and inspect HR review comments."
        actions={
          <Button size="sm" onClick={() => setApplyOpen(true)}>
            <Plus className="h-4 w-4" />
            Apply for Leave
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {balances.map((b) => (
          <Card key={b.leaveTypeId} className="p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: b.color }} />
                {b.name}
              </span>
            </div>
            <p className="text-2xl font-semibold tabular-nums text-foreground">
              {b.remaining}
              <span className="text-xs font-normal text-muted-foreground"> / {b.allocated}d</span>
            </p>
            <p className="text-[11px] text-muted-foreground">
              Used {b.used}d {b.pending > 0 ? `· ${b.pending}d pending` : ''}
            </p>
          </Card>
        ))}
      </div>

      <Card>
        <DataTableToolbar
          search={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search leave policy or reason..."
          activeChips={
            statusFilter
              ? [{ key: 'status', label: 'Status', value: statusFilter, onRemove: () => setStatusFilter('') }]
              : []
          }
          onClearAll={() => { setSearch(''); setStatusFilter(''); }}
          filters={
            <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-40">
              <option value="">All Statuses</option>
              <option value="PENDING">Pending</option>
              <option value="APPROVED">Approved</option>
              <option value="REJECTED">Rejected</option>
              <option value="CANCELLED">Cancelled</option>
            </Select>
          }
        />

        <CardContent className="p-0">
          {loading ? (
            <TableSkeleton rows={4} cols={5} />
          ) : error ? (
            <div className="p-4"><ErrorState message={error} onRetry={load} /></div>
          ) : filteredLeaves.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={CalendarDays}
                title="No leave applications found"
                description="Need time off? Submit a leave request in seconds."
                actionLabel="Apply for Leave"
                onAction={() => setApplyOpen(true)}
              />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Leave Type</TableHead>
                  <SortableHead label="Period" sortKey="startDate" sortState={sortState} onSort={handleSort} />
                  <SortableHead label="Days" sortKey="totalDays" sortState={sortState} onSort={handleSort} />
                  <TableHead>Reason</TableHead>
                  <SortableHead label="Status" sortKey="status" sortState={sortState} onSort={handleSort} />
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredLeaves.map((l) => (
                  <TableRow key={l.id}>
                    <TableCell>
                      <span className="inline-flex items-center gap-1.5 font-medium text-xs">
                        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: l.leaveType.color }} />
                        {l.leaveType.name}
                      </span>
                    </TableCell>
                    <TableCell className="text-xs tabular-nums">
                      {formatDate(l.startDate, { month: 'short', day: 'numeric' })} –{' '}
                      {formatDate(l.endDate, { month: 'short', day: 'numeric', year: 'numeric' })}
                    </TableCell>
                    <TableCell className="text-xs font-semibold tabular-nums">{l.totalDays}d</TableCell>
                    <TableCell className="text-xs text-muted-foreground max-w-[220px] truncate">{l.reason}</TableCell>
                    <TableCell><StatusBadge status={l.status} /></TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-1">
                        <Button size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => setDetailLeave(l)}>
                          <Eye className="h-3.5 w-3.5" /> Details
                        </Button>
                        {l.status === 'PENDING' ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 px-2 text-xs text-rose-600"
                            onClick={() => handleCancel(l.id)}
                          >
                            <XCircle className="h-3.5 w-3.5" /> Cancel
                          </Button>
                        ) : null}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Leave Request Details Drawer */}
      <Sheet open={Boolean(detailLeave)} onOpenChange={(o) => !o && setDetailLeave(null)}>
        <SheetContent>
          {detailLeave ? (
            <>
              <SheetHeader>
                <div className="flex items-center gap-2">
                  <SheetTitle>{detailLeave.leaveType.name}</SheetTitle>
                  <StatusBadge status={detailLeave.status} />
                </div>
                <SheetDescription>
                  {formatDate(detailLeave.startDate)} – {formatDate(detailLeave.endDate)} ({detailLeave.totalDays} day(s))
                </SheetDescription>
              </SheetHeader>
              <div className="space-y-4 py-2 text-xs">
                <div className="space-y-1.5">
                  <Label>Reason</Label>
                  <div className="rounded-xl border border-border bg-muted/30 p-3">{detailLeave.reason}</div>
                </div>
                <div className="space-y-1.5">
                  <Label>HR Review Comment</Label>
                  <div className="rounded-xl border border-border bg-muted/30 p-3 text-muted-foreground">
                    {detailLeave.reviewComment || 'No review comment yet.'}
                  </div>
                </div>
              </div>
              <SheetFooter>
                {detailLeave.status === 'PENDING' ? (
                  <Button variant="destructive" onClick={() => handleCancel(detailLeave.id)}>
                    Cancel Application
                  </Button>
                ) : null}
                <Button variant="outline" onClick={() => setDetailLeave(null)}>Close</Button>
              </SheetFooter>
            </>
          ) : null}
        </SheetContent>
      </Sheet>

      {/* Apply Leave Modal */}
      <Dialog open={applyOpen} onOpenChange={setApplyOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Apply for Leave</DialogTitle>
            <DialogDescription>Select leave category and dates. Overlapping dates are validated automatically.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleApply} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Leave Type <span className="text-rose-500">*</span></Label>
              <Select
                value={form.leaveTypeId}
                onChange={(e) => setForm({ ...form, leaveTypeId: e.target.value })}
                required
              >
                {leaveTypes.map((lt) => (
                  <option key={lt.id} value={lt.id}>
                    {lt.name} ({lt.isPaid ? 'Paid' : 'Unpaid'})
                  </option>
                ))}
              </Select>
            </div>
            <label className="flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={form.isHalfDay}
                onChange={(e) => setForm({ ...form, isHalfDay: e.target.checked })}
              />
              Apply for a Half Day (0.5 day)
            </label>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Start Date <span className="text-rose-500">*</span></Label>
                <Input
                  type="date"
                  value={form.startDate}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      startDate: e.target.value,
                      endDate: f.isHalfDay || !f.endDate ? e.target.value : f.endDate,
                    }))
                  }
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>End Date <span className="text-rose-500">*</span></Label>
                <Input
                  type="date"
                  value={form.isHalfDay ? form.startDate : form.endDate}
                  disabled={form.isHalfDay}
                  min={form.startDate}
                  onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                  required
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Reason <span className="text-rose-500">*</span></Label>
              <Textarea
                value={form.reason}
                onChange={(e) => setForm({ ...form, reason: e.target.value })}
                placeholder="Briefly describe the reason for your leave..."
                required
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setApplyOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={submitting}>{submitting ? 'Submitting...' : 'Submit Application'}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
