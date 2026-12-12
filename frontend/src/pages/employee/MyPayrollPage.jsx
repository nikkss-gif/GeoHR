import React, { useEffect, useState } from 'react';
import { CreditCard, Download, Eye, Landmark } from 'lucide-react';
import { payrollApi, triggerBlobDownload } from '@/api/services';
import { useCompany } from '@/contexts/CompanyContext';
import { useToast } from '@/contexts/ToastContext';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { EmptyState } from '@/components/shared/EmptyState';
import { ErrorState } from '@/components/shared/ErrorState';
import { DashboardSkeleton } from '@/components/shared/Skeletons';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { formatCurrencyExact, formatDate, getMonthName } from '@/utils/formatters';

export function MyPayrollPage() {
  const { toast } = useToast();
  const { currency } = useCompany();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [downloadingId, setDownloadingId] = useState(null);
  const [detailSlip, setDetailSlip] = useState(null);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await payrollApi.myPayroll();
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

  const handleDownload = async (slip) => {
    setDownloadingId(slip.id);
    try {
      const blob = await payrollApi.downloadPayslipBlob(slip.id);
      triggerBlobDownload(blob, `Payslip-${slip.year}-${String(slip.month).padStart(2, '0')}.pdf`);
      toast({ title: 'Payslip PDF downloaded', variant: 'success' });
    } catch (err) {
      toast({ title: 'Download failed', description: err.message, variant: 'error' });
    } finally {
      setDownloadingId(null);
    }
  };

  if (loading) return <DashboardSkeleton />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const structure = data?.salaryStructure;
  const payslips = data?.payslips || [];
  const structCurr = structure?.currency || currency;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Compensation"
        title="My Payroll & Payslips"
        description="Inspect your current compensation breakdown and download official PDF salary slips."
      />

      {structure ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Current Compensation Breakdown</CardTitle>
              <CardDescription>
                Monthly earnings and statutory deductions effective {formatDate(structure.effectiveFrom)}
              </CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-6 sm:grid-cols-2 text-xs">
              <div className="space-y-2.5">
                <p className="font-semibold uppercase tracking-wider text-muted-foreground">Earnings</p>
                <div className="flex justify-between"><span>Basic Salary</span><span className="font-medium tabular-nums">{formatCurrencyExact(structure.basicSalary, structCurr)}</span></div>
                <div className="flex justify-between"><span>House Rent Allowance (HRA)</span><span className="font-medium tabular-nums">{formatCurrencyExact(structure.hra, structCurr)}</span></div>
                <div className="flex justify-between"><span>Transport Allowance</span><span className="font-medium tabular-nums">{formatCurrencyExact(structure.transportAllowance, structCurr)}</span></div>
                <div className="flex justify-between"><span>Medical Allowance</span><span className="font-medium tabular-nums">{formatCurrencyExact(structure.medicalAllowance, structCurr)}</span></div>
                <div className="flex justify-between"><span>Special Allowance &amp; Bonus</span><span className="font-medium tabular-nums">{formatCurrencyExact(structure.specialAllowance + structure.bonus, structCurr)}</span></div>
                <div className="flex justify-between border-t border-border pt-2 font-semibold">
                  <span>Gross Monthly Earnings</span>
                  <span className="tabular-nums">{formatCurrencyExact(structure.computed.grossSalary, structCurr)}</span>
                </div>
              </div>

              <div className="space-y-2.5">
                <p className="font-semibold uppercase tracking-wider text-muted-foreground">Deductions</p>
                <div className="flex justify-between"><span>Provident Fund (PF)</span><span className="font-medium text-rose-600 tabular-nums">-{formatCurrencyExact(structure.pfDeduction, structCurr)}</span></div>
                <div className="flex justify-between"><span>Income Tax (TDS)</span><span className="font-medium text-rose-600 tabular-nums">-{formatCurrencyExact(structure.taxDeduction, structCurr)}</span></div>
                <div className="flex justify-between"><span>Professional Tax</span><span className="font-medium text-rose-600 tabular-nums">-{formatCurrencyExact(structure.professionalTax, structCurr)}</span></div>
                <div className="flex justify-between"><span>Other Deductions</span><span className="font-medium text-rose-600 tabular-nums">-{formatCurrencyExact(structure.otherDeductions, structCurr)}</span></div>
                <div className="flex justify-between border-t border-border pt-2 font-semibold text-emerald-700 dark:text-emerald-400">
                  <span>Estimated Net Take-Home</span>
                  <span className="tabular-nums">{formatCurrencyExact(structure.computed.netSalary, structCurr)}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Landmark className="h-4 w-4 text-muted-foreground" /> Payment Details
              </CardTitle>
              <CardDescription>Direct deposit account on file</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="rounded-2xl bg-[#EBF5F0] p-4 dark:bg-emerald-950/50">
                <p className="text-muted-foreground">Monthly Net Salary</p>
                <p className="mt-1 text-2xl font-bold text-[#0C7C49] dark:text-emerald-200 tabular-nums">
                  {formatCurrencyExact(structure.computed.netSalary, structCurr)}
                </p>
              </div>
              <div className="flex justify-between"><span className="text-muted-foreground">Bank Name</span><span className="font-medium">{structure.bankName || '—'}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Account</span><span className="font-mono font-medium">{structure.bankAccountNumber || '—'}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Tax ID</span><span className="font-mono font-medium">{structure.taxId || '—'}</span></div>
            </CardContent>
          </Card>
        </div>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Monthly Salary History</CardTitle>
          <CardDescription>Inspect payslip details or download official PDF salary slips</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {payslips.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={CreditCard}
                title="No payslips available yet"
                description="Your monthly salary slips will appear here once payroll is processed."
              />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Pay Period</TableHead>
                  <TableHead>Present / Working</TableHead>
                  <TableHead>Gross Pay</TableHead>
                  <TableHead>Deductions</TableHead>
                  <TableHead>Net Pay</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Payslip</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {payslips.map((slip) => {
                  const slipCurr = slip.breakdown?.currency || structCurr;
                  return (
                    <TableRow key={slip.id}>
                      <TableCell className="font-medium">{getMonthName(slip.month, slip.year)}</TableCell>
                      <TableCell className="text-xs tabular-nums">{slip.presentDays} / {slip.workingDays} days</TableCell>
                      <TableCell className="text-xs tabular-nums">{formatCurrencyExact(slip.grossSalary, slipCurr)}</TableCell>
                      <TableCell className="text-xs text-rose-600 tabular-nums">-{formatCurrencyExact(slip.totalDeductions, slipCurr)}</TableCell>
                      <TableCell className="font-semibold tabular-nums">{formatCurrencyExact(slip.netSalary, slipCurr)}</TableCell>
                      <TableCell><StatusBadge status={slip.status} /></TableCell>
                      <TableCell className="text-right">
                        <div className="inline-flex items-center gap-1">
                          <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => setDetailSlip(slip)}>
                            <Eye className="h-3.5 w-3.5" />
                            View
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 text-xs"
                            disabled={downloadingId === slip.id}
                            onClick={() => handleDownload(slip)}
                          >
                            <Download className="h-3.5 w-3.5" />
                            {downloadingId === slip.id ? 'Generating...' : 'PDF'}
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Sheet open={Boolean(detailSlip)} onOpenChange={(o) => !o && setDetailSlip(null)}>
        <SheetContent>
          {detailSlip ? (
            <>
              <SheetHeader>
                <div className="flex items-center gap-2">
                  <SheetTitle>Payslip — {getMonthName(detailSlip.month, detailSlip.year)}</SheetTitle>
                  <StatusBadge status={detailSlip.status} />
                </div>
                <SheetDescription>
                  Present {detailSlip.presentDays} / {detailSlip.workingDays} working days
                </SheetDescription>
              </SheetHeader>
              <div className="space-y-4 py-2 text-xs">
                <div className="rounded-2xl border border-[#CBE7D8] bg-[#EBF5F0]/70 p-4 dark:border-emerald-900 dark:bg-emerald-950/40">
                  <p className="text-muted-foreground">Net Pay</p>
                  <p className="text-2xl font-bold tabular-nums text-[#0C7C49] dark:text-emerald-200 mt-1">
                    {formatCurrencyExact(detailSlip.netSalary, detailSlip.breakdown?.currency || structCurr)}
                  </p>
                </div>
                <div className="rounded-xl border border-border p-4 space-y-2">
                  <p className="font-semibold uppercase tracking-wider text-muted-foreground">Earnings</p>
                  {Object.entries(detailSlip.breakdown?.earnings || { basicSalary: detailSlip.basicSalary }).map(([k, v]) => (
                    <div key={k} className="flex justify-between">
                      <span className="capitalize">{k.replace(/([A-Z])/g, ' $1')}</span>
                      <span className="tabular-nums font-medium">{formatCurrencyExact(v, detailSlip.breakdown?.currency || structCurr)}</span>
                    </div>
                  ))}
                </div>
                <div className="rounded-xl border border-border p-4 space-y-2">
                  <p className="font-semibold uppercase tracking-wider text-muted-foreground">Deductions</p>
                  {Object.entries(detailSlip.breakdown?.deductions || { totalDeductions: detailSlip.totalDeductions }).map(([k, v]) => (
                    <div key={k} className="flex justify-between">
                      <span className="capitalize">{k.replace(/([A-Z])/g, ' $1')}</span>
                      <span className="tabular-nums text-rose-600">-{formatCurrencyExact(v, detailSlip.breakdown?.currency || structCurr)}</span>
                    </div>
                  ))}
                </div>
              </div>
              <SheetFooter>
                <Button variant="outline" onClick={() => setDetailSlip(null)}>Close</Button>
                <Button onClick={() => handleDownload(detailSlip)}>
                  <Download className="h-3.5 w-3.5" /> Download PDF
                </Button>
              </SheetFooter>
            </>
          ) : null}
        </SheetContent>
      </Sheet>
    </div>
  );
}
