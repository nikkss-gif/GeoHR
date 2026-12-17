import React, { useEffect, useState } from 'react';
import { ClipboardList, Search } from 'lucide-react';
import { inventoryApi } from '@/api/services';
import { PageHeader } from '@/components/shared/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { formatDate } from '@/utils/formatters';

export function MyRequestsPage() {
  const [requests, setRequests] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  useEffect(() => {
    inventoryApi.listRequests().then((r) => setRequests(r || [])).catch(() => {});
  }, []);

  const filtered = requests.filter((r) => {
    const q = search.trim().toLowerCase();
    const matchesQ = !q ||
      (r.requestNo || '').toLowerCase().includes(q) ||
      (r.purpose || '').toLowerCase().includes(q) ||
      (r.items || []).some((l) => (l.item?.name || '').toLowerCase().includes(q));
    const matchesStatus = !statusFilter || r.status === statusFilter;
    const d = r.createdAt ? new Date(r.createdAt) : null;
    const matchesFrom = !dateFrom || (d && d >= new Date(`${dateFrom}T00:00:00`));
    const matchesTo = !dateTo || (d && d <= new Date(`${dateTo}T23:59:59`));
    return matchesQ && matchesStatus && matchesFrom && matchesTo;
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="My Requests"
        title="My Material Requests"
        description="Track approval status and fulfillment progress of your submitted material requests."
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search requests..." className="pl-10" />
        </div>
        <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-full sm:w-44">
          <option value="">All Statuses</option>
          <option value="SUBMITTED">Submitted</option>
          <option value="PENDING_APPROVAL">Pending Approval</option>
          <option value="APPROVED">Approved</option>
          <option value="ISSUED">Issued</option>
          <option value="REJECTED">Rejected</option>
        </Select>
        <Input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="w-36" title="From Date" />
        <Input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="w-36" title="To Date" />
        {(search || statusFilter || dateFrom || dateTo) && (
          <Button size="sm" variant="outline" onClick={() => { setSearch(''); setStatusFilter(''); setDateFrom(''); setDateTo(''); }}>Reset</Button>
        )}
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={ClipboardList} title="No material requests" description="No requests match your current filters." />
      ) : (
        <div className="space-y-3">
          {filtered.map((r) => (
            <Card key={r.id} className="p-5 space-y-2">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-[#0C7C49]">{r.requestNo}</span>
                  <Badge variant="outline">{r.status}</Badge>
                  <span className="text-xs text-muted-foreground">{formatDate(r.createdAt)}</span>
                </div>
                <span className="text-xs text-muted-foreground">{r.department?.name || 'General'}</span>
              </div>
              <p className="text-sm font-medium text-foreground">{r.purpose}</p>
              {r.reviewComment && <p className="text-xs text-muted-foreground">Reviewer note: {r.reviewComment}</p>}
              <div className="flex flex-wrap gap-2 pt-1">
                {(r.items || []).map((line) => (
                  <Badge key={line.id} variant="outline" className="text-[11px]">
                    {line.item?.name}: Req {Number(line.requestedQty)} / Issued {Number(line.issuedQty)}
                  </Badge>
                ))}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
