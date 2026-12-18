import React, { useEffect, useRef, useState } from 'react';
import { Camera, KeyRound, Save, Briefcase, Phone, ShieldAlert, User } from 'lucide-react';
import { authApi, employeeApi } from '@/api/services';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { formatDate, getInitials, resolveAssetUrl } from '@/utils/formatters';

export function MyProfilePage() {
  const { user, refreshUser } = useAuth();
  const { toast } = useToast();
  const fileInputRef = useRef(null);

  const emp = user?.employee;
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [pwOpen, setPwOpen] = useState(false);
  const [pwLoading, setPwLoading] = useState(false);
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });

  const [form, setForm] = useState({
    phone: '',
    personalEmail: '',
    dateOfBirth: '',
    gender: '',
    maritalStatus: '',
    address: '',
    city: '',
    state: '',
    country: '',
    postalCode: '',
    emergencyContactName: '',
    emergencyContactPhone: '',
    emergencyContactRelation: '',
  });

  useEffect(() => {
    if (emp) {
      setForm({
        phone: emp.phone || '',
        personalEmail: emp.personalEmail || '',
        dateOfBirth: emp.dateOfBirth ? new Date(emp.dateOfBirth).toISOString().split('T')[0] : '',
        gender: emp.gender || '',
        maritalStatus: emp.maritalStatus || '',
        address: emp.address || '',
        city: emp.city || '',
        state: emp.state || '',
        country: emp.country || '',
        postalCode: emp.postalCode || '',
        emergencyContactName: emp.emergencyContactName || '',
        emergencyContactPhone: emp.emergencyContactPhone || '',
        emergencyContactRelation: emp.emergencyContactRelation || '',
      });
    }
  }, [emp]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await employeeApi.updateMyProfile(form);
      await refreshUser();
      toast({ title: 'Profile updated', description: 'Your personal and contact details were saved.', variant: 'success' });
    } catch (err) {
      toast({ title: 'Update failed', description: err.message, variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    try {
      await employeeApi.uploadAvatar(file);
      await refreshUser();
      toast({ title: 'Profile photo updated', variant: 'success' });
    } catch (err) {
      toast({ title: 'Upload failed', description: err.message, variant: 'error' });
    } finally {
      setUploadingAvatar(false);
      e.target.value = '';
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      toast({ title: 'Passwords do not match', variant: 'error' });
      return;
    }
    setPwLoading(true);
    try {
      await authApi.changePassword({
        currentPassword: pwForm.currentPassword,
        newPassword: pwForm.newPassword,
      });
      toast({ title: 'Password updated', description: 'Use your new password on your next sign-in.', variant: 'success' });
      setPwOpen(false);
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      toast({ title: 'Password change failed', description: err.message, variant: 'error' });
    } finally {
      setPwLoading(false);
    }
  };

  if (!emp) return null;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Personal Record"
        title="My Profile"
        description="View your employment details and keep your personal & emergency contacts up to date."
        actions={
          <Button variant="outline" size="sm" onClick={() => setPwOpen(true)}>
            <KeyRound className="h-3.5 w-3.5" />
            Change Password
          </Button>
        }
      />

      {/* Profile Header Card */}
      <Card className="p-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5">
          <div className="relative w-fit">
            <Avatar className="h-20 w-20">
              <AvatarImage src={resolveAssetUrl(emp.avatarUrl)} alt={`${emp.firstName} ${emp.lastName}`} />
              <AvatarFallback className="text-lg">
                {getInitials(emp.firstName, emp.lastName)}
              </AvatarFallback>
            </Avatar>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleAvatarChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploadingAvatar}
              className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full border border-border bg-card shadow-subtle hover:bg-muted transition-colors"
              title="Upload profile photo"
            >
              <Camera className="h-3.5 w-3.5 text-foreground" />
            </button>
          </div>
          <div className="space-y-1 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-semibold text-foreground">
                {emp.firstName} {emp.lastName}
              </h2>
              <StatusBadge status={emp.status} />
            </div>
            <p className="text-sm text-muted-foreground">
              {emp.designation} · {emp.department?.name || 'General'}
            </p>
            <p className="text-xs text-muted-foreground">
              Employee ID: <span className="font-medium text-foreground">{emp.employeeCode}</span> · Work Email:{' '}
              <span className="font-medium text-foreground">{emp.email}</span>
            </p>
          </div>
        </div>
      </Card>

      {/* Job Information (Read-Only HR Managed) */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Briefcase className="h-4 w-4 text-muted-foreground" />
            <CardTitle>Job Information</CardTitle>
          </div>
          <CardDescription>Managed by HR Operations</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 text-sm">
          <div>
            <p className="text-xs text-muted-foreground">Department</p>
            <p className="font-medium text-foreground mt-0.5">{emp.department?.name || 'Unassigned'}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Designation</p>
            <p className="font-medium text-foreground mt-0.5">{emp.designation}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Employment Type</p>
            <div className="mt-0.5">
              <StatusBadge status={emp.employmentType} />
            </div>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Joining Date</p>
            <p className="font-medium text-foreground mt-0.5">{formatDate(emp.joiningDate)}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Work Location</p>
            <p className="font-medium text-foreground mt-0.5">{emp.workLocation || 'Headquarters'}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Reporting Manager</p>
            <p className="font-medium text-foreground mt-0.5">
              {emp.manager ? `${emp.manager.firstName} ${emp.manager.lastName}` : 'Executive Team'}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Editable Personal, Contact & Emergency Form */}
      <form onSubmit={handleSave} className="space-y-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <User className="h-4 w-4 text-muted-foreground" />
                <CardTitle>Personal Information</CardTitle>
              </div>
              <CardDescription>Update your demographic and personal details</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Date of Birth</Label>
                <Input
                  type="date"
                  value={form.dateOfBirth}
                  onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Gender</Label>
                <Select value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
                  <option value="">Select</option>
                  <option value="Female">Female</option>
                  <option value="Male">Male</option>
                  <option value="Non-binary">Non-binary</option>
                  <option value="Prefer not to say">Prefer not to say</option>
                </Select>
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Marital Status</Label>
                <Select
                  value={form.maritalStatus}
                  onChange={(e) => setForm({ ...form, maritalStatus: e.target.value })}
                >
                  <option value="">Select</option>
                  <option value="Single">Single</option>
                  <option value="Married">Married</option>
                  <option value="Other">Other</option>
                </Select>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-muted-foreground" />
                <CardTitle>Emergency Contact</CardTitle>
              </div>
              <CardDescription>Primary contact in case of workplace emergencies</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Contact Name</Label>
                <Input
                  value={form.emergencyContactName}
                  onChange={(e) => setForm({ ...form, emergencyContactName: e.target.value })}
                  placeholder="Full name"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Phone Number</Label>
                <Input
                  type="tel"
                  maxLength={14}
                  value={form.emergencyContactPhone}
                  onChange={(e) => { const digits = e.target.value.replace(/^\+?91-?/, '').replace(/\D/g, '').slice(0, 10); setForm({ ...form, emergencyContactPhone: digits ? `+91-${digits}` : '' }); }}
                  placeholder="+91-9876543210"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Relationship</Label>
                <Input
                  value={form.emergencyContactRelation}
                  onChange={(e) => setForm({ ...form, emergencyContactRelation: e.target.value })}
                  placeholder="Spouse, Parent, Sibling..."
                />
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Phone className="h-4 w-4 text-muted-foreground" />
              <CardTitle>Contact & Address Information</CardTitle>
            </div>
            <CardDescription>Where HR can reach you outside work systems</CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="space-y-1.5">
              <Label>Phone Number</Label>
              <Input
                type="tel"
                maxLength={14}
                value={form.phone}
                onChange={(e) => { const digits = e.target.value.replace(/^\+?91-?/, '').replace(/\D/g, '').slice(0, 10); setForm({ ...form, phone: digits ? `+91-${digits}` : '' }); }}
                placeholder="+91-9876543210"
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Personal Email</Label>
              <Input
                type="email"
                value={form.personalEmail}
                onChange={(e) => setForm({ ...form, personalEmail: e.target.value })}
                placeholder="personal@example.com"
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2 lg:col-span-3">
              <Label>Street Address</Label>
              <Input
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                placeholder="Street address, apartment or suite"
              />
            </div>
            <div className="space-y-1.5">
              <Label>City</Label>
              <Input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>State / Province</Label>
              <Input value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Country & Postal Code</Label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <Input
                  value={form.country}
                  onChange={(e) => setForm({ ...form, country: e.target.value })}
                  placeholder="Country"
                />
                <Input
                  value={form.postalCode}
                  onChange={(e) => setForm({ ...form, postalCode: e.target.value })}
                  placeholder="ZIP"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end">
          <Button type="submit" disabled={saving}>
            <Save className="h-4 w-4" />
            {saving ? 'Saving Changes...' : 'Save Profile Changes'}
          </Button>
        </div>
      </form>

      {/* Change Password Dialog */}
      <Dialog open={pwOpen} onOpenChange={setPwOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Change Account Password</DialogTitle>
            <DialogDescription>
              Use at least 8 characters including one uppercase letter and one number.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleChangePassword} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Current Password</Label>
              <Input
                type="password"
                value={pwForm.currentPassword}
                onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>New Password</Label>
              <Input
                type="password"
                value={pwForm.newPassword}
                onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>Confirm New Password</Label>
              <Input
                type="password"
                value={pwForm.confirmPassword}
                onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })}
                required
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setPwOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={pwLoading}>
                {pwLoading ? 'Updating...' : 'Update Password'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
