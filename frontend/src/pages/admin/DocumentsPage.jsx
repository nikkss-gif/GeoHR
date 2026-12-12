import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, Eye, FileText, Plus, Trash2, Upload } from 'lucide-react';
import { documentApi, employeeApi, triggerBlobDownload } from '@/api/services';
import { useToast } from '@/contexts/ToastContext';
import { PageHeader } from '@/components/shared/PageHeader';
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
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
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
import { formatDate, formatFileSize } from '@/utils/formatters';

const CATEGORIES = [
  { value: 'OFFER_LETTER', label: 'Offer Letter' },
  { value: 'EXPERIENCE_LETTER', label: 'Experience Letter' },
  { value: 'CONTRACT', label: 'Employment Contract' },
  { value: 'ID_PROOF', label: 'ID Proof' },
  { value: 'POLICY', label: 'Company Policy' },
  { value: 'OTHER', label: 'Other' },
];

export function DocumentsPage() {
  const { toast } = useToast();
  const [docs, setDocs] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [filters, setFilters] = useState({ search: '', category: '', employeeId: '', page: 1, limit: 10 });
  const [sortState, setSortState] = useState({ key: 'createdAt', dir: 'desc' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [previewDoc, setPreviewDoc] = useState(null);
  const [previewText, setPreviewText] = useState('');
  const [previewLoading, setPreviewLoading] = useState(false);

  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [file, setFile] = useState(null);
  const [form, setForm] = useState({
    title: '',
    category: 'OFFER_LETTER',
    employeeId: 'COMPANY',
    description: '',
  });

  const [deleteState, setDeleteState] = useState({ open: false, doc: null });
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    employeeApi.list({ limit: 100 }).then((r) => setEmployees(r?.items || [])).catch(() => {});
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await documentApi.list({
        search: filters.search,
        category: filters.category,
        employeeId: filters.employeeId,
        page: filters.page,
        limit: filters.limit,
      });
      setDocs(res.items || []);
      setPagination(res.pagination);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    const t = setTimeout(load, 150);
    return () => clearTimeout(t);
  }, [load]);

  const handleSort = (key) => {
    setSortState((prev) =>
      prev.key === key ? { key, dir: prev.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' }
    );
  };

  const sortedDocs = useMemo(() => {
    const list = [...docs];
    const mult = sortState.dir === 'asc' ? 1 : -1;
    list.sort((a, b) => {
      if (sortState.key === 'title') return a.title.localeCompare(b.title) * mult;
      if (sortState.key === 'fileSize') return (a.fileSize - b.fileSize) * mult;
      return (new Date(a.createdAt) - new Date(b.createdAt)) * mult;
    });
    return list;
  }, [docs, sortState]);

  const activeChips = useMemo(() => {
    const chips = [];
    if (filters.category) {
      chips.push({
        key: 'cat',
        label: 'Category',
        value: filters.category.replace('_', ' '),
        onRemove: () => setFilters((f) => ({ ...f, category: '', page: 1 })),
      });
    }
    if (filters.employeeId) {
      const emp = employees.find((e) => e.id === filters.employeeId);
      chips.push({
        key: 'emp',
        label: 'Recipient',
        value: emp ? `${emp.firstName} ${emp.lastName}` : 'Employee',
        onRemove: () => setFilters((f) => ({ ...f, employeeId: '', page: 1 })),
      });
    }
    return chips;
  }, [filters, employees]);

  const clearAll = () => setFilters((f) => ({ ...f, search: '', category: '', employeeId: '', page: 1 }));

  const openPreview = async (doc) => {
    setPreviewDoc(doc);
    setPreviewText('');
    if (doc.mimeType?.startsWith('text/')) {
      setPreviewLoading(true);
      try {
        const blob = await documentApi.downloadBlob(doc.id);
        const text = await blob.text();
        setPreviewText(text);
      } catch {
        setPreviewText('Unable to preview file content.');
      } finally {
        setPreviewLoading(false);
      }
    }
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) {
      toast({ title: 'Select a file to upload', variant: 'error' });
      return;
    }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('title', form.title || file.name);
      fd.append('category', form.category);
      fd.append('description', form.description);
      if (form.employeeId === 'COMPANY') {
        fd.append('isCompanyWide', 'true');
      } else {
        fd.append('employeeId', form.employeeId);
      }

      await documentApi.upload(fd);
      toast({ title: 'Document uploaded', variant: 'success' });
      setUploadOpen(false);
      setFile(null);
      setForm({ title: '', category: 'OFFER_LETTER', employeeId: 'COMPANY', description: '' });
      load();
    } catch (err) {
      toast({ title: 'Upload failed', description: err.message, variant: 'error' });
    } finally {
      setUploading(false);
    }
  };

  const handleDownload = async (doc) => {
    try {
      const blob = await documentApi.downloadBlob(doc.id);
      triggerBlobDownload(blob, doc.originalName);
    } catch (err) {
      toast({ title: 'Download failed', description: err.message, variant: 'error' });
    }
  };

  const handleDelete = async () => {
    if (!deleteState.doc) return;
    setDeleting(true);
    try {
      await documentApi.remove(deleteState.doc.id);
      toast({ title: 'Document deleted', variant: 'success' });
      setDeleteState({ open: false, doc: null });
      if (previewDoc?.id === deleteState.doc.id) setPreviewDoc(null);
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
        eyebrow="Document Library"
        title="Documents"
        description="Centralized vault for offer letters, experience letters, contracts, and company policies."
        actions={
          <Button size="sm" onClick={() => setUploadOpen(true)}>
            <Plus className="h-4 w-4" />
            Upload Document
          </Button>
        }
      />

      <Card>
        <DataTableToolbar
          search={filters.search}
          onSearchChange={(val) => setFilters((f) => ({ ...f, search: val, page: 1 }))}
          searchPlaceholder="Search document title or filename..."
          activeChips={activeChips}
          onClearAll={clearAll}
          filters={
            <>
              <Select
                value={filters.category}
                onChange={(e) => setFilters((f) => ({ ...f, category: e.target.value, page: 1 }))}
                className="w-full sm:w-44"
                aria-label="Filter by category"
              >
                <option value="">All Categories</option>
                {CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>{c.label}</option>
                ))}
              </Select>
              <Select
                value={filters.employeeId}
                onChange={(e) => setFilters((f) => ({ ...f, employeeId: e.target.value, page: 1 }))}
                className="w-full sm:w-48"
                aria-label="Filter by recipient"
              >
                <option value="">All Recipients</option>
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.firstName} {emp.lastName} ({emp.employeeCode})
                  </option>
                ))}
              </Select>
            </>
          }
        />

        <CardContent className="p-0">
          {loading ? (
            <TableSkeleton rows={5} cols={6} />
          ) : error ? (
            <div className="p-4"><ErrorState message={error} onRetry={load} /></div>
          ) : sortedDocs.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={FileText}
                title="No documents found"
                description="Upload an offer letter, experience letter, or company policy document."
                actionLabel="Upload Document"
                onAction={() => setUploadOpen(true)}
              />
            </div>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <SortableHead label="Document" sortKey="title" sortState={sortState} onSort={handleSort} />
                    <TableHead>Category</TableHead>
                    <TableHead>Assigned To</TableHead>
                    <SortableHead label="Size" sortKey="fileSize" sortState={sortState} onSort={handleSort} />
                    <SortableHead label="Uploaded" sortKey="createdAt" sortState={sortState} onSort={handleSort} />
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sortedDocs.map((doc) => (
                    <TableRow key={doc.id}>
                      <TableCell>
                        <p className="font-medium text-foreground">{doc.title}</p>
                        <p className="text-xs text-muted-foreground">{doc.originalName}</p>
                      </TableCell>
                      <TableCell>
                        <Badge variant="info">{doc.category.replace('_', ' ')}</Badge>
                      </TableCell>
                      <TableCell className="text-xs">
                        {doc.employee
                          ? `${doc.employee.firstName} ${doc.employee.lastName} (${doc.employee.employeeCode})`
                          : 'Company-Wide'}
                      </TableCell>
                      <TableCell className="text-xs tabular-nums text-muted-foreground">
                        {formatFileSize(doc.fileSize)}
                      </TableCell>
                      <TableCell className="text-xs tabular-nums text-muted-foreground">
                        {formatDate(doc.createdAt)}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="inline-flex items-center gap-1">
                          <Button size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => openPreview(doc)}>
                            <Eye className="h-3.5 w-3.5" />
                            Details
                          </Button>
                          <Button size="sm" variant="outline" className="h-7 px-2 text-xs" onClick={() => handleDownload(doc)}>
                            <Download className="h-3.5 w-3.5" />
                            Download
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-7 w-7 text-rose-600"
                            onClick={() => setDeleteState({ open: true, doc })}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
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

      {/* Document Preview Slide-Over Drawer */}
      <Sheet open={Boolean(previewDoc)} onOpenChange={(o) => !o && setPreviewDoc(null)}>
        <SheetContent>
          {previewDoc ? (
            <>
              <SheetHeader>
                <SheetTitle>{previewDoc.title}</SheetTitle>
                <SheetDescription>{previewDoc.originalName}</SheetDescription>
              </SheetHeader>
              <div className="space-y-4 py-2 text-xs">
                <div className="rounded-xl border border-border bg-muted/30 p-4 space-y-2">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Category</span>
                    <Badge variant="info">{previewDoc.category.replace('_', ' ')}</Badge>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Recipient</span>
                    <span className="font-medium">
                      {previewDoc.employee
                        ? `${previewDoc.employee.firstName} ${previewDoc.employee.lastName}`
                        : 'Company-Wide Policy'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">File Size</span>
                    <span className="tabular-nums">{formatFileSize(previewDoc.fileSize)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Uploaded</span>
                    <span className="tabular-nums">{formatDate(previewDoc.createdAt)}</span>
                  </div>
                </div>

                {previewDoc.description ? (
                  <div className="space-y-1">
                    <Label>Description</Label>
                    <p className="rounded-xl border border-border p-3 text-muted-foreground">
                      {previewDoc.description}
                    </p>
                  </div>
                ) : null}

                {previewDoc.mimeType?.startsWith('text/') ? (
                  <div className="space-y-1.5">
                    <Label>Document Preview</Label>
                    <pre className="max-h-72 overflow-auto rounded-xl border border-border bg-muted/40 p-3 font-mono text-[11px] whitespace-pre-wrap">
                      {previewLoading ? 'Loading preview...' : previewText}
                    </pre>
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-border p-6 text-center text-muted-foreground">
                    Inline preview is available for text/CSV files. Download to open {previewDoc.mimeType}.
                  </div>
                )}
              </div>
              <SheetFooter>
                <Button variant="outline" onClick={() => setPreviewDoc(null)}>Close</Button>
                <Button onClick={() => handleDownload(previewDoc)}>
                  <Download className="h-3.5 w-3.5" />
                  Download File
                </Button>
              </SheetFooter>
            </>
          ) : null}
        </SheetContent>
      </Sheet>

      {/* Upload Modal */}
      <Dialog open={uploadOpen} onOpenChange={setUploadOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Upload HR Document</DialogTitle>
            <DialogDescription>Supported: PDF, DOCX, PNG, JPG, TXT, CSV (max 10 MB).</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleUpload} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Document Title <span className="text-rose-500">*</span></Label>
              <Input
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. Offer Letter — Jane Doe"
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Category <span className="text-rose-500">*</span></Label>
                <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                  {CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>{c.label}</option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Recipient <span className="text-rose-500">*</span></Label>
                <Select value={form.employeeId} onChange={(e) => setForm({ ...form, employeeId: e.target.value })}>
                  <option value="COMPANY">Company-Wide Policy</option>
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.firstName} {emp.lastName}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>File <span className="text-rose-500">*</span></Label>
              <Input type="file" onChange={(e) => setFile(e.target.files?.[0] || null)} required />
            </div>
            <div className="space-y-1.5">
              <Label>Description</Label>
              <Textarea
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Optional notes..."
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setUploadOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={uploading}>
                <Upload className="h-3.5 w-3.5" />
                {uploading ? 'Uploading...' : 'Upload'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={deleteState.open}
        onOpenChange={(o) => setDeleteState((s) => ({ ...s, open: o }))}
        title="Delete Document"
        description={`Are you sure you want to delete "${deleteState.doc?.title}"?`}
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
