import React, { useEffect, useMemo, useState } from 'react';
import { Building2, Plus, Pencil, Trash2, Users, UserPlus, LayoutGrid, List } from 'lucide-react';
import { departmentApi, employeeApi } from '@/api/services';
import { useCompany } from '@/contexts/CompanyContext';
import { useToast } from '@/contexts/ToastContext';
import { PageHeader } from '@/components/shared/PageHeader';
import { DataTableToolbar } from '@/components/shared/DataTableToolbar';
import { EmptyState } from '@/components/shared/EmptyState';
import { ErrorState } from '@/components/shared/ErrorState';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { DashboardSkeleton } from '@/components/shared/Skeletons';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { formatCurrency } from '@/utils/formatters';

const EMPTY_DEPT = {
  name: '',
  code: '',
  description: '',
  location: '',
  budget: '',
  headEmployeeId: '',
};

export function DepartmentsPage() {
  const { toast } = useToast();
  const { currency } = useCompany();
  const [departments, setDepartments] = useState([]);
  const [allEmployees, setAllEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState('grid');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_DEPT);
  const [saving, setSaving] = useState(false);

  const [assignModal, setAssignModal] = useState({ open: false, dept: null });
  const [selectedEmpIds, setSelectedEmpIds] = useState([]);
  const [assignSaving, setAssignSaving] = useState(false);

  const [deleteConfirm, setDeleteConfirm] = useState({ open: false, dept: null });
  const [deleting, setDeleting] = useState(false);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [depts, emps] = await Promise.all([
        departmentApi.list(),
        employeeApi.list({ limit: 100 }),
      ]);
      setDepartments(depts || []);
      setAllEmployees(emps?.items || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return departments;
    return departments.filter(
      (d) =>
        d.name.toLowerCase().includes(q) ||
        d.code.toLowerCase().includes(q) ||
        (d.location || '').toLowerCase().includes(q)
    );
  }, [departments, search]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_DEPT);
    setModalOpen(true);
  };

  const openEdit = (dept) => {
    setEditingId(dept.id);
    setForm({
      name: dept.name,
      code: dept.code,
      description: dept.description || '',
      location: dept.location || '',
      budget: dept.budget ?? '',
      headEmployeeId: dept.headEmployeeId || '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        budget: form.budget === '' ? null : Number(form.budget),
      };
      if (editingId) {
        await departmentApi.update(editingId, payload);
        toast({ title: 'Department updated', variant: 'success' });
      } else {
        await departmentApi.create(payload);
        toast({ title: 'Department created', variant: 'success' });
      }
      setModalOpen(false);
      load();
    } catch (err) {
      toast({ title: 'Save failed', description: err.message, variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const openAssign = (dept) => {
    setAssignModal({ open: true, dept });
    setSelectedEmpIds([]);
  };

  const handleAssignSubmit = async (e) => {
    e.preventDefault();
    if (!selectedEmpIds.length || !assignModal.dept) return;
    setAssignSaving(true);
    try {
      await departmentApi.assignEmployees(assignModal.dept.id, selectedEmpIds);
      toast({
        title: 'Employees assigned',
        description: `Moved ${selectedEmpIds.length} employee(s) to ${assignModal.dept.name}.`,
        variant: 'success',
      });
      setAssignModal({ open: false, dept: null });
      load();
    } catch (err) {
      toast({ title: 'Assignment failed', description: err.message, variant: 'error' });
    } finally {
      setAssignSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteConfirm.dept) return;
    setDeleting(true);
    try {
      await departmentApi.remove(deleteConfirm.dept.id);
      toast({ title: 'Department deleted', variant: 'success' });
      setDeleteConfirm({ open: false, dept: null });
      load();
    } catch (err) {
      toast({ title: 'Delete failed', description: err.message, variant: 'error' });
    } finally {
      setDeleting(false);
    }
  };

  if (loading) return <DashboardSkeleton />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Organization"
        title="Departments"
        description="Organize business units, assign department leads, and monitor headcount & budget allocation."
        actions={
          <Button size="sm" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Create Department
          </Button>
        }
      />

      <Card>
        <DataTableToolbar
          search={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search departments by name, code, or location..."
          rightActions={
            <div className="inline-flex rounded-xl border border-border bg-muted/40 p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`rounded px-2.5 py-1 text-xs font-medium transition-colors inline-flex items-center gap-1 ${
                  viewMode === 'grid' ? 'bg-card text-foreground shadow-subtle' : 'text-muted-foreground'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" /> Cards
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`rounded px-2.5 py-1 text-xs font-medium transition-colors inline-flex items-center gap-1 ${
                  viewMode === 'table' ? 'bg-card text-foreground shadow-subtle' : 'text-muted-foreground'
                }`}
              >
                <List className="h-3.5 w-3.5" /> Table
              </button>
            </div>
          }
        />

        <CardContent className={viewMode === 'table' ? 'p-0' : 'p-5'}>
          {filtered.length === 0 ? (
            <EmptyState
              icon={Building2}
              title="No departments found"
              description="Try adjusting your search or create a new department."
              actionLabel="Create Department"
              onAction={openCreate}
            />
          ) : viewMode === 'grid' ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {filtered.map((dept) => (
                <Card key={dept.id} className="flex flex-col justify-between animate-card-in hover-lift">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <CardTitle className="text-base">{dept.name}</CardTitle>
                          <Badge variant="secondary">{dept.code}</Badge>
                          {dept.isProposed && (
                            <Badge variant="outline" className="border-amber-200 bg-amber-50 text-amber-700 text-[10px]">
                              Proposed / Configurable
                            </Badge>
                          )}
                        </div>
                        <CardDescription className="mt-1 line-clamp-2">
                          {dept.description || 'No description provided.'}
                        </CardDescription>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(dept)}>
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-rose-600"
                          onClick={() => setDeleteConfirm({ open: true, dept })}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-3 gap-2 rounded-xl bg-muted/50 p-3 text-center">
                      <div>
                        <p className="text-lg font-semibold tabular-nums text-foreground">
                          {dept.stats.totalEmployees}
                        </p>
                        <p className="text-[11px] text-muted-foreground">Total</p>
                      </div>
                      <div>
                        <p className="text-lg font-semibold tabular-nums text-emerald-600">
                          {dept.stats.activeCount}
                        </p>
                        <p className="text-[11px] text-muted-foreground">Active</p>
                      </div>
                      <div>
                        <p className="text-lg font-semibold tabular-nums text-amber-600">
                          {dept.stats.onLeaveCount}
                        </p>
                        <p className="text-[11px] text-muted-foreground">On Leave</p>
                      </div>
                    </div>

                    <div className="space-y-1.5 text-xs">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Department Head</span>
                        <span className="font-medium text-foreground">
                          {dept.head ? `${dept.head.firstName} ${dept.head.lastName}` : 'Unassigned'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Location</span>
                        <span className="font-medium text-foreground">{dept.location || '—'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Annual Budget</span>
                        <span className="font-medium tabular-nums text-foreground">
                          {dept.budget ? formatCurrency(dept.budget, currency) : '—'}
                        </span>
                      </div>
                    </div>

                    <Button variant="outline" size="sm" className="w-full" onClick={() => openAssign(dept)}>
                      <UserPlus className="h-3.5 w-3.5" />
                      Assign Employees
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Department</TableHead>
                  <TableHead>Code</TableHead>
                  <TableHead>Head</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>Headcount</TableHead>
                  <TableHead>Budget</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((dept) => (
                  <TableRow key={dept.id}>
                    <TableCell className="font-medium">{dept.name}</TableCell>
                    <TableCell><Badge variant="secondary">{dept.code}</Badge></TableCell>
                    <TableCell className="text-xs">
                      {dept.head ? `${dept.head.firstName} ${dept.head.lastName}` : 'Unassigned'}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">{dept.location || '—'}</TableCell>
                    <TableCell className="text-xs tabular-nums">
                      {dept.stats.totalEmployees} ({dept.stats.activeCount} active)
                    </TableCell>
                    <TableCell className="text-xs tabular-nums">
                      {dept.budget ? formatCurrency(dept.budget, currency) : '—'}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-1">
                        <Button variant="outline" size="sm" className="h-7 text-xs" onClick={() => openAssign(dept)}>
                          Assign
                        </Button>
                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(dept)}>
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-rose-600"
                          onClick={() => setDeleteConfirm({ open: true, dept })}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Create / Edit Department Modal */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingId ? 'Edit Department' : 'Create Department'}</DialogTitle>
            <DialogDescription>Configure department code, leadership, and annual budget.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Department Name <span className="text-rose-500">*</span></Label>
                <Input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Engineering"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Code <span className="text-rose-500">*</span></Label>
                <Input
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                  placeholder="e.g. ENG"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Location</Label>
                <Input
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                  placeholder="Jaipur HQ"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Annual Budget ({currency})</Label>
                <Input
                  type="number"
                  min="0"
                  value={form.budget}
                  onChange={(e) => setForm({ ...form, budget: e.target.value })}
                  placeholder="500000"
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Department Head</Label>
                <Select
                  value={form.headEmployeeId}
                  onChange={(e) => setForm({ ...form, headEmployeeId: e.target.value })}
                >
                  <option value="">Select Department Lead</option>
                  {allEmployees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.firstName} {emp.lastName} ({emp.employeeCode})
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Description</Label>
                <Textarea
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Responsibilities and scope..."
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Department'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Assign Employees Modal */}
      <Dialog open={assignModal.open} onOpenChange={(o) => setAssignModal((s) => ({ ...s, open: o }))}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Assign Employees to {assignModal.dept?.name}</DialogTitle>
            <DialogDescription>Select employees to transfer into this department.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAssignSubmit} className="space-y-4">
            <div className="max-h-64 overflow-y-auto divide-y divide-border rounded-xl border border-border">
              {allEmployees.map((emp) => {
                const checked = selectedEmpIds.includes(emp.id);
                const alreadyHere = emp.departmentId === assignModal.dept?.id;
                return (
                  <label
                    key={emp.id}
                    className="flex items-center justify-between px-3 py-2 text-xs cursor-pointer hover:bg-muted/50"
                  >
                    <div className="flex items-center gap-2.5">
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={alreadyHere}
                        onChange={(e) => {
                          if (e.target.checked) setSelectedEmpIds((p) => [...p, emp.id]);
                          else setSelectedEmpIds((p) => p.filter((id) => id !== emp.id));
                        }}
                        className="rounded border-input"
                      />
                      <div>
                        <p className="font-medium text-foreground">
                          {emp.firstName} {emp.lastName}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {emp.employeeCode} · {emp.department?.name || 'Unassigned'}
                        </p>
                      </div>
                    </div>
                    {alreadyHere ? <Badge variant="secondary">Current</Badge> : null}
                  </label>
                );
              })}
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setAssignModal({ open: false, dept: null })}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={!selectedEmpIds.length || assignSaving}>
                <Users className="h-3.5 w-3.5" />
                {assignSaving ? 'Assigning...' : `Assign (${selectedEmpIds.length})`}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={deleteConfirm.open}
        onOpenChange={(o) => setDeleteConfirm((s) => ({ ...s, open: o }))}
        title="Delete Department"
        description={`Are you sure you want to delete ${deleteConfirm.dept?.name}? Departments with assigned employees cannot be deleted.`}
        confirmLabel="Delete Department"
        loading={deleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
