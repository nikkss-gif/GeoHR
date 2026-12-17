import React, { useEffect, useState } from 'react';
import { CheckCircle2, Search } from 'lucide-react';
import { inventoryApi } from '@/api/services';
import { useToast } from '@/contexts/ToastContext';
import { PageHeader } from '@/components/shared/PageHeader';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { formatDate } from '@/utils/formatters';

export function MyIssuedItemsPage() {
  const { toast } = useToast();
  const [profile, setProfile] = useState(null);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const load = () => {
    inventoryApi.myMaterialProfile().then(setProfile).catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const handleAcknowledge = async (issueId) => {
    try {
      await inventoryApi.acknowledgeIssue(issueId);
      toast({ title: 'Issue receipt acknowledged', variant: 'success' });
      load();
    } catch (err) {
      toast({ title: 'Failed', description: err.message, variant: 'error' });
    }
  };

  const matchesDate = (dt) => {
    const d = dt ? new Date(dt) : null;
    const okFrom = !dateFrom || (d && d >= new Date(`${dateFrom}T00:00:00`));
    const okTo = !dateTo || (d && d <= new Date(`${dateTo}T23:59:59`));
    return okFrom && okTo;
  };
  const q = search.trim().toLowerCase();

  const returnables = (profile?.returnableHeld || []).filter((l) => {
    const okQ = !q || (l.item?.name || '').toLowerCase().includes(q) || (l.issueNo || '').toLowerCase().includes(q);
    const okType = !typeFilter || typeFilter === 'RETURNABLE';
    return okQ && okType && matchesDate(l.issueDate);
  });

  const issues = (profile?.issueHistory || []).filter((iss) => {
    const okQ = !q || (iss.issueNo || '').toLowerCase().includes(q) || (iss.lines || []).some((ln) => (ln.item?.name || '').toLowerCase().includes(q));
    const okType = !typeFilter || (iss.lines || []).some((ln) => ln.itemType === typeFilter);
    return okQ && okType && matchesDate(iss.issueDate);
  });

  const returns = (profile?.returnHistory || []).filter((r) => {
    const okQ = !q || (r.returnNo || '').toLowerCase().includes(q) || (r.item?.name || '').toLowerCase().includes(q);
    return okQ && matchesDate(r.returnDate);
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="My Custody"
        title="My Issued Items & Return History"
        description="View company materials issued to you, expected return dates, and your completed returns."
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search issued items..." className="pl-10" />
        </div>
        <Select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="w-full sm:w-40">
          <option value="">All Types</option>
          <option value="RETURNABLE">Returnable</option>
          <option value="CONSUMABLE">Consumable</option>
        </Select>
        <Input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="w-36" title="From Date" />
        <Input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="w-36" title="To Date" />
        {(search || typeFilter || dateFrom || dateTo) && (
          <Button size="sm" variant="outline" onClick={() => { setSearch(''); setTypeFilter(''); setDateFrom(''); setDateTo(''); }}>Reset</Button>
        )}
      </div>

      <Tabs defaultValue="returnables" className="space-y-4">
        <TabsList>
          <TabsTrigger value="returnables">Returnables Held ({returnables.length})</TabsTrigger>
          <TabsTrigger value="all">All Issued Slips ({issues.length})</TabsTrigger>
          <TabsTrigger value="returns">Return History ({returns.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="returnables">
          <div className="space-y-3">
            {returnables.length === 0 ? (
              <Card className="p-8 text-center text-xs text-muted-foreground">No matching unreturned company materials.</Card>
            ) : (
              returnables.map((l) => (
                <Card key={l.id} className="p-4 flex items-center justify-between text-xs">
                  <div>
                    <p className="text-sm font-semibold">{l.item?.name}</p>
                    <p className="text-muted-foreground">
                      {l.issueNo} · Issued {formatDate(l.issueDate)} · Expected Return: {l.expectedReturnDate ? formatDate(l.expectedReturnDate) : 'N/A'}
                    </p>
                  </div>
                  <Badge variant="outline">Remaining: {l.remainingQty}</Badge>
                </Card>
              ))
            )}
          </div>
        </TabsContent>

        <TabsContent value="all">
          <div className="space-y-3">
            {issues.map((iss) => (
              <Card key={iss.id} className="p-4 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-[#0C7C49]">{iss.issueNo} · {formatDate(iss.issueDate)}</span>
                  {iss.employeeAcknowledged ? (
                    <Badge className="bg-[#EBF5F0] text-[#0C7C49]">Acknowledged</Badge>
                  ) : (
                    <Button size="sm" variant="outline" className="h-7 text-[11px]" onClick={() => handleAcknowledge(iss.id)}>
                      <CheckCircle2 className="h-3 w-3" />
                      Acknowledge Receipt
                    </Button>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  {(iss.lines || []).map((ln) => (
                    <Badge key={ln.id} variant="outline">{ln.item?.name} × {Number(ln.issuedQty)} ({ln.itemType})</Badge>
                  ))}
                </div>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="returns">
          <Card className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-muted/40 text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Return #</th>
                  <th className="px-4 py-3">Item</th>
                  <th className="px-4 py-3 text-right">Accepted</th>
                  <th className="px-4 py-3 text-right">Damaged</th>
                  <th className="px-4 py-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {returns.map((r) => (
                  <tr key={r.id}>
                    <td className="px-4 py-3 font-mono font-semibold text-[#0C7C49]">{r.returnNo}</td>
                    <td className="px-4 py-3">{r.item?.name}</td>
                    <td className="px-4 py-3 text-right">{Number(r.acceptedQty)}</td>
                    <td className="px-4 py-3 text-right">{Number(r.damagedQty)}</td>
                    <td className="px-4 py-3 text-muted-foreground">{formatDate(r.returnDate)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
