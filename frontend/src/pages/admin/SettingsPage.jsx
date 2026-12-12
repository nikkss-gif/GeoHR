import React, { useEffect, useState } from 'react';
import { Bell, Building2, Clock, Save, Shield, Briefcase, KeyRound, Plus, Trash2 } from 'lucide-react';
import { authApi, settingsApi, orgApi } from '@/api/services';
import { useAuth } from '@/contexts/AuthContext';
import { useCompany } from '@/contexts/CompanyContext';
import { useToast } from '@/contexts/ToastContext';
import { PageHeader } from '@/components/shared/PageHeader';
import { DashboardSkeleton } from '@/components/shared/Skeletons';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

export function SettingsPage() {
  const { user, refreshUser } = useAuth();
  const { company: activeCompany, refreshCompany } = useCompany();
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [savingCompany, setSavingCompany] = useState(false);
  const [designations, setDesignations] = useState([]);
  const [newDesig, setNewDesig] = useState({ title: '', category: 'Engineering & Technology' });
  const [permissions, setPermissions] = useState([]);
  const [selectedRole, setSelectedRole] = useState('HR_ADMIN');
  const [company, setCompany] = useState({
    companyName: '',
    legalName: '',
    tagline: '',
    overview: '',
    businessAreas: [],
    website: '',
    supportEmail: '',
    phone: '',
    address: '',
    timezone: 'Asia/Kolkata',
    currency: 'INR',
    workStartTime: '09:30',
    workEndTime: '18:30',
    lateGraceMinutes: 15,
    workingDaysPerWeek: 5,
    defaultAnnualLeaves: 20,
  });

  const [prefs, setPrefs] = useState({
    emailNotifications: true,
    leaveUpdates: true,
    attendanceReminders: true,
    payrollAlerts: true,
    hrAnnouncements: true,
  });

  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [pwSaving, setPwSaving] = useState(false);

  useEffect(() => {
    Promise.all([
      settingsApi.getCompany(),
      orgApi.listDesignations().catch(() => ({ data: [] })),
      orgApi.getPermissions().catch(() => ({ data: [] })),
    ])
      .then(([comp, desigRes, permRes]) => {
        if (comp) {
          setCompany((c) => ({
            ...c,
            ...comp,
            overview: activeCompany?.overview || comp.overview || '',
            businessAreas: activeCompany?.businessAreas || comp.businessAreas || [],
          }));
        }
        setDesignations(desigRes?.data || []);
        setPermissions(permRes?.data || []);
      })
      .finally(() => setLoading(false));
  }, [activeCompany?.id]);

  const handleAddDesignation = async (e) => {
    e.preventDefault();
    if (!newDesig.title.trim()) return;
    try {
      await orgApi.createDesignation(newDesig);
      const res = await orgApi.listDesignations();
      setDesignations(res?.data || []);
      setNewDesig({ ...newDesig, title: '' });
      toast({ title: 'Designation added', variant: 'success' });
    } catch (err) {
      toast({ title: 'Failed', description: err.message, variant: 'error' });
    }
  };

  const handleDeleteDesignation = async (id) => {
    try {
      await orgApi.deleteDesignation(id);
      setDesignations((prev) => prev.filter((d) => d.id !== id));
      toast({ title: 'Designation removed', variant: 'success' });
    } catch (err) {
      toast({ title: 'Delete failed', description: err.message, variant: 'error' });
    }
  };

  const handleTogglePermission = async (perm, field) => {
    const updated = { ...perm, [field]: !perm[field] };
    setPermissions((prev) =>
      prev.map((p) => (p.id === perm.id ? updated : p))
    );
    try {
      await orgApi.updatePermission({
        systemRole: updated.systemRole,
        module: updated.module,
        canView: updated.canView,
        canCreate: updated.canCreate,
        canEdit: updated.canEdit,
        canDelete: updated.canDelete,
        canApprove: updated.canApprove,
      });
      toast({ title: 'Permission updated', variant: 'success' });
    } catch (err) {
      toast({ title: 'Update failed', description: err.message, variant: 'error' });
    }
  };

  useEffect(() => {
    if (user?.notificationPrefs) {
      setPrefs((p) => ({ ...p, ...user.notificationPrefs }));
    }
  }, [user]);

  const handleSaveCompany = async (e) => {
    e.preventDefault();
    setSavingCompany(true);
    try {
      await settingsApi.updateCompany({
        ...company,
        lateGraceMinutes: Number(company.lateGraceMinutes),
        workingDaysPerWeek: Number(company.workingDaysPerWeek),
        defaultAnnualLeaves: Number(company.defaultAnnualLeaves),
      });
      await refreshCompany();
      toast({ title: 'Company settings updated', variant: 'success' });
    } catch (err) {
      toast({ title: 'Update failed', description: err.message, variant: 'error' });
    } finally {
      setSavingCompany(false);
    }
  };

  const handleTogglePref = async (key, value) => {
    const next = { ...prefs, [key]: value };
    setPrefs(next);
    try {
      await authApi.updateNotificationPrefs(next);
      await refreshUser();
      toast({ title: 'Notification preference saved', variant: 'success' });
    } catch (err) {
      toast({ title: 'Update failed', description: err.message, variant: 'error' });
    }
  };

  const handleUpdatePassword = async (e) => {
    e.preventDefault();
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      toast({ title: 'New passwords do not match', variant: 'error' });
      return;
    }
    setPwSaving(true);
    try {
      await authApi.changePassword({
        currentPassword: pwForm.currentPassword,
        newPassword: pwForm.newPassword,
      });
      toast({ title: 'Admin password updated', variant: 'success' });
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      toast({ title: 'Password change failed', description: err.message, variant: 'error' });
    } finally {
      setPwSaving(false);
    }
  };

  if (loading) return <DashboardSkeleton />;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Administration"
        title="Company Settings"
        description="Configure organization profile, work timings, currency, leave defaults, and security."
      />

      <Tabs defaultValue="company">
        <TabsList className="flex-wrap h-auto">
          <TabsTrigger value="company">Company Profile</TabsTrigger>
          <TabsTrigger value="work">Work Timings &amp; Currency</TabsTrigger>
          <TabsTrigger value="designations">Designations Master</TabsTrigger>
          <TabsTrigger value="rbac">Roles &amp; Permissions</TabsTrigger>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
          <TabsTrigger value="admin">Security</TabsTrigger>
        </TabsList>

        <TabsContent value="company">
          <form onSubmit={handleSaveCompany}>
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Building2 className="h-4 w-4 text-muted-foreground" />
                  <CardTitle>Organization Details</CardTitle>
                </div>
                <CardDescription>Displayed across employee portals and generated PDF payslips</CardDescription>
              </CardHeader>
              <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Company Name <span className="text-rose-500">*</span></Label>
                  <Input value={company.companyName} onChange={(e) => setCompany({ ...company, companyName: e.target.value })} required />
                </div>
                <div className="space-y-1.5">
                  <Label>Legal Entity Name <span className="text-rose-500">*</span></Label>
                  <Input value={company.legalName} onChange={(e) => setCompany({ ...company, legalName: e.target.value })} required />
                </div>
                <div className="space-y-1.5">
                  <Label>Support / HR Email</Label>
                  <Input type="email" value={company.supportEmail || ''} onChange={(e) => setCompany({ ...company, supportEmail: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label>Phone</Label>
                  <Input value={company.phone || ''} onChange={(e) => setCompany({ ...company, phone: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label>Website</Label>
                  <Input value={company.website || ''} onChange={(e) => setCompany({ ...company, website: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label>Tagline</Label>
                  <Input value={company.tagline || ''} onChange={(e) => setCompany({ ...company, tagline: e.target.value })} />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label>Headquarters Address</Label>
                  <Input value={company.address || ''} onChange={(e) => setCompany({ ...company, address: e.target.value })} />
                </div>
                <div className="sm:col-span-2 flex justify-end pt-2">
                  <Button type="submit" disabled={savingCompany}>
                    <Save className="h-4 w-4" />
                    {savingCompany ? 'Saving...' : 'Save Company Profile'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </form>
        </TabsContent>

        <TabsContent value="work">
          <form onSubmit={handleSaveCompany}>
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-muted-foreground" />
                  <CardTitle>Work Timings, Currency &amp; Leave Defaults</CardTitle>
                </div>
                <CardDescription>Applied globally to attendance check-in rules and currency formatting</CardDescription>
              </CardHeader>
              <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label>Work Start Time</Label>
                  <Input type="time" value={company.workStartTime} onChange={(e) => setCompany({ ...company, workStartTime: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label>Work End Time</Label>
                  <Input type="time" value={company.workEndTime} onChange={(e) => setCompany({ ...company, workEndTime: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label>Late Grace Window (mins)</Label>
                  <Input type="number" min="0" max="180" value={company.lateGraceMinutes} onChange={(e) => setCompany({ ...company, lateGraceMinutes: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label>Company Currency</Label>
                  <Select value={company.currency} onChange={(e) => setCompany({ ...company, currency: e.target.value })}>
                    <option value="USD">USD ($)</option>
                    <option value="EUR">EUR (€)</option>
                    <option value="GBP">GBP (£)</option>
                    <option value="INR">INR (₹)</option>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Timezone</Label>
                  <Select value={company.timezone} onChange={(e) => setCompany({ ...company, timezone: e.target.value })}>
                    <option value="UTC">UTC</option>
                    <option value="America/Los_Angeles">America/Los_Angeles (PT)</option>
                    <option value="America/New_York">America/New_York (ET)</option>
                    <option value="Europe/London">Europe/London (GMT)</option>
                    <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Working Days / Week</Label>
                  <Input type="number" min="1" max="7" value={company.workingDaysPerWeek} onChange={(e) => setCompany({ ...company, workingDaysPerWeek: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label>Default Annual Leaves</Label>
                  <Input type="number" min="0" max="90" value={company.defaultAnnualLeaves} onChange={(e) => setCompany({ ...company, defaultAnnualLeaves: e.target.value })} />
                </div>
                <div className="sm:col-span-3 flex justify-end pt-2">
                  <Button type="submit" disabled={savingCompany}>
                    <Save className="h-4 w-4" />
                    {savingCompany ? 'Saving...' : 'Save Preferences'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </form>
        </TabsContent>

        <TabsContent value="notifications">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Bell className="h-4 w-4 text-muted-foreground" />
                <CardTitle>Notification Preferences</CardTitle>
              </div>
              <CardDescription>Choose which operational alerts you receive</CardDescription>
            </CardHeader>
            <CardContent className="divide-y divide-border">
              {[
                { key: 'emailNotifications', label: 'Email Digests', desc: 'Daily HR operational summary' },
                { key: 'leaveUpdates', label: 'Leave Requests', desc: 'Alerts when employees apply for leave' },
                { key: 'attendanceReminders', label: 'Attendance Alerts', desc: 'Late check-in and missing punch alerts' },
                { key: 'payrollAlerts', label: 'Payroll Processing', desc: 'Confirmations when monthly payroll runs complete' },
                { key: 'hrAnnouncements', label: 'HR Announcements', desc: 'Company-wide communications' },
              ].map((item) => (
                <div key={item.key} className="flex items-center justify-between py-3.5">
                  <div>
                    <p className="text-sm font-medium text-foreground">{item.label}</p>
                    <p className="text-xs text-muted-foreground">{item.desc}</p>
                  </div>
                  <Switch checked={Boolean(prefs[item.key])} onCheckedChange={(v) => handleTogglePref(item.key, v)} />
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="admin">
          <Card className="max-w-lg">
            <CardHeader>
              <div className="flex items-center gap-2">
                <Shield className="h-4 w-4 text-muted-foreground" />
                <CardTitle>Admin Account Security</CardTitle>
              </div>
              <CardDescription>Signed in as {user?.email}</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleUpdatePassword} className="space-y-4">
                <div className="space-y-1.5">
                  <Label>Current Password</Label>
                  <Input type="password" value={pwForm.currentPassword} onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })} required />
                </div>
                <div className="space-y-1.5">
                  <Label>New Password</Label>
                  <Input type="password" value={pwForm.newPassword} onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })} required />
                </div>
                <div className="space-y-1.5">
                  <Label>Confirm New Password</Label>
                  <Input type="password" value={pwForm.confirmPassword} onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })} required />
                </div>
                <Button type="submit" disabled={pwSaving}>{pwSaving ? 'Updating...' : 'Update Admin Password'}</Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="designations">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Briefcase className="h-4 w-4 text-muted-foreground" />
                <CardTitle>Designations Master ({designations.length})</CardTitle>
              </div>
              <CardDescription>
                Editable designation catalog across Leadership, Engineering, Design, Growth, Finance, HR, and Field Operations.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <form onSubmit={handleAddDesignation} className="flex flex-col gap-3 sm:flex-row sm:items-end">
                <div className="flex-1 space-y-1.5">
                  <Label>Designation Title</Label>
                  <Input
                    value={newDesig.title}
                    onChange={(e) => setNewDesig({ ...newDesig, title: e.target.value })}
                    placeholder="e.g., GIS Analyst"
                  />
                </div>
                <div className="sm:w-64 space-y-1.5">
                  <Label>Category</Label>
                  <Select
                    value={newDesig.category}
                    onChange={(e) => setNewDesig({ ...newDesig, category: e.target.value })}
                  >
                    <option value="Leadership">Leadership</option>
                    <option value="Human Resources">Human Resources</option>
                    <option value="Engineering & Technology">Engineering &amp; Technology</option>
                    <option value="Design">Design</option>
                    <option value="Growth & Marketing">Growth &amp; Marketing</option>
                    <option value="Finance & Administration">Finance &amp; Administration</option>
                    <option value="Project & Field Operations">Project &amp; Field Operations</option>
                  </Select>
                </div>
                <Button type="submit">
                  <Plus className="h-4 w-4" />
                  Add Designation
                </Button>
              </form>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {designations.map((d) => (
                  <div
                    key={d.id}
                    className="flex items-center justify-between gap-2 rounded-2xl border border-border/70 bg-background/50 px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-foreground truncate">{d.title}</p>
                      <p className="text-[11px] text-muted-foreground truncate">{d.category}</p>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-muted-foreground hover:text-rose-600"
                      onClick={() => handleDeleteDesignation(d.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="rbac">
          <Card>
            <CardHeader>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <KeyRound className="h-4 w-4 text-muted-foreground" />
                    <CardTitle>RBAC Permissions Matrix</CardTitle>
                  </div>
                  <CardDescription>
                    System access roles are decoupled from job titles. Configure module permissions per access role.
                  </CardDescription>
                </div>
                <Select
                  value={selectedRole}
                  onChange={(e) => setSelectedRole(e.target.value)}
                  className="sm:w-56"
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
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-muted/40 text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2.5 font-semibold">Module</th>
                    <th className="px-3 py-2.5 text-center font-semibold">View</th>
                    <th className="px-3 py-2.5 text-center font-semibold">Create</th>
                    <th className="px-3 py-2.5 text-center font-semibold">Edit</th>
                    <th className="px-3 py-2.5 text-center font-semibold">Delete</th>
                    <th className="px-3 py-2.5 text-center font-semibold">Approve</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/50">
                  {permissions
                    .filter((p) => p.systemRole === selectedRole)
                    .map((perm) => (
                      <tr key={perm.id} className="hover:bg-muted/20">
                        <td className="px-3 py-2.5 font-medium capitalize text-foreground">
                          {perm.module.replace(/_/g, ' ')}
                        </td>
                        {['canView', 'canCreate', 'canEdit', 'canDelete', 'canApprove'].map((field) => (
                          <td key={field} className="px-3 py-2.5 text-center">
                            <input
                              type="checkbox"
                              checked={Boolean(perm[field])}
                              onChange={() => handleTogglePermission(perm, field)}
                              className="h-4 w-4 accent-[#0C7C49] cursor-pointer"
                            />
                          </td>
                        ))}
                      </tr>
                    ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
