import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Clock, LogIn, LogOut, CheckCircle2, Calendar } from 'lucide-react';
import { attendanceApi } from '@/api/services';
import { useToast } from '@/contexts/ToastContext';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatCard } from '@/components/shared/StatCard';
import { SortableHead } from '@/components/shared/SortableHead';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { EmptyState } from '@/components/shared/EmptyState';
import { ErrorState } from '@/components/shared/ErrorState';
import { TableSkeleton } from '@/components/shared/Skeletons';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatDate, formatTime } from '@/utils/formatters';

export function MyAttendancePage() {
  const { toast } = useToast();
  const now = new Date();
  const [month, setMonth] = useState(now.getUTCMonth() + 1);
  const [year, setYear] = useState(now.getUTCFullYear());
  const [data, setData] = useState(null);
  const [sortState, setSortState] = useState({ key: 'date', dir: 'desc' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [clockLoading, setClockLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await attendanceApi.myAttendance({ month, year });
      setData(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [month, year]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSort = (key) => {
    setSortState((prev) =>
      prev.key === key ? { key, dir: prev.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' }
    );
  };

  const sortedRecords = useMemo(() => {
    const list = [...(data?.records || [])];
    const mult = sortState.dir === 'asc' ? 1 : -1;
    list.sort((a, b) => {
      if (sortState.key === 'workHours') return ((a.workHours || 0) - (b.workHours || 0)) * mult;
      if (sortState.key === 'status') return (a.status || '').localeCompare(b.status || '') * mult;
      return (new Date(a.date) - new Date(b.date)) * mult;
    });
    return list;
  }, [data, sortState]);

  const handleCheckIn = async () => {
    setClockLoading(true);
    try {
      await attendanceApi.checkIn({ location: 'Office / Remote' });
      toast({ title: 'Checked in successfully', variant: 'success' });
      load();
    } catch (err) {
      toast({ title: 'Check-in failed', description: err.message, variant: 'error' });
    } finally {
      setClockLoading(false);
    }
  };

  const handleCheckOut = async () => {
    setClockLoading(true);
    try {
      await attendanceApi.checkOut({});
      toast({ title: 'Checked out successfully', variant: 'success' });
      load();
    } catch (err) {
      toast({ title: 'Check-out failed', description: err.message, variant: 'error' });
    } finally {
      setClockLoading(false);
    }
  };

  const calendarCells = useMemo(() => {
    const records = data?.records || [];
    const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
    const firstWeekday = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
    const cells = [];
    for (let i = 0; i < firstWeekday; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const record = records.find((r) => new Date(r.date).toISOString().startsWith(iso));
      cells.push({ day: d, iso, record });
    }
    return cells;
  }, [data, month, year]);

  const today = data?.todayRecord;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Time & Attendance"
        title="My Attendance"
        description="Clock in and out daily, inspect your attendance history, and review your monthly calendar."
        actions={
          <div className="flex items-center gap-2">
            {!today?.checkIn ? (
              <Button size="sm" variant="accent" onClick={handleCheckIn} disabled={clockLoading}>
                <LogIn className="h-3.5 w-3.5" />
                {clockLoading ? 'Recording...' : 'Check In'}
              </Button>
            ) : !today?.checkOut ? (
              <Button size="sm" onClick={handleCheckOut} disabled={clockLoading}>
                <LogOut className="h-3.5 w-3.5" />
                {clockLoading ? 'Recording...' : 'Check Out'}
              </Button>
            ) : (
              <div className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Checked out ({today.workHours || 0}h today)
              </div>
            )}
          </div>
        }
      />

      {data?.summary ? (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard title="Present Days" value={data.summary.present} icon={CheckCircle2} tone="emerald" />
          <StatCard title="Late Arrivals" value={data.summary.late} icon={Clock} tone="amber" />
          <StatCard title="Half Days" value={data.summary.halfDay} icon={Calendar} tone="blue" />
          <StatCard title="Total Hours" value={`${data.summary.totalHours}h`} icon={Clock} tone="indigo" />
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3">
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
      </div>

      <Tabs defaultValue="history">
        <TabsList>
          <TabsTrigger value="history">Attendance History</TabsTrigger>
          <TabsTrigger value="calendar">Monthly Calendar</TabsTrigger>
        </TabsList>

        <TabsContent value="history">
          <Card>
            <CardContent className="p-0">
              {loading ? (
                <TableSkeleton rows={5} cols={5} />
              ) : error ? (
                <div className="p-4"><ErrorState message={error} onRetry={load} /></div>
              ) : !sortedRecords.length ? (
                <div className="p-6">
                  <EmptyState icon={Clock} title="No attendance records for this month" />
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <SortableHead label="Date" sortKey="date" sortState={sortState} onSort={handleSort} />
                      <TableHead>Check In</TableHead>
                      <TableHead>Check Out</TableHead>
                      <SortableHead label="Hours" sortKey="workHours" sortState={sortState} onSort={handleSort} />
                      <SortableHead label="Status" sortKey="status" sortState={sortState} onSort={handleSort} />
                      <TableHead>Location</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sortedRecords.map((rec) => (
                      <TableRow key={rec.id}>
                        <TableCell className="font-medium tabular-nums">{formatDate(rec.date)}</TableCell>
                        <TableCell className="text-xs tabular-nums">{formatTime(rec.checkIn)}</TableCell>
                        <TableCell className="text-xs tabular-nums">{formatTime(rec.checkOut)}</TableCell>
                        <TableCell className="text-xs font-medium tabular-nums">
                          {rec.workHours ? `${rec.workHours}h` : '—'}
                        </TableCell>
                        <TableCell><StatusBadge status={rec.status} /></TableCell>
                        <TableCell className="text-xs text-muted-foreground">{rec.location || '—'}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="calendar">
          <Card>
            <CardHeader>
              <CardTitle>Monthly Calendar View</CardTitle>
              <CardDescription>Daily check-in status and logged work hours</CardDescription>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <div className="min-w-[600px]">
                <div className="grid grid-cols-7 gap-2 text-center text-[11px] font-semibold uppercase text-muted-foreground pb-2">
                  {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                    <div key={d}>{d}</div>
                  ))}
                </div>
                <div className="grid grid-cols-7 gap-2">
                  {calendarCells.map((cell, idx) =>
                    cell ? (
                      <div
                        key={cell.iso}
                        className="min-h-[76px] rounded-xl border border-border p-2 bg-card flex flex-col justify-between"
                      >
                        <span className="text-xs font-semibold tabular-nums">{cell.day}</span>
                        {cell.record ? (
                          <div className="space-y-1">
                            <StatusBadge status={cell.record.status} />
                            {cell.record.workHours ? (
                              <p className="text-[10px] text-muted-foreground tabular-nums">
                                {cell.record.workHours}h logged
                              </p>
                            ) : null}
                          </div>
                        ) : (
                          <span className="text-[10px] text-muted-foreground/60">—</span>
                        )}
                      </div>
                    ) : (
                      <div key={`e-${idx}`} className="min-h-[76px] rounded-xl bg-muted/30" />
                    )
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
