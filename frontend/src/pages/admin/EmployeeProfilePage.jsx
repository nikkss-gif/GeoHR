import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Mail, Phone, MapPin, Building2, CreditCard, FileText, CalendarDays, Users } from 'lucide-react';
import { documentApi, employeeApi, triggerBlobDownload } from '@/api/services';
import { useCompany } from '@/contexts/CompanyContext';
import { useToast } from '@/contexts/ToastContext';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { DashboardSkeleton } from '@/components/shared/Skeletons';
import { ErrorState } from '@/components/shared/ErrorState';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatCurrencyExact, formatDate, formatFileSize, getInitials, resolveAssetUrl } from '@/utils/formatters';

export function EmployeeProfilePage() {
  const { id } = useParams();
  const { currency } = useCompany();
  const { toast } = useToast();
  const [employee, setEmployee] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await employeeApi.getOne(id);
      setEmployee(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [id]);

  const handleDownloadDoc = async (doc) => {
    try {
      const blob = await documentApi.downloadBlob(doc.id);
      triggerBlobDownload(blob, doc.originalName);
    } catch (err) {
      toast({ title: 'Download failed', description: err.message, variant: 'error' });
    }
  };

  if (loading) return <DashboardSkeleton />;
  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!employee) return null;

  const sal = employee.salaryStructure;
  const totalAllowances = sal
    ? sal.hra + sal.transportAllowance + sal.medicalAllowance + sal.specialAllowance + sal.bonus
    : 0;
  const totalDeductions = sal
    ? sal.pfDeduction + sal.taxDeduction + sal.professionalTax + sal.otherDeductions
    : 0;
  const netPay = sal ? Math.max(0, sal.basicSalary + totalAllowances - totalDeductions) : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Employee Record"
        title={`${employee.firstName} ${employee.lastName}`}
        description={`${employee.employeeCode} · ${employee.designation}`}
        actions={
          <Button variant="outline" size="sm" asChild>
            <Link to="/admin/employees">
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Directory
            </Link>
          </Button>
        }
      />

      {/* Profile Summary Banner */}
      <Card className="p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Avatar className="h-16 w-16">
              <AvatarImage src={resolveAssetUrl(employee.avatarUrl)} />
              <AvatarFallback className="text-base">
                {getInitials(employee.firstName, employee.lastName)}
              </AvatarFallback>
            </Avatar>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-semibold text-foreground">
                  {employee.firstName} {employee.lastName}
                </h2>
                <StatusBadge status={employee.status} />
                <StatusBadge status={employee.employmentType} />
                <StatusBadge status={employee.user?.role} />
              </div>
              <p className="text-sm text-muted-foreground">
                {employee.designation} · {employee.department?.name || 'Unassigned'}
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <Mail className="h-3.5 w-3.5" /> {employee.email}
                </span>
                {employee.phone ? (
                  <span className="inline-flex items-center gap-1">
                    <Phone className="h-3.5 w-3.5" /> {employee.phone}
                  </span>
                ) : null}
                {employee.workLocation ? (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" /> {employee.workLocation}
                  </span>
                ) : null}
              </div>
            </div>
          </div>
          <div className="rounded-xl border border-border bg-muted/40 px-4 py-2.5 text-left sm:text-right">
            <p className="text-[11px] text-muted-foreground">Joined Company</p>
            <p className="text-sm font-semibold tabular-nums text-foreground">{formatDate(employee.joiningDate)}</p>
          </div>
        </div>
      </Card>

      {/* Tabbed Profile Sections */}
      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">Overview &amp; Job</TabsTrigger>
          <TabsTrigger value="compensation">Compensation</TabsTrigger>
          <TabsTrigger value="leaves">Leaves ({employee.leaves?.length || 0})</TabsTrigger>
          <TabsTrigger value="documents">Documents ({employee.documents?.length || 0})</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building2 className="h-4 w-4 text-muted-foreground" /> Employment &amp; Organization
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="flex justify-between py-1 border-b border-border/60">
                <span className="text-muted-foreground">Employee ID</span>
                <span className="font-mono font-medium">{employee.employeeCode}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-border/60">
                <span className="text-muted-foreground">Department</span>
                <span className="font-medium">{employee.department?.name || 'Unassigned'}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-border/60">
                <span className="text-muted-foreground">Reporting Manager</span>
                <span className="font-medium">
                  {employee.manager
                    ? `${employee.manager.firstName} ${employee.manager.lastName} (${employee.manager.employeeCode})`
                    : 'Executive Team'}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-border/60">
                <span className="text-muted-foreground">Work Location</span>
                <span className="font-medium">{employee.workLocation || '—'}</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-muted-foreground">Direct Reports</span>
                <span className="font-medium inline-flex items-center gap-1">
                  <Users className="h-3.5 w-3.5 text-muted-foreground" />
                  {employee.subordinates?.length || 0}
                </span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Personal &amp; Emergency Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="flex justify-between py-1 border-b border-border/60">
                <span className="text-muted-foreground">Date of Birth</span>
                <span className="font-medium">{formatDate(employee.dateOfBirth)}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-border/60">
                <span className="text-muted-foreground">Personal Email</span>
                <span className="font-medium">{employee.personalEmail || '—'}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-border/60">
                <span className="text-muted-foreground">Address</span>
                <span className="font-medium text-right">
                  {[employee.address, employee.city, employee.state, employee.country].filter(Boolean).join(', ') || '—'}
                </span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-muted-foreground">Emergency Contact</span>
                <span className="font-medium">
                  {employee.emergencyContactName || '—'}{' '}
                  {employee.emergencyContactPhone ? `(${employee.emergencyContactPhone})` : ''}
                </span>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="compensation">
          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <CreditCard className="h-4 w-4 text-muted-foreground" /> Salary Structure
                </CardTitle>
                <CardDescription>Monthly earnings and statutory deductions</CardDescription>
              </div>
              <Button variant="outline" size="sm" asChild>
                <Link to="/admin/payroll">Manage in Payroll</Link>
              </Button>
            </CardHeader>
            <CardContent>
              {sal ? (
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-3 text-xs">
                  <div className="space-y-2 rounded-xl border border-border p-4">
                    <p className="font-semibold uppercase tracking-wider text-muted-foreground">Earnings</p>
                    <div className="flex justify-between"><span>Basic Salary</span><span className="tabular-nums font-medium">{formatCurrencyExact(sal.basicSalary, sal.currency || currency)}</span></div>
                    <div className="flex justify-between"><span>HRA</span><span className="tabular-nums">{formatCurrencyExact(sal.hra, sal.currency || currency)}</span></div>
                    <div className="flex justify-between"><span>Transport</span><span className="tabular-nums">{formatCurrencyExact(sal.transportAllowance, sal.currency || currency)}</span></div>
                    <div className="flex justify-between"><span>Medical</span><span className="tabular-nums">{formatCurrencyExact(sal.medicalAllowance, sal.currency || currency)}</span></div>
                    <div className="flex justify-between"><span>Special &amp; Bonus</span><span className="tabular-nums">{formatCurrencyExact(sal.specialAllowance + sal.bonus, sal.currency || currency)}</span></div>
                  </div>
                  <div className="space-y-2 rounded-xl border border-border p-4">
                    <p className="font-semibold uppercase tracking-wider text-muted-foreground">Deductions</p>
                    <div className="flex justify-between"><span>PF Deduction</span><span className="tabular-nums text-rose-600">-{formatCurrencyExact(sal.pfDeduction, sal.currency || currency)}</span></div>
                    <div className="flex justify-between"><span>Income Tax (TDS)</span><span className="tabular-nums text-rose-600">-{formatCurrencyExact(sal.taxDeduction, sal.currency || currency)}</span></div>
                    <div className="flex justify-between"><span>Professional Tax</span><span className="tabular-nums text-rose-600">-{formatCurrencyExact(sal.professionalTax, sal.currency || currency)}</span></div>
                    <div className="flex justify-between"><span>Other Deductions</span><span className="tabular-nums text-rose-600">-{formatCurrencyExact(sal.otherDeductions, sal.currency || currency)}</span></div>
                  </div>
                  <div className="space-y-3 rounded-2xl border border-[#CBE7D8] bg-[#EBF5F0]/70 p-4 dark:border-emerald-900 dark:bg-emerald-950/40">
                    <p className="text-muted-foreground">Net Monthly Take-Home</p>
                    <p className="text-2xl font-bold tabular-nums text-[#0C7C49] dark:text-emerald-200">
                      {formatCurrencyExact(netPay, sal.currency || currency)}
                    </p>
                    <div className="pt-2 border-t border-[#CBE7D8] dark:border-emerald-800 space-y-1">
                      <p>Bank: <span className="font-medium">{sal.bankName || '—'}</span></p>
                      <p>Account: <span className="font-mono font-medium">{sal.bankAccountNumber || '—'}</span></p>
                    </div>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-muted-foreground py-4">No salary structure configured yet.</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="leaves">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-muted-foreground" /> Recent Leave History
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {!employee.leaves?.length ? (
                <p className="p-6 text-xs text-muted-foreground text-center">No leave history for this employee.</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Type</TableHead>
                      <TableHead>Dates</TableHead>
                      <TableHead>Days</TableHead>
                      <TableHead>Reason</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {employee.leaves.map((l) => (
                      <TableRow key={l.id}>
                        <TableCell className="text-xs font-medium">{l.leaveType?.name}</TableCell>
                        <TableCell className="text-xs tabular-nums">
                          {formatDate(l.startDate)} – {formatDate(l.endDate)}
                        </TableCell>
                        <TableCell className="text-xs tabular-nums">{l.totalDays}d</TableCell>
                        <TableCell className="text-xs text-muted-foreground max-w-xs truncate">{l.reason}</TableCell>
                        <TableCell><StatusBadge status={l.status} /></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="documents">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-muted-foreground" /> Employee Documents
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {!employee.documents?.length ? (
                <p className="p-6 text-xs text-muted-foreground text-center">No personal documents uploaded.</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Title</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Size</TableHead>
                      <TableHead>Uploaded</TableHead>
                      <TableHead className="text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {employee.documents.map((doc) => (
                      <TableRow key={doc.id}>
                        <TableCell className="font-medium text-xs">{doc.title}</TableCell>
                        <TableCell><Badge variant="info">{doc.category.replace('_', ' ')}</Badge></TableCell>
                        <TableCell className="text-xs tabular-nums text-muted-foreground">{formatFileSize(doc.fileSize)}</TableCell>
                        <TableCell className="text-xs tabular-nums text-muted-foreground">{formatDate(doc.createdAt)}</TableCell>
                        <TableCell className="text-right">
                          <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => handleDownloadDoc(doc)}>
                            Download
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
    </div>
  );
}
