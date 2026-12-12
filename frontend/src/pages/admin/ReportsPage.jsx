import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { BarChart3, Download, FileSpreadsheet } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import { departmentApi, reportApi, triggerBlobDownload } from '@/api/services';
import { useCompany } from '@/contexts/CompanyContext';
import { useToast } from '@/contexts/ToastContext';
import { PageHeader } from '@/components/shared/PageHeader';
import { ChartCard } from '@/components/shared/ChartCard';
import { EmptyState } from '@/components/shared/EmptyState';
import { ErrorState } from '@/components/shared/ErrorState';
import { TableSkeleton } from '@/components/shared/Skeletons';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatCurrency, getMonthName } from '@/utils/formatters';

const REPORT_TYPES = [
  { id: 'employees', label: 'Workforce & Headcount', description: 'Department distribution, status & base pay' },
  { id: 'attendance', label: 'Attendance Analytics', description: 'Check-ins, late arrivals & logged hours' },
  { id: 'leaves', label: 'Leave Utilization', description: 'Leave types, days & approval distribution' },
  { id: 'payroll', label: 'Payroll Expenses', description: 'Gross vs. net spend by department' },
];

const COLORS = ['#0C7C49', '#2E9B68', '#68B690', '#94B9A6', '#CBE7D8', '#64748B'];

export function ReportsPage() {
  const { toast } = useToast();
  const { currency } = useCompany();
  const now = new Date();
  const [type, setType] = useState('employees');
  const [month, setMonth] = useState(now.getUTCMonth() + 1);
  const [year, setYear] = useState(now.getUTCFullYear());
  const [departmentId, setDepartmentId] = useState('');
  const [departments, setDepartments] = useState([]);

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    departmentApi.list().then((d) => setDepartments(d || [])).catch(() => {});
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await reportApi.preview({ type, month, year, departmentId });
      setRows(data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [type, month, year, departmentId]);

  useEffect(() => {
    load();
  }, [load]);

  // Derive real visual chart aggregations directly from the fetched report rows
  const { primaryChart, secondaryChart } = useMemo(() => {
    if (!rows.length) return { primaryChart: [], secondaryChart: [] };

    if (type === 'employees') {
      const byDept = {};
      const byStatus = {};
      rows.forEach((r) => {
        byDept[r.department] = (byDept[r.department] || 0) + 1;
        byStatus[r.status] = (byStatus[r.status] || 0) + 1;
      });
      return {
        primaryChart: Object.entries(byDept).map(([name, count]) => ({ name, count })),
        secondaryChart: Object.entries(byStatus).map(([name, value]) => ({ name, value })),
      };
    }

    if (type === 'attendance') {
      const byStatus = {};
      const byDeptHours = {};
      rows.forEach((r) => {
        byStatus[r.status] = (byStatus[r.status] || 0) + 1;
        byDeptHours[r.department] = (byDeptHours[r.department] || 0) + Number(r.workHours || 0);
      });
      return {
        primaryChart: Object.entries(byDeptHours).map(([name, hours]) => ({
          name,
          hours: Math.round(hours),
        })),
        secondaryChart: Object.entries(byStatus).map(([name, value]) => ({ name, value })),
      };
    }

    if (type === 'leaves') {
      const byType = {};
      const byStatus = {};
      rows.forEach((r) => {
        byType[r.leaveType] = (byType[r.leaveType] || 0) + Number(r.totalDays || 0);
        byStatus[r.status] = (byStatus[r.status] || 0) + 1;
      });
      return {
        primaryChart: Object.entries(byType).map(([name, days]) => ({ name, days })),
        secondaryChart: Object.entries(byStatus).map(([name, value]) => ({ name, value })),
      };
    }

    if (type === 'payroll') {
      const byDept = {};
      rows.forEach((r) => {
        if (!byDept[r.department]) byDept[r.department] = { name: r.department, gross: 0, net: 0 };
        byDept[r.department].gross += Number(r.grossSalary || 0);
        byDept[r.department].net += Number(r.netSalary || 0);
      });
      return {
        primaryChart: Object.values(byDept),
        secondaryChart: rows.slice(0, 6).map((r) => ({ name: r.employeeName, value: Number(r.netSalary || 0) })),
      };
    }

    return { primaryChart: [], secondaryChart: [] };
  }, [rows, type]);

  const handleExport = async () => {
    setExporting(true);
    try {
      const blob = await reportApi.exportCsvBlob({ type, month, year, departmentId });
      triggerBlobDownload(blob, `geohr-${type}-report-${year}-${String(month).padStart(2, '0')}.csv`);
      toast({ title: 'CSV report exported', variant: 'success' });
    } catch (err) {
      toast({ title: 'Export failed', description: err.message, variant: 'error' });
    } finally {
      setExporting(false);
    }
  };

  const columns = rows.length > 0 ? Object.keys(rows[0]) : [];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Business Intelligence"
        title="Reports & Analytics"
        description="Explore visual workforce, attendance, leave, and payroll insights with one-click CSV exports."
        actions={
          <Button size="sm" onClick={handleExport} disabled={exporting}>
            <Download className="h-4 w-4" />
            {exporting ? 'Exporting...' : 'Export CSV'}
          </Button>
        }
      />

      {/* Report Selector Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {REPORT_TYPES.map((rt) => {
          const active = type === rt.id;
          return (
            <button
              key={rt.id}
              type="button"
              onClick={() => setType(rt.id)}
              className={`rounded-2xl border p-4 text-left transition-all ${
                active
                  ? 'border-[#0C7C49] bg-[#EBF5F0]/70 shadow-subtle dark:border-emerald-500 dark:bg-emerald-950/40'
                  : 'border-border bg-card hover:border-[#94B9A6] dark:hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-foreground">{rt.label}</span>
                <BarChart3 className={`h-4 w-4 ${active ? 'text-[#0C7C49]' : 'text-muted-foreground'}`} />
              </div>
              <p className="mt-1 text-[11px] text-muted-foreground">{rt.description}</p>
            </button>
          );
        })}
      </div>

      {/* Visualizations Row */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <ChartCard
          className="lg:col-span-2"
          title={
            type === 'employees'
              ? 'Department Headcount'
              : type === 'attendance'
              ? 'Logged Work Hours by Department'
              : type === 'leaves'
              ? 'Leave Days by Policy'
              : `Payroll Spend by Department (${currency})`
          }
          description="Live aggregation based on current filters"
          isEmpty={!loading && primaryChart.length === 0}
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={primaryChart} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
              <Tooltip
                cursor={{ fill: 'rgba(12, 124, 73, 0.08)' }}
                formatter={(val) => (type === 'payroll' ? formatCurrency(val, currency) : val)}
                contentStyle={{ borderRadius: '16px', border: '1px solid #E2E8F0', fontSize: '12px' }}
              />
              {type === 'payroll' ? (
                <>
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Bar dataKey="gross" name="Gross" fill="#94B9A6" radius={[14, 14, 14, 14]} />
                  <Bar dataKey="net" name="Net Paid" fill="#0C7C49" radius={[14, 14, 14, 14]} />
                </>
              ) : (
                <Bar
                  dataKey={type === 'employees' ? 'count' : type === 'attendance' ? 'hours' : 'days'}
                  name={type === 'employees' ? 'Employees' : type === 'attendance' ? 'Hours' : 'Days'}
                  fill="#0C7C49"
                  radius={[14, 14, 14, 14]}
                  maxBarSize={44}
                />
              )}
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          title={
            type === 'employees'
              ? 'Status Distribution'
              : type === 'attendance'
              ? 'Attendance Status Mix'
              : type === 'leaves'
              ? 'Approval Status Mix'
              : 'Top Net Disbursements'
          }
          description="Proportional breakdown"
          isEmpty={!loading && secondaryChart.length === 0}
        >
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={secondaryChart}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={48}
                outerRadius={76}
                paddingAngle={3}
              >
                {secondaryChart.map((entry, idx) => (
                  <Cell key={entry.name} fill={COLORS[idx % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip
                formatter={(val) => (type === 'payroll' ? formatCurrency(val, currency) : val)}
                contentStyle={{ borderRadius: '16px', fontSize: '12px' }}
              />
              <Legend wrapperStyle={{ fontSize: '11px' }} />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* Filters & Preview Table */}
      <Card>
        <CardHeader className="flex-col gap-3 border-b border-border sm:flex-row sm:items-end sm:justify-between">
          <div>
            <CardTitle>{REPORT_TYPES.find((r) => r.id === type)?.label} — Detailed Records</CardTitle>
            <CardDescription>{rows.length} matching record(s) ready for export</CardDescription>
          </div>
          <div className="flex flex-wrap items-end gap-3">
            {type !== 'employees' ? (
              <>
                <div className="space-y-1">
                  <Label className="text-[11px]">Month</Label>
                  <Select value={month} onChange={(e) => setMonth(Number(e.target.value))} className="w-36">
                    {Array.from({ length: 12 }).map((_, i) => (
                      <option key={i + 1} value={i + 1}>{getMonthName(i + 1)}</option>
                    ))}
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label className="text-[11px]">Year</Label>
                  <Input type="number" value={year} onChange={(e) => setYear(Number(e.target.value))} className="w-24" />
                </div>
              </>
            ) : null}
            <div className="space-y-1">
              <Label className="text-[11px]">Department</Label>
              <Select value={departmentId} onChange={(e) => setDepartmentId(e.target.value)} className="w-44">
                <option value="">All Departments</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </Select>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {loading ? (
            <TableSkeleton rows={6} cols={5} />
          ) : error ? (
            <div className="p-4"><ErrorState message={error} onRetry={load} /></div>
          ) : rows.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={FileSpreadsheet}
                title="No report records for these filters"
                description="Try selecting a different month, year, or department."
              />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  {columns.map((col) => (
                    <TableHead key={col}>{col.replace(/([A-Z])/g, ' $1').trim()}</TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row, idx) => (
                  <TableRow key={idx}>
                    {columns.map((col) => (
                      <TableCell key={col} className="text-xs whitespace-nowrap">
                        {String(row[col] ?? '—')}
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
