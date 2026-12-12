import React, { useEffect, useMemo, useState } from 'react';
import { Download, Eye, FileText } from 'lucide-react';
import { documentApi, triggerBlobDownload } from '@/api/services';
import { useToast } from '@/contexts/ToastContext';
import { PageHeader } from '@/components/shared/PageHeader';
import { DataTableToolbar } from '@/components/shared/DataTableToolbar';
import { EmptyState } from '@/components/shared/EmptyState';
import { ErrorState } from '@/components/shared/ErrorState';
import { TableSkeleton } from '@/components/shared/Skeletons';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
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
import { formatDate, formatFileSize } from '@/utils/formatters';

export function MyDocumentsPage() {
  const { toast } = useToast();
  const [docs, setDocs] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [previewDoc, setPreviewDoc] = useState(null);
  const [previewText, setPreviewText] = useState('');
  const [previewLoading, setPreviewLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await documentApi.list();
      setDocs(res?.items || []);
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
    return docs.filter((d) => {
      if (category && d.category !== category) return false;
      if (q && !d.title.toLowerCase().includes(q) && !d.originalName.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [docs, search, category]);

  const openPreview = async (doc) => {
    setPreviewDoc(doc);
    setPreviewText('');
    if (doc.mimeType?.startsWith('text/')) {
      setPreviewLoading(true);
      try {
        const blob = await documentApi.downloadBlob(doc.id);
        setPreviewText(await blob.text());
      } catch {
        setPreviewText('Unable to preview file content.');
      } finally {
        setPreviewLoading(false);
      }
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

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Records"
        title="My Documents"
        description="Access your personal HR letters and company-wide policy documents."
      />

      <Card>
        <DataTableToolbar
          search={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search documents by title or filename..."
          activeChips={
            category
              ? [{ key: 'cat', label: 'Category', value: category.replace('_', ' '), onRemove: () => setCategory('') }]
              : []
          }
          onClearAll={() => { setSearch(''); setCategory(''); }}
          filters={
            <Select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full sm:w-44">
              <option value="">All Categories</option>
              <option value="OFFER_LETTER">Offer Letter</option>
              <option value="EXPERIENCE_LETTER">Experience Letter</option>
              <option value="CONTRACT">Contract</option>
              <option value="POLICY">Company Policy</option>
              <option value="OTHER">Other</option>
            </Select>
          }
        />

        <CardContent className="p-0">
          {loading ? (
            <TableSkeleton rows={4} cols={5} />
          ) : error ? (
            <div className="p-4"><ErrorState message={error} onRetry={load} /></div>
          ) : filtered.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={FileText}
                title="No documents available"
                description="Your offer letters, experience letters, and HR policies will appear here."
              />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Title</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Scope</TableHead>
                  <TableHead>Size</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((doc) => (
                  <TableRow key={doc.id}>
                    <TableCell>
                      <p className="font-medium text-foreground">{doc.title}</p>
                      <p className="text-xs text-muted-foreground">{doc.originalName}</p>
                    </TableCell>
                    <TableCell><Badge variant="info">{doc.category.replace('_', ' ')}</Badge></TableCell>
                    <TableCell className="text-xs">{doc.isCompanyWide ? 'Company Policy' : 'Personal'}</TableCell>
                    <TableCell className="text-xs tabular-nums text-muted-foreground">{formatFileSize(doc.fileSize)}</TableCell>
                    <TableCell className="text-xs tabular-nums text-muted-foreground">{formatDate(doc.createdAt)}</TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-1">
                        <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => openPreview(doc)}>
                          <Eye className="h-3.5 w-3.5" /> View
                        </Button>
                        <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => handleDownload(doc)}>
                          <Download className="h-3.5 w-3.5" /> Download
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
                  <div className="flex justify-between"><span>Category</span><Badge variant="info">{previewDoc.category.replace('_', ' ')}</Badge></div>
                  <div className="flex justify-between"><span>Size</span><span className="tabular-nums">{formatFileSize(previewDoc.fileSize)}</span></div>
                  <div className="flex justify-between"><span>Uploaded</span><span className="tabular-nums">{formatDate(previewDoc.createdAt)}</span></div>
                </div>
                {previewDoc.mimeType?.startsWith('text/') ? (
                  <pre className="max-h-72 overflow-auto rounded-xl border border-border bg-muted/40 p-3 font-mono text-[11px] whitespace-pre-wrap">
                    {previewLoading ? 'Loading preview...' : previewText}
                  </pre>
                ) : (
                  <div className="rounded-xl border border-dashed border-border p-6 text-center text-muted-foreground">
                    Download this file to view it locally.
                  </div>
                )}
              </div>
              <SheetFooter>
                <Button variant="outline" onClick={() => setPreviewDoc(null)}>Close</Button>
                <Button onClick={() => handleDownload(previewDoc)}>
                  <Download className="h-3.5 w-3.5" /> Download
                </Button>
              </SheetFooter>
            </>
          ) : null}
        </SheetContent>
      </Sheet>
    </div>
  );
}
