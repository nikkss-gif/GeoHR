import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Calendar as CalendarIcon, Clock, Download, Plus } from 'lucide-react';
import { attendanceApi, departmentApi, employeeApi, reportApi, triggerBlobDownload } from '@/api/services';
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { formatDate, formatTime } from '@/utils/formatters';

export function AttendancePage() {
  const { toast } = useToast();
  const now = new Date();
  const todayStr = now.toISOString().split('T')[0];

  const [tab, setTab] = useState('daily');
  const [dateFilter, setDateFilter] = useState(todayStr);
  const [month, setMonth] = useState(now.getUTCMonth() + 1);
  const [year, setYear] = useState(now.getUTCFullYear());
  const [departmentId, setDepartmentId] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [sortState, setSortState] = useState({ key: 'date', dir: 'desc' });

  const [records, setRecords] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [monthlySummary, setMonthlySummary] = useState([]);
  const [calendarRecords, setCalendarRecords] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [employees, setEmployees] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    employeeId: '',
    date: todayStr,
    status: 'PRESENT',
    checkInTime: '09:00',
    checkOutTime: '18:00',
    location: 'Jaipur HQ',
    notes: '',
  });

  useEffect(() => {
    Promise.all([departmentApi.list(), employeeApi.list({ limit: 100 })])
      .then(([depts, emps]) => {
        setDepartments(depts || []);
        setEmployees(emps?.items || []);
      })
      .catch(() => {});
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      if (tab === 'daily') {
        const res = await attendanceApi.list({
          date: dateFilter,
          departmentId,
          status: statusFilter,
          search,
          page,
          limit,
        });
        setRecords(res.items || []);
        setPagination(res.pagination);
      } else if (tab === 'report') {
        const res = await attendanceApi.monthlyReport({ month, year, departmentId });
        setMonthlySummary(res || []);
      } else if (tab === 'calendar') {
        const res = await attendanceApi.list({ month, year, departmentId, limit: 100 });
        setCalendarRecords(res.items || []);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [tab, dateFilter, month, year, departmentId, statusFilter, search, page, limit]);

  useEffect(() => {
    const t = setTimeout(loadData, 150);
    return () => clearTimeout(t);
  }, [loadData]);

  const handleSort = (key) => {
    setSortState((prev) =>
      prev.key === key ? { key, dir: prev.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' }
    );
  };

  const sortedRecords = useMemo(() => {
    const list = [...records];
    const mult = sortState.dir === 'asc' ? 1 : -1;
    list.sort((a, b) => {
      if (sortState.key === 'name') {
        return `${a.employee.firstName} ${a.employee.lastName}`.localeCompare(`${b.employee.firstName} ${b.employee.lastName}`) * mult;
      }
      if (sortState.key === 'status') return (a.status || '').localeCompare(b.status || '') * mult;
      if (sortState.key === 'workHours') return ((a.workHours || 0) - (b.workHours || 0)) * mult;
      return (new Date(a.date) - new Date(b.date)) * mult;
    });
    return list;
  }, [records, sortState]);

  const activeChips = useMemo(() => {
    const chips = [];
    if (dateFilter) {
      chips.push({
        key: 'date',
        label: 'Date',
        value: dateFilter,
        onRemove: () => { setDateFilter(''); setPage(1); },
      });
    }
    if (departmentId) {
      const name = departments.find((d) => d.id === departmentId)?.name || 'Department';
      chips.push({
        key: 'dept',
        label: 'Department',
        value: name,
        onRemove: () => { setDepartmentId(''); setPage(1); },
      });
    }
    if (statusFilter) {
      chips.push({
        key: 'status',
        label: 'Status',
        value: statusFilter,
        onRemove: () => { setStatusFilter(''); setPage(1); },
      });
    }
    return chips;
  }, [dateFilter, departmentId, statusFilter, departments]);

  const clearAll = () => {
    setSearch('');
    setDateFilter('');
    setDepartmentId('');
    setStatusFilter('');
    setPage(1);
  };

  const handleSaveRecord = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const checkIn = form.checkInTime ? `${form.date}T${form.checkInTime}:00.000Z` : null;
      const checkOut = form.checkOutTime ? `${form.date}T${form.checkOutTime}:00.000Z` : null;
      await attendanceApi.record({
        employeeId: form.employeeId,
        date: form.date,
        status: form.status,
        checkIn,
        checkOut,
        location: form.location,
        notes: form.notes,
      });
      toast({ title: 'Attendance saved', variant: 'success' });
      setModalOpen(false);
      loadData();
    } catch (err) {
      toast({ title: 'Save failed', description: err.message, variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleExportCsv = async () => {
    try {
      const blob = await reportApi.exportCsvBlob({ type: 'attendance', month, year, departmentId });
      triggerBlobDownload(blob, `attendance-report-${year}-${String(month).padStart(2, '0')}.csv`);
      toast({ title: 'Attendance CSV exported', variant: 'success' });
    } catch (err) {
      toast({ title: 'Export failed', description: err.message, variant: 'error' });
    }
  };

  const calendarDays = useMemo(() => {
    const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
    const firstWeekday = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
    const cells = [];
    for (let i = 0; i < firstWeekday; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const dayRecs = calendarRecords.filter((r) => new Date(r.date).toISOString().startsWith(iso));
      cells.push({
        day: d,
        iso,
        present: dayRecs.filter((r) => r.status === 'PRESENT').length,
        late: dayRecs.filter((r) => r.status === 'LATE' || r.isLate).length,
        half: dayRecs.filter((r) => r.status === 'HALF_DAY').length,
        leave: dayRecs.filter((r) => r.status === 'ON_LEAVE').length,
      });
    }
    return cells;
  }, [calendarRecords, month, year]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Time & Attendance"
        title="Attendance Management"
        description="Track daily check-ins, late arrivals, monthly attendance calendars, and employee hour summaries."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={handleExportCsv}>
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </Button>
            <Button
              size="sm"
              onClick={() => {
                setForm((f) => ({ ...f, employeeId: employees[0]?.id || '', date: dateFilter || todayStr }));
                setModalOpen(true);
              }}
            >
              <Plus className="h-3.5 w-3.5" />
              Mark Attendance
            </Button>
          </>
        }
      />

      <Tabs value={tab} onValueChange={(v) => { setTab(v); setPage(1); }}>
        <TabsList>
          <TabsTrigger value="daily">Daily Records</TabsTrigger>
          <TabsTrigger value="calendar">Attendance Calendar</TabsTrigger>
          <TabsTrigger value="report">Monthly Report</TabsTrigger>
        </TabsList>

        <TabsContent value="daily" className="space-y-4">
          <Card>
            <DataTableToolbar
              search={search}
              onSearchChange={(val) => { setSearch(val); setPage(1); }}
              searchPlaceholder="Search employee name or code..."
              activeChips={activeChips}
              onClearAll={clearAll}
              filters={
                <>
                  <Input
                    type="date"
                    value={dateFilter}
                    onChange={(e) => { setDateFilter(e.target.value); setPage(1); }}
                    className="w-full sm:w-40"
                    aria-label="Filter by date"
                  />
                  <Select
                    value={departmentId}
                    onChange={(e) => { setDepartmentId(e.target.value); setPage(1); }}
                    className="w-full sm:w-40"
                    aria-label="Filter by department"
                  >
                    <option value="">All Departments</option>
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </Select>
                  <Select
                    value={statusFilter}
                    onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
                    className="w-full sm:w-36"
                    aria-label="Filter by status"
                  >
                    <option value="">All Statuses</option>
                    <option value="PRESENT">Present</option>
                    <option value="LATE">Late</option>
                    <option value="HALF_DAY">Half Day</option>
                    <option value="ABSENT">Absent</option>
                    <option value="ON_LEAVE">On Leave</option>
                  </Select>
                </>
              }
            />

            <CardContent className="p-0">
              {loading ? (
                <TableSkeleton rows={6} cols={6} />
              ) : error ? (
                <div className="p-4"><ErrorState message={error} onRetry={loadData} /></div>
              ) : sortedRecords.length === 0 ? (
                <div className="p-6">
                  <EmptyState
                    icon={Clock}
                    title="No attendance records for this filter"
                    description="Clear filters or mark attendance manually."
                    actionLabel="Clear Filters"
                    onAction={clearAll}
                  />
                </div>
              ) : (
                <>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <SortableHead label="Employee" sortKey="name" sortState={sortState} onSort={handleSort} />
                        <SortableHead label="Date" sortKey="date" sortState={sortState} onSort={handleSort} />
                        <TableHead>Check In</TableHead>
                        <TableHead>Check Out</TableHead>
                        <SortableHead label="Hours" sortKey="workHours" sortState={sortState} onSort={handleSort} />
                        <SortableHead label="Status" sortKey="status" sortState={sortState} onSort={handleSort} />
                        <TableHead>Location / Notes</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {sortedRecords.map((rec) => (
                        <TableRow key={rec.id}>
                          <TableCell>
                            <p className="font-medium text-foreground">
                              {rec.employee.firstName} {rec.employee.lastName}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {rec.employee.employeeCode} · {rec.employee.department?.name || 'General'}
                            </p>
                          </TableCell>
                          <TableCell className="text-xs tabular-nums">{formatDate(rec.date)}</TableCell>
                          <TableCell className="text-xs tabular-nums">
                            {formatTime(rec.checkIn)}
                            {rec.isLate && rec.lateMinutes > 0 ? (
                              <span className="ml-1.5 text-[11px] font-medium text-amber-600">
                                +{rec.lateMinutes}m
                              </span>
                            ) : null}
                          </TableCell>
                          <TableCell className="text-xs tabular-nums">{formatTime(rec.checkOut)}</TableCell>
                          <TableCell className="text-xs tabular-nums font-medium">
                            {rec.workHours ? `${rec.workHours}h` : '—'}
                          </TableCell>
                          <TableCell><StatusBadge status={rec.status} /></TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {rec.location || rec.notes || '—'}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                  <PaginationBar
                    pagination={pagination}
                    pageSize={limit}
                    onPageSizeChange={(n) => { setLimit(n); setPage(1); }}
                    onPageChange={setPage}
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
                <CardTitle className="flex items-center gap-2">
                  <CalendarIcon className="h-4 w-4 text-muted-foreground" /> Monthly Attendance Calendar
                </CardTitle>
                <CardDescription>Click any day to inspect daily attendance records</CardDescription>
              </div>
              <div className="flex items-center gap-2">
                <Select value={month} onChange={(e) => setMonth(Number(e.target.value))} className="w-36">
                  {Array.from({ length: 12 }).map((_, i) => (
                    <option key={i + 1} value={i + 1}>
                      {new Date(Date.UTC(2026, i, 1)).toLocaleString('en-US', { month: 'long', timeZone: 'UTC' })}
                    </option>
                  ))}
                </Select>
                <Input type="number" value={year} onChange={(e) => setYear(Number(e.target.value))} className="w-24" />
              </div>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <div className="min-w-[600px]">
                <div className="grid grid-cols-7 gap-2 text-center text-[11px] font-semibold uppercase text-muted-foreground pb-2">
                  {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                    <div key={d}>{d}</div>
                  ))}
                </div>
                <div className="grid grid-cols-7 gap-2">
                  {calendarDays.map((cell, idx) =>
                    cell ? (
                      <button
                        key={cell.iso}
                        type="button"
                        onClick={() => {
                          setDateFilter(cell.iso);
                          setTab('daily');
                        }}
                        className="min-h-[78px] rounded-xl border border-border p-2 text-left hover:border-blue-400 transition-colors bg-card"
                      >
                        <p className="text-xs font-semibold tabular-nums text-foreground">{cell.day}</p>
                        <div className="mt-1.5 space-y-0.5 text-[10px]">
                          {cell.present > 0 ? <p className="text-emerald-600 font-medium">● {cell.present} Present</p> : null}
                          {cell.late > 0 ? <p className="text-amber-600 font-medium">● {cell.late} Late</p> : null}
                          {cell.leave > 0 ? <p className="text-blue-600 font-medium">● {cell.leave} Leave</p> : null}
                        </div>
                      </button>
                    ) : (
                      <div key={`empty-${idx}`} className="min-h-[78px] rounded-xl bg-muted/30" />
                    )
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="report" className="space-y-4">
          <Card>
            <CardHeader className="flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle>Monthly Employee Attendance Summary</CardTitle>
                <CardDescription>Rollup of present, late, half-day, and total hours per employee</CardDescription>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Select value={month} onChange={(e) => setMonth(Number(e.target.value))} className="w-36">
                  {Array.from({ length: 12 }).map((_, i) => (
                    <option key={i + 1} value={i + 1}>
                      {new Date(Date.UTC(2026, i, 1)).toLocaleString('en-US', { month: 'long', timeZone: 'UTC' })}
                    </option>
                  ))}
                </Select>
                <Input type="number" value={year} onChange={(e) => setYear(Number(e.target.value))} className="w-24" />
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {loading ? (
                <TableSkeleton rows={6} cols={6} />
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Employee</TableHead>
                      <TableHead>Department</TableHead>
                      <TableHead>Present</TableHead>
                      <TableHead>Late</TableHead>
                      <TableHead>Half Day</TableHead>
                      <TableHead>On Leave</TableHead>
                      <TableHead>Absent</TableHead>
                      <TableHead className="text-right">Total Hours</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {monthlySummary.map((row) => (
                      <TableRow key={row.employeeId}>
                        <TableCell>
                          <p className="font-medium text-foreground">{row.name}</p>
                          <p className="text-xs text-muted-foreground">{row.employeeCode}</p>
                        </TableCell>
                        <TableCell className="text-xs">{row.department}</TableCell>
                        <TableCell className="tabular-nums text-emerald-600 font-medium">{row.present}</TableCell>
                        <TableCell className="tabular-nums text-amber-600 font-medium">{row.late}</TableCell>
                        <TableCell className="tabular-nums text-blue-600 font-medium">{row.halfDay}</TableCell>
                        <TableCell className="tabular-nums">{row.onLeave}</TableCell>
                        <TableCell className="tabular-nums text-rose-600">{row.absent}</TableCell>
                        <TableCell className="text-right font-semibold tabular-nums">{row.totalHours}h</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Mark / Edit Attendance Dialog */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Record Employee Attendance</DialogTitle>
            <DialogDescription>Create or override an attendance entry for a specific date.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveRecord} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Employee <span className="text-rose-500">*</span></Label>
              <Select value={form.employeeId} onChange={(e) => setForm({ ...form, employeeId: e.target.value })} required>
                <option value="">Select Employee</option>
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.firstName} {emp.lastName} ({emp.employeeCode})
                  </option>
                ))}
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Date <span className="text-rose-500">*</span></Label>
                <Input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} required />
              </div>
              <div className="space-y-1.5">
                <Label>Status <span className="text-rose-500">*</span></Label>
                <Select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                  <option value="PRESENT">Present</option>
                  <option value="LATE">Late</option>
                  <option value="HALF_DAY">Half Day</option>
                  <option value="ABSENT">Absent</option>
                  <option value="ON_LEAVE">On Leave</option>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Check-in Time</Label>
                <Input type="time" value={form.checkInTime} onChange={(e) => setForm({ ...form, checkInTime: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label>Check-out Time</Label>
                <Input type="time" value={form.checkOutTime} onChange={(e) => setForm({ ...form, checkOutTime: e.target.value })} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Location / Notes</Label>
              <Input
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Optional note or work mode"
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save Record'}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
