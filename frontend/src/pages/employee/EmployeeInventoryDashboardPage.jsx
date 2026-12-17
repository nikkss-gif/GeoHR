import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, ClipboardList, ArrowLeftRight, Clock, AlertTriangle, Plus } from 'lucide-react';
import { inventoryApi } from '@/api/services';
import { useAuth } from '@/contexts/AuthContext';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { formatDate } from '@/utils/formatters';

export function EmployeeInventoryDashboardPage() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [requests, setRequests] = useState([]);

  useEffect(() => {
    Promise.all([inventoryApi.myMaterialProfile(), inventoryApi.listRequests()])
      .then(([p, r]) => {
        setProfile(p);
        setRequests(r || []);
      })
      .catch(() => {});
  }, []);

  const firstName = user?.employee?.firstName || 'Team Member';

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-[28px] font-semibold tracking-tight text-foreground">
            Welcome Back, <span className="font-normal text-muted-foreground">{firstName}</span>
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            Browse office materials, submit requests, and track your issued returnable items.
          </p>
        </div>
        <Button size="sm" asChild>
          <Link to="/portal/catalogue">
            <Plus className="h-3.5 w-3.5" />
            Request New Material
          </Link>
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-5 bg-gradient-to-br from-[#0D8A50] via-[#0B7745] to-[#064E2D] text-white">
          <div className="flex items-center justify-between text-xs text-emerald-100">
            <span>Returnables Held</span>
            <ArrowLeftRight className="h-4 w-4" />
          </div>
          <p className="mt-2 text-3xl font-bold tabular-nums">{profile?.summary?.returnablesHeldCount ?? 0}</p>
          <p className="mt-1 text-xs text-emerald-100">Consumables issued: {profile?.summary?.totalConsumablesIssued ?? 0}</p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>My Material Requests</span>
            <ClipboardList className="h-4 w-4 text-[#0C7C49]" />
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums">{requests.length}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Pending: {requests.filter((r) => ['SUBMITTED', 'PENDING_APPROVAL'].includes(r.status)).length}
          </p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Upcoming Returns</span>
            <Clock className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums">{profile?.summary?.upcomingReturnsCount ?? 0}</p>
          <p className="mt-1 text-xs text-muted-foreground">Due within 7 days</p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Overdue Returns</span>
            <AlertTriangle className="h-4 w-4 text-rose-500" />
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums text-rose-600">{profile?.summary?.overdueCount ?? 0}</p>
          <p className="mt-1 text-xs text-muted-foreground">Please return to store</p>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">My Returnable Items in Custody</h3>
            <Link to="/portal/issued" className="text-xs font-semibold text-[#0C7C49] hover:underline">View all →</Link>
          </div>
          {(profile?.returnableHeld || []).length === 0 ? (
            <p className="text-xs text-muted-foreground py-6 text-center">No returnable company items currently in your custody.</p>
          ) : (
            <div className="space-y-2">
              {profile.returnableHeld.map((l) => (
                <div key={l.id} className="flex items-center justify-between rounded-2xl border border-border/60 p-3 text-xs">
                  <div>
                    <p className="font-semibold">{l.item?.name}</p>
                    <p className="text-muted-foreground">{l.issueNo} · Due: {l.expectedReturnDate ? formatDate(l.expectedReturnDate) : 'N/A'}</p>
                  </div>
                  <Badge variant="outline">Qty: {l.remainingQty}</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">Recent Material Requests</h3>
            <Link to="/portal/requests" className="text-xs font-semibold text-[#0C7C49] hover:underline">Track all →</Link>
          </div>
          {requests.length === 0 ? (
            <p className="text-xs text-muted-foreground py-6 text-center">No material requests submitted yet.</p>
          ) : (
            <div className="space-y-2">
              {requests.slice(0, 5).map((r) => (
                <div key={r.id} className="flex items-center justify-between rounded-2xl border border-border/60 p-3 text-xs">
                  <div>
                    <p className="font-semibold">{r.requestNo} · {r.purpose}</p>
                    <p className="text-muted-foreground">{r.items?.length || 0} item(s) · {formatDate(r.createdAt)}</p>
                  </div>
                  <Badge variant="outline">{r.status}</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
