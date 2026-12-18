import React from 'react';
import { FileText, Download, Upload } from 'lucide-react';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { inventoryApi, triggerBlobDownload } from '@/api/services';

export const DEFAULT_INVOICE_STATE = { available: 'NO', file: null };

export function validateInvoiceState(state) {
  if (state?.available === 'YES' && !state?.file) {
    return 'Please attach an invoice file (PDF, JPG, or PNG) when Invoice Available is Yes.';
  }
  return null;
}

export async function persistTransactionInvoice(entityType, entityId, state) {
  if (!entityId) return null;
  if (state?.available === 'YES' && state?.file) {
    const fileMeta = await inventoryApi.uploadInvoice(state.file);
    return inventoryApi.saveInvoiceStatus({
      entityType,
      entityId,
      invoiceStatus: 'YES',
      fileMeta,
    });
  }
  return inventoryApi.saveInvoiceStatus({
    entityType,
    entityId,
    invoiceStatus: 'NO',
  });
}

export function InvoiceField({ value = DEFAULT_INVOICE_STATE, onChange }) {
  const available = value?.available === 'YES' ? 'YES' : 'NO';

  return (
    <div className="space-y-2.5 rounded-xl border border-border/70 bg-muted/20 p-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <Label className="text-xs font-semibold">
          Is Invoice Available? <span className="text-rose-500">*</span>
        </Label>
        <div className="inline-flex rounded-full border border-border bg-card p-0.5">
          {['YES', 'NO'].map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => onChange({ available: opt, file: opt === 'YES' ? value?.file || null : null })}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                available === opt
                  ? 'bg-[#0C7C49] text-white'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {opt === 'YES' ? 'Yes' : 'No'}
            </button>
          ))}
        </div>
      </div>

      {available === 'YES' ? (
        <div className="space-y-1.5">
          <label className="flex cursor-pointer items-center justify-between gap-2 rounded-lg border border-dashed border-border bg-card px-3 py-2 text-xs hover:border-[#0C7C49]">
            <span className="flex items-center gap-2 truncate text-muted-foreground">
              <Upload className="h-3.5 w-3.5 shrink-0 text-[#0C7C49]" />
              {value?.file ? value.file.name : 'Upload Invoice (PDF, JPG, PNG) *'}
            </span>
            <input
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0] || null;
                onChange({ available: 'YES', file: f });
              }}
            />
          </label>
        </div>
      ) : (
        <p className="text-[11px] text-muted-foreground">
          No invoice attachment required. Status will be recorded as <span className="font-semibold">NO</span>.
        </p>
      )}
    </div>
  );
}

export function InvoiceBadge({ invoice }) {
  if (!invoice || invoice.invoiceStatus === 'NO') {
    return <Badge variant="outline" className="text-[11px] text-muted-foreground">No</Badge>;
  }

  const handleView = async () => {
    const blob = await inventoryApi.downloadInvoiceBlob(invoice.id);
    const url = window.URL.createObjectURL(blob);
    window.open(url, '_blank', 'noopener,noreferrer');
    setTimeout(() => window.URL.revokeObjectURL(url), 60000);
  };

  return (
    <Button
      type="button"
      size="sm"
      variant="outline"
      className="h-6 gap-1 px-2 text-[11px] text-[#0C7C49] border-[#0C7C49]/30 hover:bg-[#EBF5F0] dark:hover:bg-emerald-950/50"
      onClick={handleView}
      title={invoice.fileName || 'View Invoice'}
    >
      <FileText className="h-3 w-3" />
      <span>View</span>
    </Button>
  );
}
