import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Clock,
  CalendarDays,
  Bell,
  Activity,
  LogIn,
  LogOut,
  CheckCircle2,
  ArrowUpRight,
  Plus,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from 'recharts';
import { attendanceApi, dashboardApi } from '@/api/services';
import { useCompany } from '@/contexts/CompanyContext';
import { useToast } from '@/contexts/ToastContext';
import { DashboardSkeleton } from '@/components/shared/Skeletons';
import { ErrorState } from '@/components/shared/ErrorState';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  formatCurrency,
  formatDate,
  formatRelativeTime,
  formatTime,
  getMonthName,
} from '@/utils/formatters';

export function EmployeeDashboardPage() {
  const { toast } = useToast();
  const { currency } = useCompany();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [clockLoading, setClockLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await dashboardApi.getEmployee();
      setData(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const peakDay = useMemo(() => {
    const chart = data?.attendanceChart || [];
    if (!chart.length) return '';
    return chart.reduce((best, cur) => (cur.hours > best.hours ? cur : best), chart[0]).date;
  }, [data]);

  const handleCheckIn = async () => {
    setClockLoading(true);
    try {
      await attendanceApi.checkIn({ location: data?.employee?.workLocation || 'Remote' });
      toast({ title: 'Checked in successfully', description: 'Your attendance has been recorded.', variant: 'success' });
      await load();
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
      toast({ title: 'Checked out successfully', description: 'Have a great rest of your day.', variant: 'success' });
      await load();
    } catch (err) {
      toast({ title: 'Check-out failed', description: err.message, variant: 'error' });
    } finally {
      setClockLoading(false);
    }
  };

  if (loading) return <DashboardSkeleton />;
  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!data) return null;

  const {
    employee,
    todayAttendance,
    attendanceSummary,
    attendanceChart = [],
    leaveBalances = [],
    recentLeaves = [],
    upcomingHolidays = [],
    recentNotifications = [],
    recentActivities = [],
    latestPayslip,
  } = data;

  const totalRemainingLeaves = leaveBalances
    .filter((b) => b.isPaid)
    .reduce((sum, b) => sum + b.remaining, 0);

  return (
    <div className="space-y-6">
      {/* Quixotic Greeting & Quick Action */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between pt-1">
        <h1 className="text-2xl sm:text-[30px] font-semibold tracking-tight text-foreground">
          Welcome Back, <span className="font-normal text-muted-foreground">{employee.firstName}</span>
        </h1>
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="rounded-full border border-border/80 bg-card px-4 py-1.5 text-xs font-medium text-muted-foreground shadow-subtle">
            {employee.employeeCode} · {employee.department?.name || 'Team'}
          </span>
          <Button variant="outline" size="sm" className="bg-card" asChild>
            <Link to="/portal/leaves">
              <Plus className="h-3.5 w-3.5" />
              Apply Leave
            </Link>
          </Button>
        </div>
      </div>

      {/* Top 3-Column Bento Grid */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left: Featured Green Shift Card + Hours Logged */}
        <div className="lg:col-span-4 flex flex-col gap-5 animate-card-in stagger-1">
          <Card className="p-5 flex-1 flex flex-col justify-between hover-lift">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-semibold text-foreground">Today&apos;s Shift</p>
                <p className="text-xs text-muted-foreground">{employee.designation}</p>
              </div>
              <Link
                to="/portal/attendance"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-background hover:bg-[#EBF5F0] hover:text-[#0C7C49]"
                aria-label="Open My Attendance"
              >
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="mt-4 rounded-[20px] bg-gradient-to-br from-[#0D8A50] via-[#0B7745] to-[#064E2D] p-5 text-white shadow-card relative overflow-hidden">
              <div className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-white/10 blur-xl" />
              <div className="flex items-center justify-between text-xs text-emerald-100">
                <span className="font-semibold uppercase tracking-wide">{employee.workLocation || 'Workspace'}</span>
                <Clock className="h-4 w-4 text-emerald-100" />
              </div>

              <div className="mt-4">
                {!todayAttendance?.checkIn ? (
                  <div className="space-y-3">
                    <p className="text-xs text-emerald-100">Not checked in yet today</p>
                    <Button
                      size="sm"
                      onClick={handleCheckIn}
                      disabled={clockLoading}
                      className="bg-white !text-[#095E36] hover:bg-emerald-50 font-semibold"
                    >
                      <LogIn className="h-3.5 w-3.5" />
                      {clockLoading ? 'Recording...' : 'Check In Now'}
                    </Button>
                  </div>
                ) : !todayAttendance?.checkOut ? (
                  <div className="space-y-3">
                    <p className="text-xs text-emerald-100">
                      Checked in at <strong className="text-white tabular-nums">{formatTime(todayAttendance.checkIn)}</strong>
                    </p>
                    <Button
                      size="sm"
                      onClick={handleCheckOut}
                      disabled={clockLoading}
                      className="bg-white !text-[#095E36] hover:bg-emerald-50 font-semibold"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      {clockLoading ? 'Recording...' : 'Check Out'}
                    </Button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 text-xs text-emerald-50 pt-1">
                    <CheckCircle2 className="h-4 w-4 text-emerald-200" />
                    <span>Shift complete ({todayAttendance.workHours || 0}h logged today)</span>
                  </div>
                )}
              </div>

              <div className="mt-5 flex items-center justify-between text-xs text-emerald-100 border-t border-white/15 pt-3">
                <span>Present: <strong className="text-white">{attendanceSummary.presentDays}d</strong></span>
                <span>Late: <strong className="text-white">{attendanceSummary.lateDays}d</strong></span>
                <span>Half: <strong className="text-white">{attendanceSummary.halfDays}d</strong></span>
              </div>
            </div>
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Hours Logged (Month)</p>
                <p className="mt-1 text-2xl font-bold tabular-nums text-foreground">{attendanceSummary.totalHours}h</p>
              </div>
              <span className="rounded-full bg-[#0C7C49] px-2.5 py-1 text-[11px] font-semibold text-white tabular-nums">
                {attendanceSummary.recordsThisMonth} days
              </span>
            </div>
          </Card>
        </div>

        {/* Center: Attendance History Pill-Bar Chart */}
        <Card className="lg:col-span-5 flex flex-col justify-between animate-card-in stagger-2 hover-lift">
          <CardHeader className="pb-2 flex-row items-start justify-between space-y-0">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-background border border-border/80 text-[#0C7C49]">
                <Clock className="h-4 w-4" />
              </div>
              <div>
                <CardTitle>Attendance History</CardTitle>
                <CardDescription>Daily logged hours across recent workdays</CardDescription>
              </div>
            </div>
            <Link
              to="/portal/attendance"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-background hover:bg-[#EBF5F0] hover:text-[#0C7C49]"
            >
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </CardHeader>
          <CardContent className="h-[255px] pt-2">
            {attendanceChart.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-muted-foreground">
                No attendance logs recorded this month yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={attendanceChart} margin={{ top: 12, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E9E6" vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#6B7280' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#6B7280' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    cursor={{ fill: 'rgba(12, 124, 73, 0.08)' }}
                    formatter={(v) => [`${v}h`, 'Logged Hours']}
                    contentStyle={{ borderRadius: '16px', border: '1px solid #E5E9E6', fontSize: '12px' }}
                  />
                  <Bar dataKey="hours" name="Work Hours" radius={[14, 14, 14, 14]} maxBarSize={32}>
                    {attendanceChart.map((entry) => (
                      <Cell key={entry.date} fill={entry.date === peakDay ? '#0C7C49' : '#94B9A6'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Right: Latest Net Pay + Leave Balance */}
        <div className="lg:col-span-3 flex flex-col gap-5 animate-card-in stagger-3">
          <Card className="p-5 flex-1 flex flex-col justify-between hover-lift">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-semibold text-foreground">Latest Payslip</p>
                <p className="text-xs text-muted-foreground">
                  {latestPayslip ? getMonthName(latestPayslip.month, latestPayslip.year) : 'No payslip yet'}
                </p>
              </div>
              <Link
                to="/portal/payroll"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-border bg-background hover:bg-[#EBF5F0] hover:text-[#0C7C49]"
              >
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="my-4 text-center space-y-1">
              <p className="text-2xl font-bold tabular-nums text-foreground">
                {latestPayslip ? formatCurrency(latestPayslip.netSalary, currency) : '—'}
              </p>
              {latestPayslip ? <StatusBadge status={latestPayslip.status} /> : null}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <Button size="sm" className="w-full text-xs" asChild>
                <Link to="/portal/payroll">Payslips</Link>
              </Button>
              <Button size="sm" variant="outline" className="w-full text-xs" asChild>
                <Link to="/portal/documents">Docs</Link>
              </Button>
            </div>
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#EBF5F0] text-[#0C7C49]">
                  <CalendarDays className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Paid Leave Balance</p>
                  <p className="text-xl font-bold tabular-nums text-foreground">{totalRemainingLeaves} days</p>
                </div>
              </div>
              <Button size="sm" variant="outline" className="h-7 text-xs" asChild>
                <Link to="/portal/leaves">Apply</Link>
              </Button>
            </div>
          </Card>
        </div>
      </div>

      {/* Leave Balances Strip */}
      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <div>
            <CardTitle>Leave Balances</CardTitle>
            <CardDescription>Annual entitlement, approved usage, and remaining days</CardDescription>
          </div>
          <Link
            to="/portal/leaves"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-background hover:bg-[#EBF5F0] hover:text-[#0C7C49]"
          >
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {leaveBalances.map((bal) => {
            const pct = bal.allocated > 0 ? Math.min(100, Math.round((bal.used / bal.allocated) * 100)) : 0;
            return (
              <div key={bal.leaveTypeId} className="rounded-2xl border border-border/80 bg-background/50 p-3.5 space-y-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: bal.color }} />
                  <span className="text-xs font-semibold text-foreground truncate">{bal.name}</span>
                </div>
                <p className="text-lg font-semibold tabular-nums text-foreground">
                  {bal.remaining} <span className="text-xs font-normal text-muted-foreground">/ {bal.allocated}d</span>
                </p>
                <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{ width: `${pct}%`, backgroundColor: bal.color }}
                  />
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Used: {bal.used}d {bal.pending > 0 ? `· Pending: ${bal.pending}d` : ''}
                </p>
              </div>
            );
          })}
        </CardContent>
      </Card>

      {/* Bottom Row: Notifications, Leave Requests, Holidays & Activity */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0 pb-3">
            <div>
              <CardTitle>Recent Notifications</CardTitle>
              <CardDescription>HR updates &amp; approvals</CardDescription>
            </div>
            <Bell className="h-4 w-4 text-[#0C7C49]" />
          </CardHeader>
          <CardContent className="space-y-2.5">
            {recentNotifications.length === 0 ? (
              <p className="text-xs text-muted-foreground py-4 text-center">No notifications yet.</p>
            ) : (
              recentNotifications.map((n) => (
                <div key={n.id} className="rounded-2xl border border-border/70 bg-background/50 p-3 text-xs space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-medium text-foreground truncate">{n.title}</p>
                    {!n.isRead ? <span className="h-2 w-2 rounded-full bg-[#0C7C49] shrink-0" /> : null}
                  </div>
                  <p className="text-muted-foreground line-clamp-2">{n.message}</p>
                  <p className="text-[10px] text-muted-foreground">{formatRelativeTime(n.createdAt)}</p>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0 pb-3">
            <div>
              <CardTitle>Recent Leave Requests</CardTitle>
              <CardDescription>Your latest applications</CardDescription>
            </div>
            <Link to="/portal/leaves" className="text-xs font-medium text-[#0C7C49] hover:underline">
              See all
            </Link>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {recentLeaves.length === 0 ? (
              <p className="text-xs text-muted-foreground py-4 text-center">No leave requests submitted yet.</p>
            ) : (
              recentLeaves.map((l) => (
                <div key={l.id} className="flex items-center justify-between gap-2 rounded-2xl border border-border/70 bg-background/50 p-3 text-xs">
                  <div className="min-w-0">
                    <p className="font-medium text-foreground truncate">{l.leaveType.name}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {formatDate(l.startDate, { month: 'short', day: 'numeric' })} –{' '}
                      {formatDate(l.endDate, { month: 'short', day: 'numeric' })} ({l.totalDays}d)
                    </p>
                  </div>
                  <StatusBadge status={l.status} />
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0 pb-3">
            <div>
              <CardTitle>Holidays &amp; Activity</CardTitle>
              <CardDescription>Upcoming dates &amp; account log</CardDescription>
            </div>
            <Activity className="h-4 w-4 text-[#0C7C49]" />
          </CardHeader>
          <CardContent className="space-y-3">
            {upcomingHolidays.slice(0, 3).map((h) => (
              <div key={h.id} className="flex items-center justify-between gap-2 rounded-2xl border border-border/70 bg-background/50 px-3 py-2 text-xs">
                <span className="font-medium text-foreground truncate">{h.name}</span>
                <Badge variant="success">{formatDate(h.date, { month: 'short', day: 'numeric' })}</Badge>
              </div>
            ))}
            {recentActivities.slice(0, 3).map((act) => (
              <div key={act.id} className="flex items-start gap-2 text-xs pt-1">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#0C7C49]" />
                <div>
                  <p className="text-foreground">{act.details}</p>
                  <p className="text-[10px] text-muted-foreground">{formatRelativeTime(act.createdAt)}</p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
