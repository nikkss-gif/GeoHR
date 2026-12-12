import React, { useEffect, useState } from 'react';
import {
  FolderKanban,
  Plus,
  Users,
  Search,
  Building2,
  UserPlus,
  Trash2,
  Globe,
} from 'lucide-react';
import { orgApi, departmentApi, employeeApi } from '@/api/services';
import { useCompany } from '@/contexts/CompanyContext';
import { useToast } from '@/contexts/ToastContext';
import { PageHeader } from '@/components/shared/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
} from '@/components/ui/select';
import { getInitials, resolveAssetUrl } from '@/utils/formatters';

const STATUS_BADGE = {
  ACTIVE: 'bg-[#EBF5F0] text-[#0C7C49] border-[#CBE4D6]',
  PLANNING: 'bg-amber-50 text-amber-700 border-amber-200',
  ON_HOLD: 'bg-slate-100 text-slate-700 border-slate-200',
  COMPLETED: 'bg-emerald-100 text-emerald-800 border-emerald-200',
};

export default function ProjectsPage() {
  const { company } = useCompany();
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [projects, setProjects] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const [createOpen, setCreateOpen] = useState(false);
  const [assignOpen, setAssignOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState(null);
  const [selectedEmpIds, setSelectedEmpIds] = useState([]);
  const [memberRole, setMemberRole] = useState('Contributor');
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    name: '',
    code: '',
    category: '',
    description: '',
    status: 'ACTIVE',
    departmentId: 'NONE',
    managerId: 'NONE',
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [projRes, deptRes, empRes] = await Promise.all([
        orgApi.listProjects(),
        departmentApi.list(),
        employeeApi.list({ limit: 100 }),
      ]);
      setProjects(projRes.data || []);
      setDepartments(deptRes.data || []);
      setEmployees(empRes.data || []);
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Failed to load projects',
        description: err.response?.data?.message || 'Could not fetch project data.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [company?.id]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.code.trim()) {
      toast({ variant: 'destructive', title: 'Project name and code are required' });
      return;
    }
    setSubmitting(true);
    try {
      await orgApi.createProject({
        name: form.name.trim(),
        code: form.code.trim(),
        category: form.category.trim() || null,
        description: form.description.trim() || null,
        status: form.status,
        departmentId: form.departmentId === 'NONE' ? null : form.departmentId,
        managerId: form.managerId === 'NONE' ? null : form.managerId,
      });
      toast({ title: 'Project created', description: `${form.name} added to ${company?.name}.` });
      setCreateOpen(false);
      setForm({
        name: '',
        code: '',
        category: '',
        description: '',
        status: 'ACTIVE',
        departmentId: 'NONE',
        managerId: 'NONE',
      });
      loadData();
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Creation failed',
        description: err.response?.data?.message || 'Could not create project.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const openAssignModal = (project) => {
    setSelectedProject(project);
    setSelectedEmpIds(project.members?.map((m) => m.employeeId) || []);
    setMemberRole('Contributor');
    setAssignOpen(true);
  };

  const toggleEmployee = (empId) => {
    setSelectedEmpIds((prev) =>
      prev.includes(empId) ? prev.filter((id) => id !== empId) : [...prev, empId]
    );
  };

  const handleAssignMembers = async () => {
    if (!selectedProject) return;
    setSubmitting(true);
    try {
      await orgApi.assignProjectMembers(selectedProject.id, selectedEmpIds, memberRole);
      toast({
        title: 'Team updated',
        description: `Assigned ${selectedEmpIds.length} member(s) to ${selectedProject.name}.`,
      });
      setAssignOpen(false);
      loadData();
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Assignment failed',
        description: err.response?.data?.message || 'Could not assign project members.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (project) => {
    try {
      await orgApi.deleteProject(project.id);
      toast({ title: 'Project removed', description: `${project.name} deleted.` });
      loadData();
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Delete failed',
        description: err.response?.data?.message || 'Could not delete project.',
      });
    }
  };

  const filtered = projects.filter((p) => {
    const matchesSearch =
      !search.trim() ||
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.code.toLowerCase().includes(search.toLowerCase()) ||
      (p.category || '').toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'ALL' || p.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Projects & Initiatives"
        description={`Company-scoped projects, technology initiatives, and team assignments for ${
          company?.name || 'Active Workspace'
        }.`}
        badge={`${projects.length} Projects`}
        actions={
          <Button onClick={() => setCreateOpen(true)} className="rounded-full">
            <Plus className="mr-1.5 h-4 w-4" />
            New Project
          </Button>
        }
      />

      {/* Filter Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-[24px] border border-border/80 bg-card p-4 shadow-card">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search projects by name, code, or domain..."
            className="pl-10 rounded-full"
          />
        </div>
        <Select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="w-full sm:w-44"
        >
          <option value="ALL">All Statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="PLANNING">Planning</option>
          <option value="ON_HOLD">On Hold</option>
          <option value="COMPLETED">Completed</option>
        </Select>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton key={i} className="h-52 rounded-[24px]" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="No projects found"
          description="Create a new project or adjust your search filters."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((project) => (
            <div
              key={project.id}
              className="flex flex-col justify-between rounded-[24px] border border-border/80 bg-card p-5 shadow-card transition-all hover:border-[#0C7C49]/40"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="rounded-full bg-[#EBF5F0] px-2.5 py-0.5 text-[11px] font-bold text-[#0C7C49]">
                        {project.code}
                      </span>
                      {project.isPublicReference && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                          <Globe className="h-3 w-3" />
                          Public Portfolio
                        </span>
                      )}
                    </div>
                    <h3 className="mt-2 text-base font-semibold text-foreground">{project.name}</h3>
                    {project.category && (
                      <p className="text-xs font-medium text-[#0C7C49]">{project.category}</p>
                    )}
                  </div>
                  <Badge
                    variant="outline"
                    className={`rounded-full text-[11px] font-semibold ${
                      STATUS_BADGE[project.status] || ''
                    }`}
                  >
                    {project.status}
                  </Badge>
                </div>

                {project.description && (
                  <p className="text-xs text-muted-foreground leading-relaxed line-clamp-3">
                    {project.description}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground pt-1">
                  {project.department && (
                    <span className="inline-flex items-center gap-1">
                      <Building2 className="h-3.5 w-3.5 text-[#0C7C49]" />
                      {project.department.name}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1">
                    <Users className="h-3.5 w-3.5 text-[#0C7C49]" />
                    {project.members?.length || 0} assigned
                  </span>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-border/60 flex items-center justify-between gap-2">
                <div className="flex -space-x-2 overflow-hidden">
                  {(project.members || []).slice(0, 4).map((m) => (
                    <Avatar key={m.id} className="h-7 w-7 border-2 border-card">
                      <AvatarImage src={resolveAssetUrl(m.employee?.avatarUrl)} />
                      <AvatarFallback className="bg-[#EBF5F0] text-[#0C7C49] text-[10px] font-semibold">
                        {getInitials(m.employee?.firstName, m.employee?.lastName)}
                      </AvatarFallback>
                    </Avatar>
                  ))}
                </div>
                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => openAssignModal(project)}
                    className="rounded-full text-xs h-8"
                  >
                    <UserPlus className="mr-1 h-3.5 w-3.5" />
                    Assign
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => handleDelete(project)}
                    className="h-8 w-8 rounded-full text-muted-foreground hover:text-destructive"
                    title="Delete project"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Project Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="rounded-[24px] max-w-lg">
          <DialogHeader>
            <DialogTitle>Create Project</DialogTitle>
            <DialogDescription>
              Add a new project to {company?.name || 'the active company'}.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-xs font-medium">Project Name *</label>
                <Input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g., CarbonVerse"
                  className="rounded-full"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium">Project Code *</label>
                <Input
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value })}
                  placeholder="e.g., PRJ-CV"
                  className="rounded-full"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-xs font-medium">Domain / Category</label>
                <Input
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  placeholder="e.g., AI & Data Intelligence"
                  className="rounded-full"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium">Status</label>
                <Select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                  <option value="ACTIVE">Active</option>
                  <option value="PLANNING">Planning</option>
                  <option value="ON_HOLD">On Hold</option>
                  <option value="COMPLETED">Completed</option>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-xs font-medium">Department</label>
                <Select
                  value={form.departmentId}
                  onChange={(e) => setForm({ ...form, departmentId: e.target.value })}
                >
                  <option value="NONE">Unassigned</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium">Project Manager</label>
                <Select
                  value={form.managerId}
                  onChange={(e) => setForm({ ...form, managerId: e.target.value })}
                >
                  <option value="NONE">Unassigned</option>
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.firstName} {emp.lastName}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium">Description</label>
              <Input
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Brief project scope and deliverables"
                className="rounded-2xl"
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setCreateOpen(false)}
                className="rounded-full"
              >
                Cancel
              </Button>
              <Button type="submit" disabled={submitting} className="rounded-full">
                {submitting ? 'Creating...' : 'Create Project'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Assign Members Dialog */}
      <Dialog open={assignOpen} onOpenChange={setAssignOpen}>
        <DialogContent className="rounded-[24px] max-w-md">
          <DialogHeader>
            <DialogTitle>Assign Project Team</DialogTitle>
            <DialogDescription>
              Select employees from {company?.name} for {selectedProject?.name}.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <label className="text-xs font-medium">Assignment Role</label>
              <Input
                value={memberRole}
                onChange={(e) => setMemberRole(e.target.value)}
                placeholder="e.g., Lead Engineer, Contributor"
                className="rounded-full"
              />
            </div>
            <div className="max-h-64 overflow-y-auto space-y-1.5 pr-1">
              {employees.length === 0 ? (
                <p className="text-xs text-muted-foreground py-4 text-center">
                  No employees available in {company?.name} yet.
                </p>
              ) : (
                employees.map((emp) => {
                  const checked = selectedEmpIds.includes(emp.id);
                  return (
                    <label
                      key={emp.id}
                      className={`flex items-center justify-between gap-2 rounded-2xl border p-2.5 cursor-pointer transition-colors ${
                        checked
                          ? 'border-[#0C7C49] bg-[#EBF5F0]/70'
                          : 'border-border/60 hover:bg-muted/40'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-foreground truncate">
                          {emp.firstName} {emp.lastName}
                        </p>
                        <p className="text-[11px] text-muted-foreground truncate">
                          {emp.designation}
                        </p>
                      </div>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleEmployee(emp.id)}
                        className="h-4 w-4 accent-[#0C7C49]"
                      />
                    </label>
                  );
                })
              )}
            </div>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setAssignOpen(false)}
              className="rounded-full"
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleAssignMembers}
              disabled={submitting || selectedEmpIds.length === 0}
              className="rounded-full"
            >
              {submitting ? 'Saving...' : `Save (${selectedEmpIds.length})`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
