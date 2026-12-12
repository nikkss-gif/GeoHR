import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  CalendarDays,
  Clock,
  CreditCard,
  Plus,
  Users,
  Cake,
  Activity,
  CheckCircle2,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
  PieChart,
  Pie,
} from 'recharts';
import { dashboardApi } from '@/api/services';
import { useAuth } from '@/contexts/AuthContext';
import { useCompany } from '@/contexts/CompanyContext';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { DashboardSkeleton } from '@/components/shared/Skeletons';
import { ErrorState } from '@/components/shared/ErrorState';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  formatCurrency,
  formatDate,
  formatRelativeTime,
  getInitials,
  resolveAssetUrl,
} from '@/utils/formatters';

const GREEN_PALETTE = ['#0C7C49', '#2E9B68', '#68B690', '#9ACBB2', '#CBE7D8'];

export function AdminDashboardPage() {
  const { user } = useAuth();
  const { company, currency } = useCompany();
  const [data, setData] = useState(null);
  const [rangeMonths, setRangeMonths] = useState(6);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await dashboardApi.getAdmin();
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

  const attendanceSeries = useMemo(() => {
    const raw = (data?.monthlyAttendanceChart || []).slice(-rangeMonths);
    return raw.map((item) => ({
      ...item,
      total: (item.present || 0) + (item.late || 0) + (item.halfDay || 0),
    }));
  }, [data, rangeMonths]);

  const peakMonth = useMemo(() => {
    if (!attendanceSeries.length) return '';
    return attendanceSeries.reduce((best, cur) => (cur.total > best.total ? cur : best), attendanceSeries[0]).month;
  }, [attendanceSeries]);

  const growthSeries = useMemo(
    () => (data?.employeeGrowthChart || []).slice(-rangeMonths),
    [data, rangeMonths]
  );

  const payrollSeries = useMemo(
    () => (data?.monthlyPayrollOverview || []).slice(-rangeMonths),
    [data, rangeMonths]
  );

  if (loading) return <DashboardSkeleton />;
  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!data) return null;

  const {
    metrics,
    departmentDistribution = [],
    pendingApprovals = [],
    upcomingBirthdays = [],
    recentJoinings = [],
    recentActivities = [],
    upcomingHolidays = [],
  } = data;

  const latestPayrollNet =
    [...payrollSeries].reverse().find((p) => p.net > 0)?.net || 0;
  const adminFirstName = user?.employee?.firstName || 'Admin';

  return (
    <div className="space-y-6">
      {/* Quixotic Greeting & Action Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between pt-1">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-2xl sm:text-[30px] font-semibold tracking-tight text-foreground">
              Welcome Back, <span className="font-normal text-muted-foreground">HR</span>
            </h1>
            {company?.name && (
              <span className="rounded-full border border-[#CBE4D6] bg-[#EBF5F0] px-3 py-1 text-xs font-semibold text-[#0C7C49]">
                {company.name}
              </span>
            )}
          </div>
          {company?.overview && (
            <p className="mt-1 text-xs text-muted-foreground max-w-2xl line-clamp-1">
              {company.overview}
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center rounded-full border border-border/80 bg-card p-1 shadow-subtle">
            <button
              type="button"
              onClick={() => setRangeMonths(6)}
              className={`rounded-full px-3.5 py-1 text-xs font-medium transition-colors ${
                rangeMonths === 6 ? 'bg-[#0C7C49] text-white' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              6 Months
            </button>
            <button
              type="button"
              onClick={() => setRangeMonths(3)}
              className={`rounded-full px-3.5 py-1 text-xs font-medium transition-colors ${
                rangeMonths === 3 ? 'bg-[#0C7C49] text-white' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              3 Months
            </button>
          </div>
          <Button variant="outline" size="sm" className="bg-card" asChild>
            <Link to="/admin/employees">
              <Plus className="h-3.5 w-3.5" />
              Add Employee
            </Link>
          </Button>
        </div>
      </div>

      {/* Top 3-Column Bento Grid (Quixotic Layout) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left Column: Green Workforce Hero Card + Present Today Stat */}
        <div className="lg:col-span-4 flex flex-col gap-5 animate-card-in stagger-1">
          <Card className="p-5 flex-1 flex flex-col justify-between hover-lift">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-semibold text-foreground">Workforce Overview</p>
                <p className="text-xs text-muted-foreground">Total headcount &amp; active status</p>
              </div>
              <Link
                to="/admin/employees"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-background text-foreground hover:bg-[#EBF5F0] hover:text-[#0C7C49] transition-colors"
                aria-label="Open Employee Directory"
              >
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>

            {/* Quixotic Featured Green Card */}
            <div className="mt-4 rounded-[20px] bg-gradient-to-br from-[#0D8A50] via-[#0B7745] to-[#064E2D] p-5 text-white shadow-card relative overflow-hidden">
              <div className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-white/10 blur-xl" />
              <div className="flex items-center justify-between text-xs text-emerald-100">
                <span className="font-semibold tracking-wide uppercase">GeoHR Roster</span>
                <Users className="h-4 w-4 text-emerald-100" />
              </div>
              <p className="mt-3 text-xs text-emerald-100/90">Total Employees</p>
              <p className="mt-0.5 text-3xl font-bold tracking-tight tabular-nums">{metrics.totalEmployees}</p>
              <div className="mt-5 flex items-center justify-between text-xs text-emerald-100 border-t border-white/15 pt-3">
                <span>Active: <strong className="text-white">{metrics.activeEmployees}</strong></span>
                <span>Depts: <strong className="text-white">{metrics.departmentCount}</strong></span>
                <span>On Leave: <strong className="text-white">{metrics.employeesOnLeave}</strong></span>
              </div>
            </div>
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Attendance Today</p>
                <div className="mt-1 flex items-baseline gap-2">
                  <p className="text-2xl font-bold tabular-nums text-foreground">
                    {metrics.presentToday} <span className="text-sm font-normal text-muted-foreground">Present</span>
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-[#0C7C49] px-2.5 py-1 text-[11px] font-semibold text-white tabular-nums">
                {metrics.absentToday} Absent · {metrics.lateToday} Late
              </span>
            </div>
          </Card>
        </div>

        {/* Center Column: Attendance Trends (Quixotic Pill-Bar Chart) */}
        <Card className="lg:col-span-5 flex flex-col justify-between animate-card-in stagger-2 hover-lift">
          <CardHeader className="pb-2 flex-row items-start justify-between space-y-0">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-background border border-border/80 text-[#0C7C49]">
                <Clock className="h-4 w-4" />
              </div>
              <div>
                <CardTitle>Attendance Overview</CardTitle>
                <CardDescription>Monthly check-ins across active staff</CardDescription>
              </div>
            </div>
            <Link
              to="/admin/attendance"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-background text-foreground hover:bg-[#EBF5F0] hover:text-[#0C7C49] transition-colors"
              aria-label="Open Attendance"
            >
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </CardHeader>

          <CardContent className="h-[255px] pt-2">
            {attendanceSeries.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-muted-foreground">
                No attendance data available.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={attendanceSeries} margin={{ top: 14, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E9E6" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#6B7280' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#6B7280' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    cursor={{ fill: 'rgba(12, 124, 73, 0.06)' }}
                    contentStyle={{
                      borderRadius: '16px',
                      border: '1px solid #E5E9E6',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="total" name="Check-ins" radius={[16, 16, 16, 16]} maxBarSize={44}>
                    {attendanceSeries.map((entry) => (
                      <Cell
                        key={entry.month}
                        fill={entry.month === peakMonth ? '#0C7C49' : '#94B9A6'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Right Column: Monthly Payroll / Growth Area Card + Pending Requests */}
        <div className="lg:col-span-3 flex flex-col gap-5 animate-card-in stagger-3">
          <Card className="p-5 flex-1 flex flex-col justify-between hover-lift">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-semibold text-foreground">Monthly Payroll</p>
                <p className="text-xs text-muted-foreground">Latest net disbursement</p>
              </div>
              <Link
                to="/admin/payroll"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-border bg-background hover:bg-[#EBF5F0] hover:text-[#0C7C49]"
              >
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="my-2 text-center">
              <p className="text-2xl font-bold tracking-tight tabular-nums text-foreground">
                {formatCurrency(latestPayrollNet, currency)}
              </p>
            </div>

            <div className="h-[100px] -mx-2">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={growthSeries} margin={{ top: 4, right: 6, left: 6, bottom: 0 }}>
                  <defs>
                    <linearGradient id="quixoticGreenFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0C7C49" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#0C7C49" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <Tooltip
                    formatter={(v) => [`${v} staff`, 'Active Headcount']}
                    contentStyle={{ borderRadius: '12px', fontSize: '11px' }}
                  />
                  <Area
                    type="monotone"
                    dataKey="headcount"
                    stroke="#0C7C49"
                    strokeWidth={2}
                    fill="url(#quixoticGreenFill)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2">
              <Button size="sm" className="w-full text-xs" asChild>
                <Link to="/admin/payroll">Payroll</Link>
              </Button>
              <Button size="sm" variant="outline" className="w-full text-xs" asChild>
                <Link to="/admin/reports">Reports</Link>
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
                  <p className="text-xs text-muted-foreground">Pending Leaves</p>
                  <p className="text-xl font-bold tabular-nums text-foreground">{metrics.pendingLeavesCount}</p>
                </div>
              </div>
              <Button size="sm" variant="outline" className="h-7 text-xs" asChild>
                <Link to="/admin/leaves">Review</Link>
              </Button>
            </div>
          </Card>
        </div>
      </div>

      {/* Bottom Bento Grid: Recent Activities / Approvals Table + Department Donut + Birthdays/Team */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Recent Activities & Pending Approvals Table Card (Quixotic Payment History Style) */}
        <Card className="lg:col-span-8">
          <CardHeader className="pb-3 flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>Recent Activities &amp; Leave Approvals</CardTitle>
              <CardDescription>Live workforce events and pending review queue</CardDescription>
            </div>
            <Link
              to="/admin/activity-logs"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-background hover:bg-[#EBF5F0] hover:text-[#0C7C49]"
              aria-label="All Activity Logs"
            >
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </CardHeader>
          <CardContent className="space-y-4">
            {pendingApprovals.length > 0 ? (
              <div className="space-y-2">
                {pendingApprovals.slice(0, 3).map((l) => (
                  <Link
                    key={l.id}
                    to="/admin/leaves"
                    className="flex items-center justify-between gap-3 rounded-2xl border border-border/70 bg-background/60 px-4 py-2.5 hover:bg-[#EBF5F0]/50 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar className="h-8 w-8">
                        <AvatarImage src={resolveAssetUrl(l.employee.avatarUrl)} />
                        <AvatarFallback>{getInitials(l.employee.firstName, l.employee.lastName)}</AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-foreground truncate">
                          {l.employee.firstName} {l.employee.lastName}
                        </p>
                        <p className="text-[11px] text-muted-foreground truncate">
                          {l.leaveType.name} · {l.totalDays}d ({formatDate(l.startDate, { month: 'short', day: 'numeric' })})
                        </p>
                      </div>
                    </div>
                    <StatusBadge status={l.status} />
                  </Link>
                ))}
              </div>
            ) : (
              <div className="flex items-center gap-2 rounded-2xl bg-[#EBF5F0] px-4 py-2.5 text-xs text-[#0C7C49]">
                <CheckCircle2 className="h-4 w-4" />
                <span>All leave applications have been reviewed.</span>
              </div>
            )}

            <div className="divide-y divide-border/70">
              {recentActivities.slice(0, 4).map((act) => (
                <div key={act.id} className="flex items-center justify-between gap-3 py-2.5 text-xs">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-background border border-border/80 text-[#0C7C49]">
                      <Activity className="h-3.5 w-3.5" />
                    </span>
                    <div className="min-w-0">
                      <p className="font-medium text-foreground truncate">{act.details}</p>
                      <p className="text-[11px] text-muted-foreground">{act.actorName}</p>
                    </div>
                  </div>
                  <span className="text-[11px] text-muted-foreground shrink-0 tabular-nums">
                    {formatRelativeTime(act.createdAt)}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Right Stack: Department Distribution + Upcoming Birthdays & Recent Joinings */}
        <div className="lg:col-span-4 flex flex-col gap-5">
          <Card className="p-5">
            <div className="flex items-start justify-between mb-2">
              <div>
                <p className="text-sm font-semibold text-foreground">Employee Statistics</p>
                <p className="text-xs text-muted-foreground">Headcount by department</p>
              </div>
              <Link
                to="/admin/departments"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-border bg-background hover:bg-[#EBF5F0] hover:text-[#0C7C49]"
              >
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="flex items-center gap-4">
              <div className="h-[115px] w-[115px] shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={departmentDistribution}
                      dataKey="count"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={32}
                      outerRadius={52}
                      paddingAngle={3}
                    >
                      {departmentDistribution.map((entry, idx) => (
                        <Cell key={entry.id} fill={GREEN_PALETTE[idx % GREEN_PALETTE.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ borderRadius: '12px', fontSize: '11px' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex-1 space-y-1.5 min-w-0">
                {departmentDistribution.slice(0, 5).map((dept, idx) => (
                  <div key={dept.id} className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1.5 truncate">
                      <span
                        className="h-2 w-2 rounded-full shrink-0"
                        style={{ backgroundColor: GREEN_PALETTE[idx % GREEN_PALETTE.length] }}
                      />
                      <span className="truncate text-foreground">{dept.name}</span>
                    </span>
                    <span className="font-semibold tabular-nums text-muted-foreground">{dept.count}</span>
                  </div>
                ))}
              </div>
            </div>
          </Card>

          {/* Quixotic Avatar-Stack Card: Upcoming Birthdays & Recent Joinings */}
          <Card className="p-5 space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                  <Cake className="h-4 w-4 text-[#0C7C49]" /> Upcoming Birthdays
                </p>
                <p className="text-xs text-muted-foreground">Celebrations &amp; recent hires</p>
              </div>
              <Link
                to="/admin/holidays"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-border bg-background hover:bg-[#EBF5F0] hover:text-[#0C7C49]"
              >
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="flex items-center -space-x-2">
              {recentJoinings.slice(0, 4).map((emp) => (
                <Avatar key={emp.id} className="h-10 w-10 border-2 border-card">
                  <AvatarImage src={resolveAssetUrl(emp.avatarUrl)} />
                  <AvatarFallback>{getInitials(emp.firstName, emp.lastName)}</AvatarFallback>
                </Avatar>
              ))}
              {metrics.totalEmployees > 4 ? (
                <div className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-card bg-[#0C7C49] text-xs font-semibold text-white">
                  +{metrics.totalEmployees - 4}
                </div>
              ) : null}
            </div>

            <div className="space-y-2 border-t border-border/70 pt-3 text-xs">
              {upcomingBirthdays.slice(0, 2).map((emp) => (
                <div key={emp.id} className="flex items-center justify-between">
                  <span className="font-medium text-foreground truncate">
                    {emp.firstName} {emp.lastName}
                  </span>
                  <span className="rounded-full bg-[#EBF5F0] px-2 py-0.5 text-[10px] font-semibold text-[#0C7C49]">
                    {emp.daysUntil === 0 ? 'Today!' : `In ${emp.daysUntil}d`}
                  </span>
                </div>
              ))}
              {upcomingHolidays.slice(0, 1).map((h) => (
                <div key={h.id} className="flex items-center justify-between text-muted-foreground">
                  <span className="truncate">Holiday: {h.name}</span>
                  <span className="tabular-nums">{formatDate(h.date, { month: 'short', day: 'numeric' })}</span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
