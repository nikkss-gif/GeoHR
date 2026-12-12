import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { CalendarDays, Check, Eye, Plus, X } from 'lucide-react';
import { leaveApi } from '@/api/services';
import { useToast } from '@/contexts/ToastContext';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { EmptyState } from '@/components/shared/EmptyState';
import { ErrorState } from '@/components/shared/ErrorState';
import { PaginationBar } from '@/components/shared/PaginationBar';
import { DataTableToolbar } from '@/components/shared/DataTableToolbar';
import { SortableHead } from '@/components/shared/SortableHead';
import { TableSkeleton } from '@/components/shared/Skeletons';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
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

export function LeavesPage() {
  const { toast } = useToast();
  const now = new Date();
  const [tab, setTab] = useState('requests');
  const [leaves, setLeaves] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [leaveTypes, setLeaveTypes] = useState([]);
  const [calendarData, setCalendarData] = useState({ leaves: [], holidays: [] });
  const [calMonth, setCalMonth] = useState(now.getUTCMonth() + 1);
  const [calYear, setCalYear] = useState(now.getUTCFullYear());

  const [filters, setFilters] = useState({ search: '', status: '', leaveTypeId: '', page: 1, limit: 10 });
  const [sortState, setSortState] = useState({ key: 'startDate', dir: 'desc' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [drawerLeave, setDrawerLeave] = useState(null);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewLoading, setReviewLoading] = useState(false);

  const [typeModalOpen, setTypeModalOpen] = useState(false);
  const [typeSaving, setTypeSaving] = useState(false);
  const [typeForm, setTypeForm] = useState({
    name: '',
    code: '',
    defaultDaysPerYear: 12,
    isPaid: true,
    carryForward: false,
    color: '#2563EB',
    description: '',
  });

  const loadLeaveTypes = async () => {
    try {
      const types = await leaveApi.listTypes(true);
      setLeaveTypes(types || []);
    } catch {
      // ignore
    }
  };

  const loadLeaves = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await leaveApi.list({
        search: filters.search,
        status: filters.status,
        leaveTypeId: filters.leaveTypeId,
        page: filters.page,
        limit: filters.limit,
      });
      setLeaves(res.items || []);
      setPagination(res.pagination);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  const loadCalendar = useCallback(async () => {
    try {
      const res = await leaveApi.calendar({ month: calMonth, year: calYear });
      setCalendarData(res || { leaves: [], holidays: [] });
    } catch {
      // ignore
    }
  }, [calMonth, calYear]);

  useEffect(() => {
    loadLeaveTypes();
  }, []);

  useEffect(() => {
    if (tab === 'requests') {
      const t = setTimeout(loadLeaves, 150);
      return () => clearTimeout(t);
    } else if (tab === 'calendar') {
      loadCalendar();
    }
  }, [tab, loadLeaves, loadCalendar]);

  const handleSort = (key) => {
    setSortState((prev) =>
      prev.key === key ? { key, dir: prev.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' }
    );
  };

  const sortedLeaves = useMemo(() => {
    const list = [...leaves];
    const mult = sortState.dir === 'asc' ? 1 : -1;
    list.sort((a, b) => {
      if (sortState.key === 'name') {
        return `${a.employee.firstName} ${a.employee.lastName}`.localeCompare(`${b.employee.firstName} ${b.employee.lastName}`) * mult;
      }
      if (sortState.key === 'totalDays') return (a.totalDays - b.totalDays) * mult;
      if (sortState.key === 'status') return a.status.localeCompare(b.status) * mult;
      return (new Date(a.startDate) - new Date(b.startDate)) * mult;
    });
    return list;
  }, [leaves, sortState]);

  const activeChips = useMemo(() => {
    const chips = [];
    if (filters.status) {
      chips.push({
        key: 'status',
        label: 'Status',
        value: filters.status,
        onRemove: () => setFilters((f) => ({ ...f, status: '', page: 1 })),
      });
    }
    if (filters.leaveTypeId) {
      const name = leaveTypes.find((lt) => lt.id === filters.leaveTypeId)?.name || 'Policy';
      chips.push({
        key: 'type',
        label: 'Policy',
        value: name,
        onRemove: () => setFilters((f) => ({ ...f, leaveTypeId: '', page: 1 })),
      });
    }
    return chips;
  }, [filters, leaveTypes]);

  const clearAll = () => setFilters((f) => ({ ...f, search: '', status: '', leaveTypeId: '', page: 1 }));

  const handleReviewAction = async (status) => {
    if (!drawerLeave) return;
    setReviewLoading(true);
    try {
      await leaveApi.review(drawerLeave.id, {
        status,
        reviewComment: reviewComment || null,
      });
      toast({
        title: `Leave request ${status.toLowerCase()}`,
        variant: 'success',
      });
      setDrawerLeave(null);
      setReviewComment('');
      loadLeaves();
    } catch (err) {
      toast({ title: 'Review failed', description: err.message, variant: 'error' });
    } finally {
      setReviewLoading(false);
    }
  };

  const handleCreateType = async (e) => {
    e.preventDefault();
    setTypeSaving(true);
    try {
      await leaveApi.createType({
        ...typeForm,
        defaultDaysPerYear: Number(typeForm.defaultDaysPerYear),
      });
      toast({ title: 'Leave type created', variant: 'success' });
      setTypeModalOpen(false);
      setTypeForm({
        name: '',
        code: '',
        defaultDaysPerYear: 12,
        isPaid: true,
        carryForward: false,
        color: '#2563EB',
        description: '',
      });
      loadLeaveTypes();
    } catch (err) {
      toast({ title: 'Creation failed', description: err.message, variant: 'error' });
    } finally {
      setTypeSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Time Off & Policies"
        title="Leave Management"
        description="Review employee leave requests, inspect team availability, and configure leave policies."
        actions={
          <Button size="sm" onClick={() => setTypeModalOpen(true)}>
            <Plus className="h-4 w-4" />
            New Leave Type
          </Button>
        }
      />

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="requests">Leave Applications</TabsTrigger>
          <TabsTrigger value="calendar">Leave Calendar</TabsTrigger>
          <TabsTrigger value="types">Leave Policies ({leaveTypes.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="requests" className="space-y-4">
          <Card>
            <DataTableToolbar
              search={filters.search}
              onSearchChange={(val) => setFilters((f) => ({ ...f, search: val, page: 1 }))}
              searchPlaceholder="Search employee name or code..."
              activeChips={activeChips}
              onClearAll={clearAll}
              filters={
                <>
                  <Select
                    value={filters.status}
                    onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value, page: 1 }))}
                    className="w-full sm:w-36"
                    aria-label="Filter by status"
                  >
                    <option value="">All Statuses</option>
                    <option value="PENDING">Pending</option>
                    <option value="APPROVED">Approved</option>
                    <option value="REJECTED">Rejected</option>
                    <option value="CANCELLED">Cancelled</option>
                  </Select>
                  <Select
                    value={filters.leaveTypeId}
                    onChange={(e) => setFilters((f) => ({ ...f, leaveTypeId: e.target.value, page: 1 }))}
                    className="w-full sm:w-44"
                    aria-label="Filter by leave type"
                  >
                    <option value="">All Leave Types</option>
                    {leaveTypes.map((lt) => (
                      <option key={lt.id} value={lt.id}>
                        {lt.name}
                      </option>
                    ))}
                  </Select>
                </>
              }
            />

            <CardContent className="p-0">
              {loading ? (
                <TableSkeleton rows={5} cols={6} />
              ) : error ? (
                <div className="p-4"><ErrorState message={error} onRetry={loadLeaves} /></div>
              ) : sortedLeaves.length === 0 ? (
                <div className="p-6">
                  <EmptyState
                    icon={CalendarDays}
                    title="No leave requests found"
                    description="Adjust your filters to view other applications."
                    actionLabel={activeChips.length || filters.search ? 'Clear Filters' : ''}
                    onAction={clearAll}
                  />
                </div>
              ) : (
                <>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <SortableHead label="Employee" sortKey="name" sortState={sortState} onSort={handleSort} />
                        <TableHead>Policy</TableHead>
                        <SortableHead label="Dates" sortKey="startDate" sortState={sortState} onSort={handleSort} />
                        <SortableHead label="Days" sortKey="totalDays" sortState={sortState} onSort={handleSort} />
                        <TableHead>Reason</TableHead>
                        <SortableHead label="Status" sortKey="status" sortState={sortState} onSort={handleSort} />
                        <TableHead className="text-right">Action</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {sortedLeaves.map((l) => (
                        <TableRow key={l.id}>
                          <TableCell>
                            <p className="font-medium text-foreground">
                              {l.employee.firstName} {l.employee.lastName}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {l.employee.employeeCode} · {l.employee.department?.name || 'General'}
                            </p>
                          </TableCell>
                          <TableCell>
                            <span className="inline-flex items-center gap-1.5 text-xs font-medium">
                              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: l.leaveType.color }} />
                              {l.leaveType.name}
                            </span>
                          </TableCell>
                          <TableCell className="text-xs tabular-nums">
                            {formatDate(l.startDate, { month: 'short', day: 'numeric' })} –{' '}
                            {formatDate(l.endDate, { month: 'short', day: 'numeric', year: 'numeric' })}
                          </TableCell>
                          <TableCell className="text-xs font-semibold tabular-nums">{l.totalDays}d</TableCell>
                          <TableCell className="text-xs text-muted-foreground max-w-[220px] truncate">
                            {l.reason}
                          </TableCell>
                          <TableCell><StatusBadge status={l.status} /></TableCell>
                          <TableCell className="text-right">
                            <Button
                              size="sm"
                              variant={l.status === 'PENDING' ? 'default' : 'outline'}
                              className="h-7 px-2.5 text-xs"
                              onClick={() => {
                                setReviewComment(l.reviewComment || '');
                                setDrawerLeave(l);
                              }}
                            >
                              <Eye className="h-3.5 w-3.5" />
                              {l.status === 'PENDING' ? 'Review' : 'Inspect'}
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                  <PaginationBar
                    pagination={pagination}
                    pageSize={filters.limit}
                    onPageSizeChange={(limit) => setFilters((f) => ({ ...f, limit, page: 1 }))}
                    onPageChange={(p) => setFilters((f) => ({ ...f, page: p }))}
                  />
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="calendar" className="space-y-4">
          <Card>
            <CardHeader className="flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle>Team Leave &amp; Holiday Schedule</CardTitle>
                <CardDescription>Approved absences and company holidays for the selected month</CardDescription>
              </div>
              <div className="flex items-center gap-2">
                <Select value={calMonth} onChange={(e) => setCalMonth(Number(e.target.value))} className="w-36">
                  {Array.from({ length: 12 }).map((_, i) => (
                    <option key={i + 1} value={i + 1}>
                      {new Date(Date.UTC(2026, i, 1)).toLocaleString('en-US', { month: 'long', timeZone: 'UTC' })}
                    </option>
                  ))}
                </Select>
                <Input type="number" value={calYear} onChange={(e) => setCalYear(Number(e.target.value))} className="w-24" />
              </div>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="space-y-3">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Approved Leaves ({calendarData.leaves?.length || 0})
                </h4>
                {!calendarData.leaves?.length ? (
                  <p className="text-xs text-muted-foreground rounded-xl border border-dashed border-border p-4 text-center">
                    No approved leaves in this month.
                  </p>
                ) : (
                  calendarData.leaves.map((l) => (
                    <div key={l.id} className="flex items-center justify-between rounded-xl border border-border p-3 text-xs">
                      <div>
                        <p className="font-semibold text-foreground">
                          {l.employee.firstName} {l.employee.lastName}
                        </p>
                        <p className="text-muted-foreground">
                          {l.leaveType.name} · {l.employee.department?.name || 'Team'}
                        </p>
                      </div>
                      <Badge variant="info" className="tabular-nums">
                        {formatDate(l.startDate, { month: 'short', day: 'numeric' })} –{' '}
                        {formatDate(l.endDate, { month: 'short', day: 'numeric' })}
                      </Badge>
                    </div>
                  ))
                )}
              </div>

              <div className="space-y-3">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Holidays ({calendarData.holidays?.length || 0})
                </h4>
                {!calendarData.holidays?.length ? (
                  <p className="text-xs text-muted-foreground rounded-xl border border-dashed border-border p-4 text-center">
                    No holidays scheduled in this month.
                  </p>
                ) : (
                  calendarData.holidays.map((h) => (
                    <div key={h.id} className="flex items-center justify-between rounded-xl border border-border p-3 text-xs">
                      <div>
                        <p className="font-semibold text-foreground">{h.name}</p>
                        <p className="text-muted-foreground">{h.description || h.type}</p>
                      </div>
                      <Badge variant="success">{formatDate(h.date, { month: 'short', day: 'numeric' })}</Badge>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="types">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {leaveTypes.map((lt) => (
              <Card key={lt.id} className="p-5 space-y-3 animate-card-in hover-lift">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="h-3 w-3 rounded-full" style={{ backgroundColor: lt.color }} />
                    <h3 className="text-sm font-semibold text-foreground">{lt.name}</h3>
                  </div>
                  <Badge variant={lt.isPaid ? 'success' : 'secondary'}>{lt.isPaid ? 'Paid' : 'Unpaid'}</Badge>
                </div>
                <p className="text-xs text-muted-foreground">{lt.description || 'Standard leave policy'}</p>
                <div className="flex items-center justify-between border-t border-border pt-3 text-xs">
                  <span className="text-muted-foreground">Annual Allowance</span>
                  <span className="font-semibold tabular-nums">{lt.defaultDaysPerYear} days / yr</span>
                </div>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>

      {/* Right-Side Slide-Over Leave Review Drawer */}
      <Sheet open={Boolean(drawerLeave)} onOpenChange={(o) => !o && setDrawerLeave(null)}>
        <SheetContent>
          {drawerLeave ? (
            <>
              <SheetHeader>
                <div className="flex items-center gap-2">
                  <SheetTitle>Leave Application Details</SheetTitle>
                  <StatusBadge status={drawerLeave.status} />
                </div>
                <SheetDescription>
                  Submitted by {drawerLeave.employee.firstName} {drawerLeave.employee.lastName} ({drawerLeave.employee.employeeCode})
                </SheetDescription>
              </SheetHeader>

              <div className="space-y-5 py-2 text-xs">
                <div className="rounded-xl border border-border bg-muted/30 p-4 space-y-2.5">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Department</span>
                    <span className="font-medium">{drawerLeave.employee.department?.name || 'General'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Leave Policy</span>
                    <span className="font-medium inline-flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: drawerLeave.leaveType.color }} />
                      {drawerLeave.leaveType.name}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Period</span>
                    <span className="font-medium tabular-nums">
                      {formatDate(drawerLeave.startDate)} – {formatDate(drawerLeave.endDate)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Duration</span>
                    <span className="font-semibold tabular-nums">{drawerLeave.totalDays} day(s)</span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label>Employee Reason</Label>
                  <div className="rounded-xl border border-border bg-card p-3 text-xs text-foreground leading-relaxed">
                    {drawerLeave.reason}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label>HR Review Comment</Label>
                  <Textarea
                    value={reviewComment}
                    disabled={drawerLeave.status !== 'PENDING'}
                    onChange={(e) => setReviewComment(e.target.value)}
                    placeholder="Add optional feedback for the employee..."
                  />
                </div>
              </div>

              <SheetFooter>
                {drawerLeave.status === 'PENDING' ? (
                  <>
                    <Button
                      variant="outline"
                      className="text-rose-600 border-rose-200 hover:bg-rose-50"
                      disabled={reviewLoading}
                      onClick={() => handleReviewAction('REJECTED')}
                    >
                      <X className="h-3.5 w-3.5" />
                      Reject
                    </Button>
                    <Button disabled={reviewLoading} onClick={() => handleReviewAction('APPROVED')}>
                      <Check className="h-3.5 w-3.5" />
                      {reviewLoading ? 'Saving...' : 'Approve Leave'}
                    </Button>
                  </>
                ) : (
                  <Button variant="outline" onClick={() => setDrawerLeave(null)}>
                    Close
                  </Button>
                )}
              </SheetFooter>
            </>
          ) : null}
        </SheetContent>
      </Sheet>

      {/* Create Leave Type Modal */}
      <Dialog open={typeModalOpen} onOpenChange={setTypeModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Create Leave Policy</DialogTitle>
            <DialogDescription>Define a new leave category and annual quota.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateType} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Name <span className="text-rose-500">*</span></Label>
                <Input
                  value={typeForm.name}
                  onChange={(e) => setTypeForm({ ...typeForm, name: e.target.value })}
                  placeholder="Bereavement Leave"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Code <span className="text-rose-500">*</span></Label>
                <Input
                  value={typeForm.code}
                  onChange={(e) => setTypeForm({ ...typeForm, code: e.target.value.toUpperCase() })}
                  placeholder="BEREAVE"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Days / Year <span className="text-rose-500">*</span></Label>
                <Input
                  type="number"
                  min="0"
                  max="365"
                  value={typeForm.defaultDaysPerYear}
                  onChange={(e) => setTypeForm({ ...typeForm, defaultDaysPerYear: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Badge Color</Label>
                <Input
                  type="color"
                  value={typeForm.color}
                  onChange={(e) => setTypeForm({ ...typeForm, color: e.target.value })}
                  className="h-9 p-1"
                />
              </div>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={typeForm.isPaid}
                  onChange={(e) => setTypeForm({ ...typeForm, isPaid: e.target.checked })}
                />
                Paid Leave
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={typeForm.carryForward}
                  onChange={(e) => setTypeForm({ ...typeForm, carryForward: e.target.checked })}
                />
                Carry Forward Unused Days
              </label>
            </div>
            <div className="space-y-1.5">
              <Label>Description</Label>
              <Textarea
                value={typeForm.description}
                onChange={(e) => setTypeForm({ ...typeForm, description: e.target.value })}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setTypeModalOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={typeSaving}>{typeSaving ? 'Creating...' : 'Create Leave Type'}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
