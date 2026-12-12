import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Plus,
  MoreHorizontal,
  Eye,
  Pencil,
  UserX,
  Trash2,
  Users,
  Award,
  CheckCircle2,
  Clock,
  ShieldCheck,
} from 'lucide-react';
import { departmentApi, employeeApi, orgApi } from '@/api/services';
import { useCompany } from '@/contexts/CompanyContext';
import { useToast } from '@/contexts/ToastContext';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { EmptyState } from '@/components/shared/EmptyState';
import { ErrorState } from '@/components/shared/ErrorState';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { PaginationBar } from '@/components/shared/PaginationBar';
import { DataTableToolbar } from '@/components/shared/DataTableToolbar';
import { SortableHead } from '@/components/shared/SortableHead';
import { TableSkeleton } from '@/components/shared/Skeletons';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { formatDate, getInitials, resolveAssetUrl } from '@/utils/formatters';

const EMPTY_FORM = {
  firstName: '',
  lastName: '',
  email: '',
  password: '',
  role: 'EMPLOYEE',
  systemRole: 'EMPLOYEE',
  verificationStatus: 'VERIFIED',
  departmentId: '',
  designation: '',
  employmentType: 'FULL_TIME',
  status: 'ACTIVE',
  joiningDate: new Date().toISOString().split('T')[0],
  workLocation: 'Jaipur / Hybrid (India)',
  phone: '',
  basicSalary: '',
};

export function EmployeesPage() {
  const { toast } = useToast();
  const { company } = useCompany();
  const navigate = useNavigate();

  const [employees, setEmployees] = useState([]);
  const [advisors, setAdvisors] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [designations, setDesignations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [filters, setFilters] = useState({
    search: '',
    departmentId: '',
    status: '',
    employmentType: '',
    designation: '',
    page: 1,
    limit: 10,
  });

  const [sortState, setSortState] = useState({ key: 'joiningDate', dir: 'desc' });

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [confirmState, setConfirmState] = useState({ open: false, employee: null, mode: 'deactivate' });
  const [confirmLoading, setConfirmLoading] = useState(false);

  const loadMeta = async () => {
    try {
      const [deptRes, desigRes, advRes] = await Promise.all([
        departmentApi.list(),
        employeeApi.designations(),
        orgApi.listAdvisors(),
      ]);
      setDepartments(deptRes || []);
      setDesignations(desigRes || []);
      setAdvisors(advRes?.data || []);
    } catch {
      // non-fatal
    }
  };

  const handleVerifyAdvisor = async (adv) => {
    const nextStatus =
      adv.verificationStatus === 'VERIFIED' ? 'PENDING_HR_VERIFICATION' : 'VERIFIED';
    try {
      await orgApi.verifyAdvisor(adv.id, nextStatus);
      toast({ title: 'Advisor verification updated', variant: 'success' });
      loadMeta();
    } catch (err) {
      toast({ title: 'Update failed', description: err.message, variant: 'error' });
    }
  };

  const loadEmployees = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const effectiveSearch = filters.designation || filters.search;
      const res = await employeeApi.list({
        search: effectiveSearch,
        departmentId: filters.departmentId,
        status: filters.status,
        employmentType: filters.employmentType,
        page: filters.page,
        limit: filters.limit,
      });
      setEmployees(res.items || []);
      setPagination(res.pagination);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadMeta();
  }, []);

  useEffect(() => {
    const t = setTimeout(loadEmployees, 180);
    return () => clearTimeout(t);
  }, [loadEmployees]);

  const handleSort = (key) => {
    setSortState((prev) =>
      prev.key === key ? { key, dir: prev.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' }
    );
  };

  const sortedEmployees = useMemo(() => {
    const list = [...employees];
    const { key, dir } = sortState;
    const mult = dir === 'asc' ? 1 : -1;
    list.sort((a, b) => {
      if (key === 'name') return `${a.firstName} ${a.lastName}`.localeCompare(`${b.firstName} ${b.lastName}`) * mult;
      if (key === 'employeeCode') return (a.employeeCode || '').localeCompare(b.employeeCode || '') * mult;
      if (key === 'department') return (a.department?.name || '').localeCompare(b.department?.name || '') * mult;
      if (key === 'status') return (a.status || '').localeCompare(b.status || '') * mult;
      if (key === 'joiningDate') return (new Date(a.joiningDate) - new Date(b.joiningDate)) * mult;
      return 0;
    });
    return list;
  }, [employees, sortState]);

  const activeChips = useMemo(() => {
    const chips = [];
    if (filters.departmentId) {
      const deptName = departments.find((d) => d.id === filters.departmentId)?.name || 'Department';
      chips.push({
        key: 'dept',
        label: 'Department',
        value: deptName,
        onRemove: () => setFilters((f) => ({ ...f, departmentId: '', page: 1 })),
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
    if (filters.employmentType) {
      chips.push({
        key: 'type',
        label: 'Type',
        value: filters.employmentType.replace('_', ' '),
        onRemove: () => setFilters((f) => ({ ...f, employmentType: '', page: 1 })),
      });
    }
    if (filters.designation) {
      chips.push({
        key: 'desig',
        label: 'Designation',
        value: filters.designation,
        onRemove: () => setFilters((f) => ({ ...f, designation: '', page: 1 })),
      });
    }
    return chips;
  }, [filters, departments]);

  const clearAllFilters = () =>
    setFilters((f) => ({
      ...f,
      search: '',
      departmentId: '',
      status: '',
      employmentType: '',
      designation: '',
      page: 1,
    }));

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (emp) => {
    setEditingId(emp.id);
    setForm({
      firstName: emp.firstName || '',
      lastName: emp.lastName || '',
      email: emp.email || '',
      password: '',
      role: emp.user?.role || 'EMPLOYEE',
      systemRole: emp.user?.systemRole || 'EMPLOYEE',
      verificationStatus: emp.verificationStatus || 'VERIFIED',
      departmentId: emp.departmentId || '',
      designation: emp.designation || '',
      employmentType: emp.employmentType || 'FULL_TIME',
      status: emp.status || 'ACTIVE',
      joiningDate: emp.joiningDate ? new Date(emp.joiningDate).toISOString().split('T')[0] : '',
      workLocation: emp.workLocation || '',
      phone: emp.phone || '',
      basicSalary: emp.salaryStructure?.basicSalary ?? '',
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form };
      if (!payload.departmentId) delete payload.departmentId;
      if (editingId) {
        delete payload.password;
        delete payload.basicSalary;
        await employeeApi.update(editingId, payload);
        toast({ title: 'Employee updated', variant: 'success' });
      } else {
        if (!payload.password) delete payload.password;
        if (payload.basicSalary === '') delete payload.basicSalary;
        else payload.basicSalary = Number(payload.basicSalary);
        const created = await employeeApi.create(payload);
        toast({
          title: 'Employee added',
          description: `Generated Employee ID: ${created.employeeCode}`,
          variant: 'success',
        });
      }
      setModalOpen(false);
      loadEmployees();
      loadMeta();
    } catch (err) {
      toast({ title: 'Save failed', description: err.message, variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmAction = async () => {
    if (!confirmState.employee) return;
    setConfirmLoading(true);
    try {
      await employeeApi.remove(confirmState.employee.id, confirmState.mode);
      toast({
        title: confirmState.mode === 'delete' ? 'Employee deleted' : 'Employee deactivated',
        variant: 'success',
      });
      setConfirmState({ open: false, employee: null, mode: 'deactivate' });
      loadEmployees();
      loadMeta();
    } catch (err) {
      toast({ title: 'Action failed', description: err.message, variant: 'error' });
    } finally {
      setConfirmLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="People Directory"
        title="Employees"
        description={`Manage workforce profiles, RBAC roles, and advisory governance for ${
          company?.name || 'Active Company'
        }.`}
        actions={
          <Button size="sm" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Add Employee
          </Button>
        }
      />

      <Tabs defaultValue="directory" className="space-y-4">
        <TabsList>
          <TabsTrigger value="directory">Employee Directory</TabsTrigger>
          <TabsTrigger value="advisors">
            Advisory Board ({advisors.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="directory">
          <Card>
        <DataTableToolbar
          search={filters.search}
          onSearchChange={(val) => setFilters((f) => ({ ...f, search: val, designation: '', page: 1 }))}
          searchPlaceholder="Search by name, email, or employee ID..."
          activeChips={activeChips}
          onClearAll={clearAllFilters}
          filters={
            <>
              <Select
                value={filters.departmentId}
                onChange={(e) => setFilters((f) => ({ ...f, departmentId: e.target.value, page: 1 }))}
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
                value={filters.status}
                onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value, page: 1 }))}
                className="w-full sm:w-36"
                aria-label="Filter by status"
              >
                <option value="">All Statuses</option>
                <option value="ACTIVE">Active</option>
                <option value="ON_LEAVE">On Leave</option>
                <option value="INACTIVE">Inactive</option>
                <option value="TERMINATED">Terminated</option>
              </Select>
              <Select
                value={filters.employmentType}
                onChange={(e) => setFilters((f) => ({ ...f, employmentType: e.target.value, page: 1 }))}
                className="w-full sm:w-36"
                aria-label="Filter by employment type"
              >
                <option value="">All Types</option>
                <option value="FULL_TIME">Full Time</option>
                <option value="PART_TIME">Part Time</option>
                <option value="CONTRACT">Contract</option>
                <option value="INTERN">Intern</option>
              </Select>
              {designations.length > 0 ? (
                <Select
                  value={filters.designation}
                  onChange={(e) => setFilters((f) => ({ ...f, designation: e.target.value, search: '', page: 1 }))}
                  className="w-full sm:w-44"
                  aria-label="Filter by designation"
                >
                  <option value="">All Designations</option>
                  {designations.map((d) => (
                    <option key={d.designation} value={d.designation}>
                      {d.designation} ({d.count})
                    </option>
                  ))}
                </Select>
              ) : null}
            </>
          }
        />

        <CardContent className="p-0">
          {loading ? (
            <TableSkeleton rows={6} cols={7} />
          ) : error ? (
            <div className="p-4">
              <ErrorState message={error} onRetry={loadEmployees} />
            </div>
          ) : sortedEmployees.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={Users}
                title="No employees match your filters"
                description="Try clearing your search query or add a new team member."
                actionLabel={activeChips.length || filters.search ? 'Clear Filters' : 'Add Employee'}
                onAction={activeChips.length || filters.search ? clearAllFilters : openCreate}
              />
            </div>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <SortableHead label="Employee" sortKey="name" sortState={sortState} onSort={handleSort} />
                    <SortableHead label="ID" sortKey="employeeCode" sortState={sortState} onSort={handleSort} />
                    <SortableHead label="Department" sortKey="department" sortState={sortState} onSort={handleSort} />
                    <TableHead>Designation</TableHead>
                    <TableHead>Type</TableHead>
                    <SortableHead label="Status" sortKey="status" sortState={sortState} onSort={handleSort} />
                    <SortableHead label="Joined" sortKey="joiningDate" sortState={sortState} onSort={handleSort} />
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sortedEmployees.map((emp) => (
                    <TableRow key={emp.id}>
                      <TableCell>
                        <Link to={`/admin/employees/${emp.id}`} className="flex items-center gap-3 group">
                          <Avatar className="h-8 w-8">
                            <AvatarImage src={resolveAssetUrl(emp.avatarUrl)} />
                            <AvatarFallback>{getInitials(emp.firstName, emp.lastName)}</AvatarFallback>
                          </Avatar>
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-foreground group-hover:text-blue-600 transition-colors truncate">
                              {emp.firstName} {emp.lastName}
                            </p>
                            <p className="text-xs text-muted-foreground truncate">{emp.email}</p>
                          </div>
                        </Link>
                      </TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground">
                        {emp.employeeCode}
                      </TableCell>
                      <TableCell className="text-xs">{emp.department?.name || 'Unassigned'}</TableCell>
                      <TableCell className="text-xs">
                        <div>{emp.designation}</div>
                        <span className="text-[10px] font-medium text-[#0C7C49]">
                          {emp.user?.systemRole || 'EMPLOYEE'}
                        </span>
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={emp.employmentType} />
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col gap-1 items-start">
                          <StatusBadge status={emp.status} />
                          {emp.verificationStatus === 'PENDING_HR_VERIFICATION' ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700 border border-amber-200">
                              <Clock className="h-2.5 w-2.5" />
                              Pending HR Verification
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#EBF5F0] px-2 py-0.5 text-[10px] font-semibold text-[#0C7C49]">
                              <CheckCircle2 className="h-2.5 w-2.5" />
                              Verified
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground tabular-nums">
                        {formatDate(emp.joiningDate)}
                      </TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="Employee actions">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => navigate(`/admin/employees/${emp.id}`)}>
                              <Eye className="h-4 w-4 text-muted-foreground" />
                              View Profile
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => openEdit(emp)}>
                              <Pencil className="h-4 w-4 text-muted-foreground" />
                              Edit Details
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            {emp.status !== 'INACTIVE' ? (
                              <DropdownMenuItem
                                onClick={() => setConfirmState({ open: true, employee: emp, mode: 'deactivate' })}
                                className="text-amber-600 focus:text-amber-600"
                              >
                                <UserX className="h-4 w-4" />
                                Deactivate
                              </DropdownMenuItem>
                            ) : null}
                            <DropdownMenuItem
                              onClick={() => setConfirmState({ open: true, employee: emp, mode: 'delete' })}
                              className="text-rose-600 focus:text-rose-600"
                            >
                              <Trash2 className="h-4 w-4" />
                              Delete Permanently
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <PaginationBar
                pagination={pagination}
                pageSize={filters.limit}
                onPageSizeChange={(limit) => setFilters((f) => ({ ...f, limit, page: 1 }))}
                onPageChange={(nextPage) => setFilters((f) => ({ ...f, page: nextPage }))}
              />
            </>
          )}
        </CardContent>
      </Card>
        </TabsContent>

        <TabsContent value="advisors">
          <Card className="p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-border/60">
              <div>
                <h3 className="text-base font-semibold text-foreground flex items-center gap-2">
                  <Award className="h-4 w-4 text-[#0C7C49]" />
                  Advisory Board (Separate Governance Entity)
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Advisory board members are stored separately and do not receive attendance, leave, or payroll accounts unless HR confirms employee status.
                </p>
              </div>
              <Badge variant="outline" className="rounded-full text-xs">
                {advisors.length} Advisors
              </Badge>
            </div>
            {advisors.length === 0 ? (
              <div className="py-8">
                <EmptyState
                  icon={Award}
                  title="No advisory board members"
                  description={`No advisory records found for ${company?.name || 'this company'}.`}
                />
              </div>
            ) : (
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {advisors.map((adv) => (
                  <div
                    key={adv.id}
                    className="rounded-2xl border border-border/70 bg-background/50 p-4 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-muted-foreground">{adv.category}</span>
                        {adv.verificationStatus === 'VERIFIED' ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#EBF5F0] px-2 py-0.5 text-[10px] font-semibold text-[#0C7C49]">
                            <CheckCircle2 className="h-2.5 w-2.5" />
                            Verified
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700 border border-amber-200">
                            <Clock className="h-2.5 w-2.5" />
                            Pending HR
                          </span>
                        )}
                      </div>
                      <p className="mt-2 font-semibold text-foreground">
                        {adv.firstName} {adv.lastName}
                      </p>
                      <p className="text-xs text-[#0C7C49] font-medium">{adv.title}</p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="rounded-full text-xs"
                      onClick={() => handleVerifyAdvisor(adv)}
                    >
                      <ShieldCheck className="mr-1.5 h-3.5 w-3.5" />
                      {adv.verificationStatus === 'VERIFIED' ? 'Mark Pending' : 'Verify Record'}
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </TabsContent>
      </Tabs>

      {/* Add / Edit Employee Modal */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editingId ? 'Edit Employee Profile' : 'Onboard New Employee'}</DialogTitle>
            <DialogDescription>
              {editingId
                ? 'Update employee department, designation, status, or system role.'
                : 'A sequential Employee ID (e.g. EMP-0011) will be automatically generated.'}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>
                  First Name <span className="text-rose-500">*</span>
                </Label>
                <Input
                  value={form.firstName}
                  onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>
                  Last Name <span className="text-rose-500">*</span>
                </Label>
                <Input
                  value={form.lastName}
                  onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>
                  Work Email <span className="text-rose-500">*</span>
                </Label>
                <Input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  required
                />
              </div>
              {!editingId ? (
                <div className="space-y-1.5">
                  <Label>Initial Password (optional)</Label>
                  <Input
                    type="password"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    placeholder="Defaults to Welcome@123"
                  />
                </div>
              ) : (
                <div className="space-y-1.5">
                  <Label>Phone</Label>
                  <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                </div>
              )}
              <div className="space-y-1.5">
                <Label>Department</Label>
                <Select
                  value={form.departmentId}
                  onChange={(e) => setForm({ ...form, departmentId: e.target.value })}
                >
                  <option value="">Unassigned</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} ({d.code})
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>
                  Designation <span className="text-rose-500">*</span>
                </Label>
                <Input
                  value={form.designation}
                  onChange={(e) => setForm({ ...form, designation: e.target.value })}
                  placeholder="e.g. Senior Software Engineer"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Employment Type</Label>
                <Select
                  value={form.employmentType}
                  onChange={(e) => setForm({ ...form, employmentType: e.target.value })}
                >
                  <option value="FULL_TIME">Full Time</option>
                  <option value="PART_TIME">Part Time</option>
                  <option value="CONTRACT">Contract</option>
                  <option value="INTERN">Intern</option>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Status</Label>
                <Select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                  <option value="ACTIVE">Active</option>
                  <option value="ON_LEAVE">On Leave</option>
                  <option value="INACTIVE">Inactive</option>
                  <option value="TERMINATED">Terminated</option>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Portal Access</Label>
                <Select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                  <option value="EMPLOYEE">Employee Portal</option>
                  <option value="ADMIN">Admin Portal</option>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>RBAC System Role</Label>
                <Select
                  value={form.systemRole}
                  onChange={(e) => setForm({ ...form, systemRole: e.target.value })}
                >
                  <option value="SUPER_ADMIN">Super Admin</option>
                  <option value="HR_ADMIN">HR Admin / HR Manager</option>
                  <option value="DEPT_MANAGER">Department Manager</option>
                  <option value="PROJECT_MANAGER">Project Manager</option>
                  <option value="FINANCE_MANAGER">Finance Manager</option>
                  <option value="RECRUITER">Recruiter</option>
                  <option value="EMPLOYEE">Employee</option>
                  <option value="ADVISOR_VIEWER">Advisor / Viewer</option>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>HR Verification Status</Label>
                <Select
                  value={form.verificationStatus}
                  onChange={(e) => setForm({ ...form, verificationStatus: e.target.value })}
                >
                  <option value="VERIFIED">Verified</option>
                  <option value="PENDING_HR_VERIFICATION">Pending HR Verification</option>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>
                  Joining Date <span className="text-rose-500">*</span>
                </Label>
                <Input
                  type="date"
                  value={form.joiningDate}
                  onChange={(e) => setForm({ ...form, joiningDate: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Work Location</Label>
                <Input
                  value={form.workLocation}
                  onChange={(e) => setForm({ ...form, workLocation: e.target.value })}
                  placeholder="Jaipur HQ / Remote"
                />
              </div>
              {!editingId ? (
                <div className="space-y-1.5">
                  <Label>Initial Monthly Basic Salary</Label>
                  <Input
                    type="number"
                    min="0"
                    value={form.basicSalary}
                    onChange={(e) => setForm({ ...form, basicSalary: e.target.value })}
                    placeholder="e.g. 7500"
                  />
                </div>
              ) : null}
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Employee'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={confirmState.open}
        onOpenChange={(o) => setConfirmState((s) => ({ ...s, open: o }))}
        title={confirmState.mode === 'delete' ? 'Permanently Delete Employee' : 'Deactivate Employee'}
        description={
          confirmState.mode === 'delete'
            ? `This will permanently remove ${confirmState.employee?.firstName} ${confirmState.employee?.lastName} and all associated records. This cannot be undone.`
            : `Deactivating ${confirmState.employee?.firstName} ${confirmState.employee?.lastName} will revoke portal access while retaining historical records.`
        }
        confirmLabel={confirmState.mode === 'delete' ? 'Delete Permanently' : 'Deactivate'}
        loading={confirmLoading}
        onConfirm={handleConfirmAction}
      />
    </div>
  );
}
