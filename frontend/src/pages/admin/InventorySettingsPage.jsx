import React, { useEffect, useState } from 'react';
import { Bell, Building2, Eye, EyeOff, KeyRound, Plus, Save, Sliders, Tag, Trash2 } from 'lucide-react';
import { authApi, settingsApi } from '@/api/services';
import { useCompany } from '@/contexts/CompanyContext';
import { useToast } from '@/contexts/ToastContext';
import { PageHeader } from '@/components/shared/PageHeader';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Select } from '@/components/ui/select';

const DEFAULT_INVENTORY_CONFIG = {
  lowStockThreshold: 5,
  skuPrefix: 'SKU-',
  requireReturnDate: false,
  lowStockAlerts: true,
  overdueReminders: true,
  assetTypes: ['RETURNABLE', 'CONSUMABLE'],
  statuses: ['AVAILABLE', 'ISSUED', 'IN_REPAIR', 'RETIRED'],
  customFields: [],
};

export function InventorySettingsPage() {
  const { refreshCompany } = useCompany();
  const { toast } = useToast();

  const [company, setCompany] = useState({ companyName: '', website: '', supportEmail: '', phone: '', address: '', currency: 'INR', inventoryConfig: DEFAULT_INVENTORY_CONFIG });
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [showPw, setShowPw] = useState({ current: false, next: false, confirm: false });
  const [newAssetType, setNewAssetType] = useState('');
  const [newStatus, setNewStatus] = useState('');
  const [newField, setNewField] = useState({ name: '', type: 'text', required: false });

  const cfg = { ...DEFAULT_INVENTORY_CONFIG, ...(company.inventoryConfig || {}) };
  const updateCfg = (patch) => setCompany((prev) => ({ ...prev, inventoryConfig: { ...DEFAULT_INVENTORY_CONFIG, ...(prev.inventoryConfig || {}), ...patch } }));

  const load = async () => {
    try {
      const c = await settingsApi.getCompany();
      if (c) setCompany((prev) => ({ ...prev, ...c, inventoryConfig: { ...DEFAULT_INVENTORY_CONFIG, ...(c.inventoryConfig || {}) } }));
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSaveCompany = async (e) => {
    e.preventDefault();
    if (!company.companyName?.trim() || company.companyName.trim().length < 2) {
      toast({ title: 'Company Name must be at least 2 characters', variant: 'error' });
      return;
    }
    if (company.phone && !/^(\+91-)?[6-9]\d{9}$/.test(company.phone.trim())) {
      toast({ title: 'Enter a valid Indian phone number (+91-XXXXXXXXXX)', variant: 'error' });
      return;
    }
    try {
      await settingsApi.updateCompany(company);
      await refreshCompany();
      toast({ title: 'Company details saved', variant: 'success' });
    } catch (err) {
      toast({ title: 'Save failed', description: err.message, variant: 'error' });
    }
  };

  const handleUpdatePassword = async (e) => {
    e.preventDefault();
    if (pwForm.newPassword.length < 8) {
      toast({ title: 'New password must be at least 8 characters', variant: 'error' });
      return;
    }
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      toast({ title: 'Passwords do not match', variant: 'error' });
      return;
    }
    try {
      await authApi.changePassword({ currentPassword: pwForm.currentPassword, newPassword: pwForm.newPassword });
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      toast({ title: 'Password updated', variant: 'success' });
    } catch (err) {
      toast({ title: 'Failed', description: err.message, variant: 'error' });
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Settings" title="Settings" description="Manage company details and your password." />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Building2 className="h-4 w-4 text-[#0C7C49]" />
            <h3 className="text-sm font-semibold">Company Details</h3>
          </div>
          <form onSubmit={handleSaveCompany} className="space-y-3">
            <div><Label>Company Name *</Label><Input value={company.companyName || ''} onChange={(e) => setCompany({ ...company, companyName: e.target.value })} placeholder="Enter company name" minLength={2} maxLength={100} required /></div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div><Label>Email</Label><Input type="email" value={company.supportEmail || ''} onChange={(e) => setCompany({ ...company, supportEmail: e.target.value })} placeholder="Enter email" maxLength={120} /></div>
              <div><Label>Phone</Label><Input type="tel" value={company.phone || ''} onChange={(e) => { const digits = e.target.value.replace(/^\+?91-?/, '').replace(/\D/g, '').slice(0, 10); setCompany({ ...company, phone: digits ? `+91-${digits}` : '' }); }} placeholder="+91-9876543210" maxLength={14} /></div>
            </div>
            <div><Label>Website</Label><Input type="url" value={company.website || ''} onChange={(e) => setCompany({ ...company, website: e.target.value })} placeholder="https://..." maxLength={150} /></div>
            <div><Label>Address</Label><Input value={company.address || ''} onChange={(e) => setCompany({ ...company, address: e.target.value })} placeholder="Enter address" maxLength={250} /></div>
            <div className="flex justify-end">
              <Button type="submit" size="sm"><Save className="h-3.5 w-3.5" />Save</Button>
            </div>
          </form>
        </Card>

        <Card className="p-6 space-y-4">
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-[#0C7C49]" />
            <h3 className="text-sm font-semibold">Change Password</h3>
          </div>
          <form onSubmit={handleUpdatePassword} className="space-y-3">
            <div>
              <Label>Current Password *</Label>
              <div className="relative">
                <Input type={showPw.current ? 'text' : 'password'} value={pwForm.currentPassword} onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })} placeholder="Enter current password" minLength={6} maxLength={64} required className="pr-9" />
                <button type="button" onClick={() => setShowPw((p) => ({ ...p, current: !p.current }))} className="absolute right-2.5 top-2.5 text-muted-foreground hover:text-foreground" aria-label="Toggle password visibility">
                  {showPw.current ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <div>
              <Label>New Password *</Label>
              <div className="relative">
                <Input type={showPw.next ? 'text' : 'password'} value={pwForm.newPassword} onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })} placeholder="At least 8 characters" minLength={8} maxLength={64} required className="pr-9" />
                <button type="button" onClick={() => setShowPw((p) => ({ ...p, next: !p.next }))} className="absolute right-2.5 top-2.5 text-muted-foreground hover:text-foreground" aria-label="Toggle password visibility">
                  {showPw.next ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <div>
              <Label>Confirm Password *</Label>
              <div className="relative">
                <Input type={showPw.confirm ? 'text' : 'password'} value={pwForm.confirmPassword} onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })} placeholder="Re-enter new password" minLength={8} maxLength={64} required className="pr-9" />
                <button type="button" onClick={() => setShowPw((p) => ({ ...p, confirm: !p.confirm }))} className="absolute right-2.5 top-2.5 text-muted-foreground hover:text-foreground" aria-label="Toggle password visibility">
                  {showPw.confirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <div className="flex justify-end">
              <Button type="submit" size="sm">Update Password</Button>
            </div>
          </form>
        </Card>
        <Card className="p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Sliders className="h-4 w-4 text-[#0C7C49]" />
            <h3 className="text-sm font-semibold">Inventory Settings</h3>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <Label>Currency</Label>
              <Select value={company.currency || 'INR'} onChange={(e) => setCompany({ ...company, currency: e.target.value })}>
                <option value="INR">INR (₹)</option>
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
              </Select>
            </div>
            <div>
              <Label>Low Stock Alert Limit</Label>
              <Input type="number" min={0} max={10000} value={cfg.lowStockThreshold} onChange={(e) => updateCfg({ lowStockThreshold: Number(e.target.value) || 0 })} />
            </div>
            <div>
              <Label>SKU Prefix</Label>
              <Input value={cfg.skuPrefix} onChange={(e) => updateCfg({ skuPrefix: e.target.value })} placeholder="SKU-" maxLength={20} />
            </div>
          </div>
          <div className="space-y-3 pt-2 border-t border-border/60">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium">Return Date Required</p>
                <p className="text-xs text-muted-foreground">Ask for a return date when giving items.</p>
              </div>
              <Switch checked={Boolean(cfg.requireReturnDate)} onCheckedChange={(v) => updateCfg({ requireReturnDate: v })} />
            </div>
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium">Low Stock Alerts</p>
                <p className="text-xs text-muted-foreground">Alert when item stock is low.</p>
              </div>
              <Switch checked={Boolean(cfg.lowStockAlerts)} onCheckedChange={(v) => updateCfg({ lowStockAlerts: v })} />
            </div>
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium">Overdue Reminders</p>
                <p className="text-xs text-muted-foreground">Remind when a return date is passed.</p>
              </div>
              <Switch checked={Boolean(cfg.overdueReminders)} onCheckedChange={(v) => updateCfg({ overdueReminders: v })} />
            </div>
          </div>
          <div className="flex justify-end">
            <Button type="button" size="sm" onClick={handleSaveCompany}><Save className="h-3.5 w-3.5" />Save</Button>
          </div>
        </Card>

        <Card className="p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Tag className="h-4 w-4 text-[#0C7C49]" />
            <h3 className="text-sm font-semibold">Asset Types &amp; Statuses</h3>
          </div>
          <div className="space-y-2">
            <Label>Asset Types</Label>
            <div className="flex gap-2">
              <Input value={newAssetType} onChange={(e) => setNewAssetType(e.target.value)} placeholder="Add asset type (e.g. RENTAL)" maxLength={30} />
              <Button type="button" size="sm" variant="outline" onClick={() => {
                const val = newAssetType.trim().toUpperCase();
                if (!val || cfg.assetTypes.includes(val)) return;
                updateCfg({ assetTypes: [...cfg.assetTypes, val] });
                setNewAssetType('');
              }}><Plus className="h-3.5 w-3.5" />Add</Button>
            </div>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {cfg.assetTypes.map((t) => (
                <Badge key={t} variant="secondary" className="gap-1">
                  {t}
                  <button type="button" onClick={() => updateCfg({ assetTypes: cfg.assetTypes.filter((x) => x !== t) })} className="ml-1 text-muted-foreground hover:text-foreground">×</button>
                </Badge>
              ))}
            </div>
          </div>
          <div className="space-y-2 pt-2 border-t border-border/60">
            <Label>Item Statuses</Label>
            <div className="flex gap-2">
              <Input value={newStatus} onChange={(e) => setNewStatus(e.target.value)} placeholder="Add status (e.g. RESERVED)" maxLength={30} />
              <Button type="button" size="sm" variant="outline" onClick={() => {
                const val = newStatus.trim().toUpperCase();
                if (!val || cfg.statuses.includes(val)) return;
                updateCfg({ statuses: [...cfg.statuses, val] });
                setNewStatus('');
              }}><Plus className="h-3.5 w-3.5" />Add</Button>
            </div>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {cfg.statuses.map((s) => (
                <Badge key={s} variant="secondary" className="gap-1">
                  {s}
                  <button type="button" onClick={() => updateCfg({ statuses: cfg.statuses.filter((x) => x !== s) })} className="ml-1 text-muted-foreground hover:text-foreground">×</button>
                </Badge>
              ))}
            </div>
          </div>
          <div className="flex justify-end">
            <Button type="button" size="sm" onClick={handleSaveCompany}><Save className="h-3.5 w-3.5" />Save Types &amp; Statuses</Button>
          </div>
        </Card>

        <Card className="p-6 space-y-4 lg:col-span-2">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-[#0C7C49]" />
            <h3 className="text-sm font-semibold">Custom Fields</h3>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-4">
            <Input value={newField.name} onChange={(e) => setNewField({ ...newField, name: e.target.value })} placeholder="Field name (e.g. Serial Number)" maxLength={50} />
            <Select value={newField.type} onChange={(e) => setNewField({ ...newField, type: e.target.value })}>
              <option value="text">Text</option>
              <option value="number">Number</option>
              <option value="date">Date</option>
            </Select>
            <div className="flex items-center gap-2 px-2">
              <Switch checked={newField.required} onCheckedChange={(v) => setNewField({ ...newField, required: v })} />
              <span className="text-xs text-muted-foreground">Required</span>
            </div>
            <Button type="button" size="sm" variant="outline" onClick={() => {
              const name = newField.name.trim();
              if (!name) return;
              updateCfg({ customFields: [...cfg.customFields, { id: Date.now().toString(), name, type: newField.type, required: newField.required }] });
              setNewField({ name: '', type: 'text', required: false });
            }}><Plus className="h-3.5 w-3.5" />Add Field</Button>
          </div>
          {cfg.customFields.length > 0 && (
            <div className="divide-y divide-border/60 rounded-xl border border-border/60">
              {cfg.customFields.map((f) => (
                <div key={f.id} className="flex items-center justify-between px-3 py-2 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-foreground">{f.name}</span>
                    <Badge variant="outline">{f.type}</Badge>
                    {f.required && <Badge variant="secondary">Required</Badge>}
                  </div>
                  <Button type="button" size="icon" variant="ghost" className="h-7 w-7 text-rose-600" onClick={() => updateCfg({ customFields: cfg.customFields.filter((x) => x.id !== f.id) })}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))}
            </div>
          )}
          <div className="flex justify-end">
            <Button type="button" size="sm" onClick={handleSaveCompany}><Save className="h-3.5 w-3.5" />Save Custom Fields</Button>
          </div>
        </Card>
      </div>
    </div>
  );
}
