import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { CreditCard, Download, Play, Plus, CheckCircle2, DollarSign, Eye } from 'lucide-react';
import { employeeApi, payrollApi, triggerBlobDownload } from '@/api/services';
import { useCompany } from '@/contexts/CompanyContext';
import { useToast } from '@/contexts/ToastContext';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatCard } from '@/components/shared/StatCard';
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
import { formatCurrencyExact, getMonthName } from '@/utils/formatters';

const EMPTY_STRUCTURE = {
  employeeId: '',
  basicSalary: 5000,
  hra: 1250,
  transportAllowance: 250,
  medicalAllowance: 200,
  specialAllowance: 500,
  bonus: 0,
  pfDeduction: 300,
  taxDeduction: 600,
  professionalTax: 50,
  otherDeductions: 0,
  currency: 'INR',
  bankName: '',
  bankAccountNumber: '',
  taxId: '',
};

export function PayrollPage() {
  const { toast } = useToast();
  const { currency } = useCompany();
  const now = new Date();
  const [tab, setTab] = useState('records');

  const [records, setRecords] = useState([]);
  const [summary, setSummary] = useState({ totalGross: 0, totalDeductions: 0, totalNet: 0 });
  const [pagination, setPagination] = useState(null);
  const [structures, setStructures] = useState([]);
  const [employees, setEmployees] = useState([]);

  const [filters, setFilters] = useState({
    month: '',
    year: String(now.getUTCFullYear()),
    status: '',
    search: '',
    page: 1,
    limit: 10,
  });
  const [sortState, setSortState] = useState({ key: 'period', dir: 'desc' });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [detailSlip, setDetailSlip] = useState(null);

  const [runOpen, setRunOpen] = useState(false);
  const [runForm, setRunForm] = useState({
    month: now.getUTCMonth() + 1,
    year: now.getUTCFullYear(),
    status: 'PROCESSED',
  });
  const [running, setRunning] = useState(false);

  const [structOpen, setStructOpen] = useState(false);
  const [structForm, setStructForm] = useState({ ...EMPTY_STRUCTURE, currency });
  const [structSaving, setStructSaving] = useState(false);

  useEffect(() => {
    employeeApi.list({ limit: 100 }).then((res) => setEmployees(res?.items || [])).catch(() => {});
  }, []);

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await payrollApi.list({
        month: filters.month,
        year: filters.year,
        status: filters.status,
        search: filters.search,
        page: filters.page,
        limit: filters.limit,
      });
      setRecords(res.items || []);
      setSummary(res.summary || { totalGross: 0, totalDeductions: 0, totalNet: 0 });
      setPagination(res.pagination);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  const loadStructures = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await payrollApi.listStructures({ search: filters.search });
      setStructures(res || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [filters.search]);

  useEffect(() => {
    const t = setTimeout(() => {
      if (tab === 'records') loadRecords();
      else loadStructures();
    }, 150);
    return () => clearTimeout(t);
  }, [tab, loadRecords, loadStructures]);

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
      if (sortState.key === 'netSalary') return (a.netSalary - b.netSalary) * mult;
      if (sortState.key === 'basicSalary') return (a.basicSalary - b.basicSalary) * mult;
      if (sortState.key === 'status') return a.status.localeCompare(b.status) * mult;
      return ((a.year * 12 + a.month) - (b.year * 12 + b.month)) * mult;
    });
    return list;
  }, [records, sortState]);

  const activeChips = useMemo(() => {
    const chips = [];
    if (filters.month) {
      chips.push({
        key: 'month',
        label: 'Month',
        value: getMonthName(Number(filters.month)),
        onRemove: () => setFilters((f) => ({ ...f, month: '', page: 1 })),
      });
    }
    if (filters.status) {
      chips.push({
        key: 'status',
        label: 'Status',
        value: filters.status,
        onRemove: () => setFilters((f) => ({ ...f, status: '', page: 1 })),
      });
    }
    return chips;
  }, [filters]);

  const clearAll = () =>
    setFilters((f) => ({ ...f, month: '', status: '', search: '', page: 1 }));

  const liveCalc = useMemo(() => {
    const allowances =
      Number(structForm.hra || 0) +
      Number(structForm.transportAllowance || 0) +
      Number(structForm.medicalAllowance || 0) +
      Number(structForm.specialAllowance || 0) +
      Number(structForm.bonus || 0);
    const gross = Number(structForm.basicSalary || 0) + allowances;
    const deductions =
      Number(structForm.pfDeduction || 0) +
      Number(structForm.taxDeduction || 0) +
      Number(structForm.professionalTax || 0) +
      Number(structForm.otherDeductions || 0);
    return {
      allowances,
      gross,
      deductions,
      net: Math.max(0, gross - deductions),
    };
  }, [structForm]);

  const handleGeneratePayroll = async (e) => {
    e.preventDefault();
    setRunning(true);
    try {
      const created = await payrollApi.generate({
        month: Number(runForm.month),
        year: Number(runForm.year),
        status: runForm.status,
      });
      toast({
        title: 'Payroll generated',
        description: `Processed ${created.length} employee payslip(s) for ${getMonthName(runForm.month, runForm.year)}.`,
        variant: 'success',
      });
      setRunOpen(false);
      loadRecords();
    } catch (err) {
      toast({ title: 'Payroll run failed', description: err.message, variant: 'error' });
    } finally {
      setRunning(false);
    }
  };

  const handleMarkPaid = async (rec) => {
    try {
      const updated = await payrollApi.updateStatus(rec.id, {
        status: 'PAID',
        paymentRef: `ACH-${rec.year}${String(rec.month).padStart(2, '0')}-${rec.employee.employeeCode}`,
      });
      toast({ title: 'Marked as Paid', variant: 'success' });
      if (detailSlip?.id === rec.id) setDetailSlip(updated);
      loadRecords();
    } catch (err) {
      toast({ title: 'Update failed', description: err.message, variant: 'error' });
    }
  };

  const handleDownloadPayslip = async (rec) => {
    try {
      const blob = await payrollApi.downloadPayslipBlob(rec.id);
      triggerBlobDownload(
        blob,
        `Payslip-${rec.employee.employeeCode}-${rec.year}-${String(rec.month).padStart(2, '0')}.pdf`
      );
      toast({ title: 'Payslip PDF downloaded', variant: 'success' });
    } catch (err) {
      toast({ title: 'Download failed', description: err.message, variant: 'error' });
    }
  };

  const openStructureModal = (existing = null) => {
    if (existing) {
      setStructForm({
        employeeId: existing.employeeId,
        basicSalary: existing.basicSalary,
        hra: existing.hra,
        transportAllowance: existing.transportAllowance,
        medicalAllowance: existing.medicalAllowance,
        specialAllowance: existing.specialAllowance,
        bonus: existing.bonus,
        pfDeduction: existing.pfDeduction,
        taxDeduction: existing.taxDeduction,
        professionalTax: existing.professionalTax,
        otherDeductions: existing.otherDeductions,
        currency: existing.currency || currency,
        bankName: existing.bankName || '',
        bankAccountNumber: existing.bankAccountNumber || '',
        taxId: existing.taxId || '',
      });
    } else {
      setStructForm({
        ...EMPTY_STRUCTURE,
        currency,
        employeeId: employees[0]?.id || '',
      });
    }
    setStructOpen(true);
  };

  const handleSaveStructure = async (e) => {
    e.preventDefault();
    setStructSaving(true);
    try {
      await payrollApi.upsertStructure(structForm);
      toast({ title: 'Salary structure saved', variant: 'success' });
      setStructOpen(false);
      loadStructures();
    } catch (err) {
      toast({ title: 'Save failed', description: err.message, variant: 'error' });
    } finally {
      setStructSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Compensation"
        title="Payroll Management"
        description="Configure employee compensation structures, execute monthly payroll runs, and issue PDF salary slips."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => openStructureModal(null)}>
              <Plus className="h-3.5 w-3.5" />
              Set Salary Structure
            </Button>
            <Button size="sm" onClick={() => setRunOpen(true)}>
              <Play className="h-3.5 w-3.5" />
              Run Monthly Payroll
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          title="Gross Payroll (Filtered)"
          value={formatCurrencyExact(summary.totalGross, currency)}
          icon={DollarSign}
          tone="indigo"
        />
        <StatCard
          title="Total Deductions"
          value={formatCurrencyExact(summary.totalDeductions, currency)}
          icon={CreditCard}
          tone="amber"
        />
        <StatCard
          title="Net Disbursable Pay"
          value={formatCurrencyExact(summary.totalNet, currency)}
          icon={CheckCircle2}
          tone="emerald"
        />
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="records">Monthly Payroll Records</TabsTrigger>
          <TabsTrigger value="structures">Salary Structures</TabsTrigger>
        </TabsList>

        <TabsContent value="records" className="space-y-4">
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
                    value={filters.month}
                    onChange={(e) => setFilters((f) => ({ ...f, month: e.target.value, page: 1 }))}
                    className="w-full sm:w-36"
                    aria-label="Filter by month"
                  >
                    <option value="">All Months</option>
                    {Array.from({ length: 12 }).map((_, i) => (
                      <option key={i + 1} value={String(i + 1)}>
                        {getMonthName(i + 1)}
                      </option>
                    ))}
                  </Select>
                  <Input
                    type="number"
                    value={filters.year}
                    onChange={(e) => setFilters((f) => ({ ...f, year: e.target.value, page: 1 }))}
                    placeholder="Year"
                    className="w-full sm:w-24"
                    aria-label="Filter by year"
                  />
                  <Select
                    value={filters.status}
                    onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value, page: 1 }))}
                    className="w-full sm:w-36"
                    aria-label="Filter by status"
                  >
                    <option value="">All Statuses</option>
                    <option value="DRAFT">Draft</option>
                    <option value="PROCESSED">Processed</option>
                    <option value="PAID">Paid</option>
                  </Select>
                </>
              }
            />

            <CardContent className="p-0">
              {loading ? (
                <TableSkeleton rows={6} cols={7} />
              ) : error ? (
                <div className="p-4"><ErrorState message={error} onRetry={loadRecords} /></div>
              ) : sortedRecords.length === 0 ? (
                <div className="p-6">
                  <EmptyState
                    icon={CreditCard}
                    title="No payroll records found"
                    description="Run monthly payroll to generate salary slips for active employees."
                    actionLabel="Run Payroll"
                    onAction={() => setRunOpen(true)}
                  />
                </div>
              ) : (
                <>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <SortableHead label="Employee" sortKey="name" sortState={sortState} onSort={handleSort} />
                        <SortableHead label="Period" sortKey="period" sortState={sortState} onSort={handleSort} />
                        <SortableHead label="Basic" sortKey="basicSalary" sortState={sortState} onSort={handleSort} />
                        <TableHead>Allowances</TableHead>
                        <TableHead>Deductions</TableHead>
                        <SortableHead label="Net Salary" sortKey="netSalary" sortState={sortState} onSort={handleSort} />
                        <SortableHead label="Status" sortKey="status" sortState={sortState} onSort={handleSort} />
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {sortedRecords.map((rec) => {
                        const rowCurr = rec.breakdown?.currency || rec.employee?.salaryStructure?.currency || currency;
                        return (
                          <TableRow key={rec.id}>
                            <TableCell>
                              <p className="font-medium text-foreground">
                                {rec.employee.firstName} {rec.employee.lastName}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {rec.employee.employeeCode} · {rec.employee.department?.name || 'General'}
                              </p>
                            </TableCell>
                            <TableCell className="text-xs font-medium">
                              {getMonthName(rec.month, rec.year)}
                            </TableCell>
                            <TableCell className="text-xs tabular-nums">
                              {formatCurrencyExact(rec.basicSalary, rowCurr)}
                            </TableCell>
                            <TableCell className="text-xs tabular-nums text-emerald-600">
                              +{formatCurrencyExact(rec.totalAllowances, rowCurr)}
                            </TableCell>
                            <TableCell className="text-xs tabular-nums text-rose-600">
                              -{formatCurrencyExact(rec.totalDeductions, rowCurr)}
                            </TableCell>
                            <TableCell className="text-sm font-semibold tabular-nums">
                              {formatCurrencyExact(rec.netSalary, rowCurr)}
                            </TableCell>
                            <TableCell><StatusBadge status={rec.status} /></TableCell>
                            <TableCell className="text-right">
                              <div className="inline-flex items-center gap-1">
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="h-7 px-2 text-xs"
                                  onClick={() => setDetailSlip(rec)}
                                >
                                  <Eye className="h-3.5 w-3.5" />
                                  View
                                </Button>
                                {rec.status !== 'PAID' ? (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="h-7 px-2 text-xs text-emerald-600"
                                    onClick={() => handleMarkPaid(rec)}
                                  >
                                    Mark Paid
                                  </Button>
                                ) : null}
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="h-7 px-2 text-xs"
                                  onClick={() => handleDownloadPayslip(rec)}
                                >
                                  <Download className="h-3.5 w-3.5" />
                                  PDF
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })}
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

        <TabsContent value="structures">
          <Card>
            <CardHeader>
              <CardTitle>Employee Salary Structures</CardTitle>
              <CardDescription>Click Edit to adjust basic pay, allowances, taxes, and bank details</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              {loading ? (
                <TableSkeleton rows={6} cols={6} />
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Employee</TableHead>
                      <TableHead>Basic Salary</TableHead>
                      <TableHead>Allowances</TableHead>
                      <TableHead>Deductions</TableHead>
                      <TableHead>Net Monthly</TableHead>
                      <TableHead>Bank</TableHead>
                      <TableHead className="text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {structures.map((s) => (
                      <TableRow key={s.id}>
                        <TableCell>
                          <p className="font-medium text-foreground">
                            {s.employee.firstName} {s.employee.lastName}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {s.employee.employeeCode} · {s.employee.designation}
                          </p>
                        </TableCell>
                        <TableCell className="text-xs tabular-nums">
                          {formatCurrencyExact(s.basicSalary, s.currency || currency)}
                        </TableCell>
                        <TableCell className="text-xs tabular-nums text-emerald-600">
                          +{formatCurrencyExact(s.computed.totalAllowances, s.currency || currency)}
                        </TableCell>
                        <TableCell className="text-xs tabular-nums text-rose-600">
                          -{formatCurrencyExact(s.computed.totalDeductions, s.currency || currency)}
                        </TableCell>
                        <TableCell className="font-semibold tabular-nums">
                          {formatCurrencyExact(s.computed.netSalary, s.currency || currency)}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {s.bankName || '—'} {s.bankAccountNumber || ''}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => openStructureModal(s)}>
                            Edit
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Payslip Detail Slide-Over Drawer */}
      <Sheet open={Boolean(detailSlip)} onOpenChange={(o) => !o && setDetailSlip(null)}>
        <SheetContent>
          {detailSlip ? (
            <>
              <SheetHeader>
                <div className="flex items-center gap-2">
                  <SheetTitle>Payroll Breakdown</SheetTitle>
                  <StatusBadge status={detailSlip.status} />
                </div>
                <SheetDescription>
                  {detailSlip.employee.firstName} {detailSlip.employee.lastName} · {getMonthName(detailSlip.month, detailSlip.year)}
                </SheetDescription>
              </SheetHeader>

              <div className="space-y-4 py-2 text-xs">
                <div className="rounded-2xl border border-[#CBE7D8] bg-[#EBF5F0]/70 p-4 dark:border-emerald-900 dark:bg-emerald-950/40">
                  <p className="text-muted-foreground">Net Payable Salary</p>
                  <p className="text-2xl font-bold tabular-nums text-[#0C7C49] dark:text-emerald-200 mt-1">
                    {formatCurrencyExact(detailSlip.netSalary, detailSlip.breakdown?.currency || currency)}
                  </p>
                  <p className="text-[11px] text-muted-foreground mt-1">
                    Present {detailSlip.presentDays} / {detailSlip.workingDays} working days
                    {detailSlip.paymentRef ? ` · Ref: ${detailSlip.paymentRef}` : ''}
                  </p>
                </div>

                <div className="rounded-xl border border-border p-4 space-y-2">
                  <p className="font-semibold uppercase tracking-wider text-muted-foreground">Earnings</p>
                  {Object.entries(detailSlip.breakdown?.earnings || { basicSalary: detailSlip.basicSalary }).map(([k, v]) => (
                    <div key={k} className="flex justify-between">
                      <span className="capitalize">{k.replace(/([A-Z])/g, ' $1')}</span>
                      <span className="tabular-nums font-medium">
                        {formatCurrencyExact(v, detailSlip.breakdown?.currency || currency)}
                      </span>
                    </div>
                  ))}
                  <div className="flex justify-between border-t border-border pt-2 font-semibold">
                    <span>Gross Earnings</span>
                    <span className="tabular-nums">
                      {formatCurrencyExact(detailSlip.grossSalary, detailSlip.breakdown?.currency || currency)}
                    </span>
                  </div>
                </div>

                <div className="rounded-xl border border-border p-4 space-y-2">
                  <p className="font-semibold uppercase tracking-wider text-muted-foreground">Deductions</p>
                  {Object.entries(detailSlip.breakdown?.deductions || { totalDeductions: detailSlip.totalDeductions }).map(([k, v]) => (
                    <div key={k} className="flex justify-between">
                      <span className="capitalize">{k.replace(/([A-Z])/g, ' $1')}</span>
                      <span className="tabular-nums text-rose-600">
                        -{formatCurrencyExact(v, detailSlip.breakdown?.currency || currency)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <SheetFooter>
                {detailSlip.status !== 'PAID' ? (
                  <Button variant="outline" onClick={() => handleMarkPaid(detailSlip)}>
                    Mark as Paid
                  </Button>
                ) : null}
                <Button onClick={() => handleDownloadPayslip(detailSlip)}>
                  <Download className="h-3.5 w-3.5" />
                  Download PDF Payslip
                </Button>
              </SheetFooter>
            </>
          ) : null}
        </SheetContent>
      </Sheet>

      {/* Run Payroll Modal */}
      <Dialog open={runOpen} onOpenChange={setRunOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Run Monthly Payroll</DialogTitle>
            <DialogDescription>
              Automatically computes earnings, allowances, and unpaid leave deductions for all active employees with a salary structure.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleGeneratePayroll} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Month</Label>
                <Select value={runForm.month} onChange={(e) => setRunForm({ ...runForm, month: Number(e.target.value) })}>
                  {Array.from({ length: 12 }).map((_, i) => (
                    <option key={i + 1} value={i + 1}>{getMonthName(i + 1)}</option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Year</Label>
                <Input type="number" value={runForm.year} onChange={(e) => setRunForm({ ...runForm, year: Number(e.target.value) })} required />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Initial Payroll Status</Label>
              <Select value={runForm.status} onChange={(e) => setRunForm({ ...runForm, status: e.target.value })}>
                <option value="DRAFT">Draft</option>
                <option value="PROCESSED">Processed (Notify Employees)</option>
                <option value="PAID">Paid Immediately</option>
              </Select>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setRunOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={running}>{running ? 'Processing...' : 'Generate Payslips'}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Salary Structure Modal */}
      <Dialog open={structOpen} onOpenChange={setStructOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Configure Salary Structure</DialogTitle>
            <DialogDescription>Define earnings, allowances, and statutory deductions.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveStructure} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Employee <span className="text-rose-500">*</span></Label>
              <Select
                value={structForm.employeeId}
                onChange={(e) => setStructForm({ ...structForm, employeeId: e.target.value })}
                required
              >
                <option value="">Select Employee</option>
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.firstName} {emp.lastName} ({emp.employeeCode})
                  </option>
                ))}
              </Select>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {[
                ['basicSalary', 'Basic Salary *'],
                ['hra', 'HRA'],
                ['transportAllowance', 'Transport Allowance'],
                ['medicalAllowance', 'Medical Allowance'],
                ['specialAllowance', 'Special Allowance'],
                ['bonus', 'Bonus'],
                ['pfDeduction', 'PF Deduction'],
                ['taxDeduction', 'Income Tax (TDS)'],
                ['professionalTax', 'Professional Tax'],
              ].map(([key, label]) => (
                <div key={key} className="space-y-1">
                  <Label>{label}</Label>
                  <Input
                    type="number"
                    min="0"
                    value={structForm[key]}
                    onChange={(e) => setStructForm({ ...structForm, [key]: Number(e.target.value) })}
                    required={key === 'basicSalary'}
                  />
                </div>
              ))}
              <div className="space-y-1">
                <Label>Bank Name</Label>
                <Input value={structForm.bankName} onChange={(e) => setStructForm({ ...structForm, bankName: e.target.value })} />
              </div>
              <div className="space-y-1">
                <Label>Account Number</Label>
                <Input value={structForm.bankAccountNumber} onChange={(e) => setStructForm({ ...structForm, bankAccountNumber: e.target.value })} />
              </div>
              <div className="space-y-1">
                <Label>Tax ID</Label>
                <Input value={structForm.taxId} onChange={(e) => setStructForm({ ...structForm, taxId: e.target.value })} />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 rounded-2xl border border-[#CBE7D8] bg-[#EBF5F0]/70 p-3.5 dark:border-emerald-900 dark:bg-emerald-950/40 text-xs">
              <div>
                <span className="text-muted-foreground">Gross Salary</span>
                <p className="text-sm font-semibold tabular-nums">{formatCurrencyExact(liveCalc.gross, structForm.currency)}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Deductions</span>
                <p className="text-sm font-semibold text-rose-600 tabular-nums">
                  -{formatCurrencyExact(liveCalc.deductions, structForm.currency)}
                </p>
              </div>
              <div>
                <span className="text-muted-foreground">Net Monthly Pay</span>
                <p className="text-sm font-bold text-[#0C7C49] dark:text-emerald-200 tabular-nums">
                  {formatCurrencyExact(liveCalc.net, structForm.currency)}
                </p>
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setStructOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={structSaving}>{structSaving ? 'Saving...' : 'Save Salary Structure'}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
