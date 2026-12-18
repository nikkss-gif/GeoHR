import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Check, CheckCheck, Megaphone } from 'lucide-react';
import { notificationApi } from '@/api/services';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { PageHeader } from '@/components/shared/PageHeader';
import { PaginationBar, usePagination } from '@/components/shared/PaginationBar';
import { DataTableToolbar } from '@/components/shared/DataTableToolbar';
import { EmptyState } from '@/components/shared/EmptyState';
import { ErrorState } from '@/components/shared/ErrorState';
import { TableSkeleton } from '@/components/shared/Skeletons';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { formatRelativeTime } from '@/utils/formatters';

export function NotificationsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const isAdmin = user?.role === 'ADMIN';

  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [typeFilter, setTypeFilter] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [announceOpen, setAnnounceOpen] = useState(false);
  const [announcing, setAnnouncing] = useState(false);
  const [announcement, setAnnouncement] = useState({ title: '', message: '' });

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await notificationApi.list(unreadOnly);
      setItems(res.items || []);
      setUnreadCount(res.unreadCount || 0);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [unreadOnly]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((n) => {
      if (typeFilter) {
        const text = `${n.title || ''} ${n.message || ''} ${n.type || ''}`.toLowerCase();
        if (typeFilter === 'REQUEST' && !text.includes('request') && !text.includes('req-')) return false;
        if (typeFilter === 'ALLOCATION' && !text.includes('allocat') && !text.includes('issued') && !text.includes('iss-')) return false;
        if (typeFilter === 'RETURN' && !text.includes('return')) return false;
        if (typeFilter === 'STOCK' && !text.includes('stock')) return false;
        if (typeFilter === 'PURCHASE' && !text.includes('purchase') && !text.includes('po-') && !text.includes('grn-')) return false;
      }
      if (q && !n.title.toLowerCase().includes(q) && !n.message.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [items, typeFilter, search]);

  const handleMarkRead = async (notif) => {
    try {
      if (!notif.isRead) {
        await notificationApi.markRead(notif.id);
        setItems((prev) => prev.map((n) => (n.id === notif.id ? { ...n, isRead: true } : n)));
        setUnreadCount((c) => Math.max(0, c - 1));
      }
      if (notif.link) navigate(notif.link);
    } catch (err) {
      toast({ title: 'Update failed', description: err.message, variant: 'error' });
    }
  };

  const handleMarkAll = async () => {
    try {
      await notificationApi.markAllRead();
      toast({ title: 'All notifications marked as read', variant: 'success' });
      load();
    } catch (err) {
      toast({ title: 'Action failed', description: err.message, variant: 'error' });
    }
  };

  const handleSendAnnouncement = async (e) => {
    e.preventDefault();
    setAnnouncing(true);
    try {
      await notificationApi.announce({ ...announcement, link: '/portal/notifications' });
      toast({ title: 'Announcement sent to all active employees', variant: 'success' });
      setAnnounceOpen(false);
      setAnnouncement({ title: '', message: '' });
      load();
    } catch (err) {
      toast({ title: 'Broadcast failed', description: err.message, variant: 'error' });
    } finally {
      setAnnouncing(false);
    }
  };

  const { page, setPage, pageSize, setPageSize, paginatedItems: pagedNotifs, pagination } = usePagination(filtered, 10);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Inbox"
        title="Notifications"
        description="Inventory requests, allocations, returns, and stock alerts."
        actions={
          <>
            <Button
              size="sm"
              variant={unreadOnly ? 'default' : 'outline'}
              onClick={() => setUnreadOnly((v) => !v)}
            >
              {unreadOnly ? 'Showing Unread' : `Unread (${unreadCount})`}
            </Button>
            {unreadCount > 0 ? (
              <Button size="sm" variant="outline" onClick={handleMarkAll}>
                <CheckCheck className="h-3.5 w-3.5" />
                Mark All Read
              </Button>
            ) : null}
          </>
        }
      />

      <Card>
        <DataTableToolbar
          search={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search notifications..."
          activeChips={
            typeFilter
              ? [{ key: 'type', label: 'Filter', value: typeFilter, onRemove: () => setTypeFilter('') }]
              : []
          }
          onClearAll={() => { setSearch(''); setTypeFilter(''); setUnreadOnly(false); }}
          filters={
            <Select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="w-full sm:w-44">
              <option value="">All Notifications</option>
              <option value="REQUEST">Material Requests</option>
              <option value="ALLOCATION">Allocations</option>
              <option value="RETURN">Returns</option>
              <option value="STOCK">Stock Alerts</option>
              <option value="PURCHASE">Purchases</option>
            </Select>
          }
        />

        <CardContent className="p-0">
          {loading ? (
            <TableSkeleton rows={5} cols={3} />
          ) : error ? (
            <div className="p-4"><ErrorState message={error} onRetry={load} /></div>
          ) : filtered.length === 0 ? (
            <div className="p-6">
              <EmptyState icon={Bell} title="No notifications" description="You have no updates matching these filters." />
            </div>
          ) : (
            <div className="divide-y divide-border">
              {pagedNotifs.map((n) => (
                <div
                  key={n.id}
                  className={`flex items-start justify-between gap-4 p-4 transition-colors hover:bg-muted/40 ${
                    n.isRead ? 'bg-card' : 'bg-blue-50/40 dark:bg-blue-950/20'
                  }`}
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      {!n.isRead ? <span className="h-2 w-2 rounded-full bg-blue-600" /> : null}
                      <p className="text-sm font-semibold text-foreground">{n.title}</p>
                      <Badge variant="secondary">{n.type}</Badge>
                      <span className="text-[11px] text-muted-foreground">{formatRelativeTime(n.createdAt)}</span>
                    </div>
                    <p className="text-xs text-muted-foreground">{n.message}</p>
                  </div>
                  <div className="shrink-0">
                    <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => handleMarkRead(n)}>
                      <Check className="h-3.5 w-3.5" />
                      {n.link ? 'Open' : n.isRead ? 'Read' : 'Mark Read'}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
          <PaginationBar pagination={pagination} onPageChange={setPage} pageSize={pageSize} onPageSizeChange={setPageSize} />
      </Card>

      {isAdmin ? (
        <Dialog open={announceOpen} onOpenChange={setAnnounceOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Broadcast HR Announcement</DialogTitle>
              <DialogDescription>Send an instant notification to every active employee.</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSendAnnouncement} className="space-y-4">
              <div className="space-y-1.5">
                <Label>Title <span className="text-rose-500">*</span></Label>
                <Input
                  value={announcement.title}
                  onChange={(e) => setAnnouncement({ ...announcement, title: e.target.value })}
                  placeholder="e.g. Q4 All-Hands Townhall"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Message <span className="text-rose-500">*</span></Label>
                <Textarea
                  value={announcement.message}
                  onChange={(e) => setAnnouncement({ ...announcement, message: e.target.value })}
                  placeholder="Write your announcement..."
                  required
                />
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setAnnounceOpen(false)}>Cancel</Button>
                <Button type="submit" disabled={announcing}>
                  <Megaphone className="h-3.5 w-3.5" />
                  {announcing ? 'Sending...' : 'Send to All'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      ) : null}
    </div>
  );
}
