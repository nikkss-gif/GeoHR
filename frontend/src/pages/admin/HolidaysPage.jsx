import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { CalendarHeart, Plus, Trash2 } from 'lucide-react';
import { settingsApi } from '@/api/services';
import { useToast } from '@/contexts/ToastContext';
import { PageHeader } from '@/components/shared/PageHeader';
import { DataTableToolbar } from '@/components/shared/DataTableToolbar';
import { EmptyState } from '@/components/shared/EmptyState';
import { ErrorState } from '@/components/shared/ErrorState';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { TableSkeleton } from '@/components/shared/Skeletons';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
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
import { formatDate } from '@/utils/formatters';

export function HolidaysPage() {
  const { toast } = useToast();
  const [holidays, setHolidays] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ name: '', date: '', type: 'PUBLIC', description: '', isRecurring: false });
  const [deleteState, setDeleteState] = useState({ open: false, holiday: null });
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await settingsApi.listHolidays();
      setHolidays(data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return holidays.filter((h) => {
      if (typeFilter && h.type !== typeFilter) return false;
      if (q && !h.name.toLowerCase().includes(q) && !(h.description || '').toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [holidays, search, typeFilter]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await settingsApi.createHoliday(form);
      toast({ title: 'Holiday added to calendar', variant: 'success' });
      setModalOpen(false);
      setForm({ name: '', date: '', type: 'PUBLIC', description: '', isRecurring: false });
      load();
    } catch (err) {
      toast({ title: 'Failed to add holiday', description: err.message, variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteState.holiday) return;
    setDeleting(true);
    try {
      await settingsApi.deleteHoliday(deleteState.holiday.id);
      toast({ title: 'Holiday removed', variant: 'success' });
      setDeleteState({ open: false, holiday: null });
      load();
    } catch (err) {
      toast({ title: 'Delete failed', description: err.message, variant: 'error' });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Company Calendar"
        title="Holidays"
        description="Manage public holidays, company recharge days, and optional observances."
        actions={
          <Button size="sm" onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" />
            Add Holiday
          </Button>
        }
      />

      <Card>
        <DataTableToolbar
          search={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search holiday name or description..."
          activeChips={
            typeFilter
              ? [{ key: 'type', label: 'Type', value: typeFilter, onRemove: () => setTypeFilter('') }]
              : []
          }
          onClearAll={() => { setSearch(''); setTypeFilter(''); }}
          filters={
            <Select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="w-full sm:w-40">
              <option value="">All Types</option>
              <option value="PUBLIC">Public</option>
              <option value="COMPANY">Company</option>
              <option value="OPTIONAL">Optional</option>
            </Select>
          }
        />

        <CardContent className="p-0">
          {loading ? (
            <TableSkeleton rows={5} cols={4} />
          ) : error ? (
            <div className="p-4"><ErrorState message={error} onRetry={load} /></div>
          ) : filtered.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={CalendarHeart}
                title="No holidays found"
                description="Add public or company-wide holidays to display them across employee dashboards."
                actionLabel="Add Holiday"
                onAction={() => setModalOpen(true)}
              />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Holiday</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((h) => (
                  <TableRow key={h.id}>
                    <TableCell className="font-medium">{h.name}</TableCell>
                    <TableCell className="text-xs tabular-nums">{formatDate(h.date)}</TableCell>
                    <TableCell>
                      <Badge variant={h.type === 'PUBLIC' ? 'info' : h.type === 'COMPANY' ? 'success' : 'secondary'}>
                        {h.type}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">{h.description || '—'}</TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-rose-600"
                        onClick={() => setDeleteState({ open: true, holiday: h })}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add Holiday</DialogTitle>
            <DialogDescription>Schedule a public or company-wide holiday.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Holiday Name <span className="text-rose-500">*</span></Label>
              <Input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Founders Day"
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Date <span className="text-rose-500">*</span></Label>
                <Input
                  type="date"
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Type</Label>
                <Select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                  <option value="PUBLIC">Public</option>
                  <option value="COMPANY">Company</option>
                  <option value="OPTIONAL">Optional</option>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Description</Label>
              <Textarea
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Optional details..."
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={saving}>{saving ? 'Adding...' : 'Add Holiday'}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={deleteState.open}
        onOpenChange={(o) => setDeleteState((s) => ({ ...s, open: o }))}
        title="Remove Holiday"
        description={`Remove "${deleteState.holiday?.name}" from the company holiday calendar?`}
        confirmLabel="Remove"
        loading={deleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
