import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Package,
  Layers,
  IndianRupee,
  ArrowLeftRight,
  AlertTriangle,
  ClipboardList,
  ShoppingCart,
  Clock,
  TrendingUp,
  Plus,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { inventoryApi } from '@/api/services';
import { useCompany } from '@/contexts/CompanyContext';
import { useToast } from '@/contexts/ToastContext';
import { DashboardSkeleton } from '@/components/shared/Skeletons';
import { ErrorState } from '@/components/shared/ErrorState';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { formatCurrency, formatDate } from '@/utils/formatters';

const GREEN_PALETTE = ['#0C7C49', '#2E9B68', '#52B383', '#7CC6A1', '#A8DAC0', '#D0ECE0'];

export function InventoryDashboardPage() {
  const { company, currency } = useCompany();
  const { toast } = useToast();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({ projectId: '', categoryId: '', locationId: '', dateFrom: '', dateTo: '' });
  const [categories, setCategories] = useState([]);
  const [locations, setLocations] = useState([]);

  const load = async (activeFilters = filters) => {
    setLoading(true);
    setError('');
    try {
      const [dash, cats, locs] = await Promise.all([
        inventoryApi.dashboard(activeFilters),
        inventoryApi.listCategories(),
        inventoryApi.listLocations(),
      ]);
      setData(dash);
      setCategories(cats || []);
      setLocations(locs || []);
    } catch (err) {
      setError(err.message || 'Failed to load inventory dashboard.');
      toast({ title: 'Dashboard error', description: err.message, variant: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (loading) return <DashboardSkeleton />;
  if (error) return <ErrorState message={error} onRetry={() => load()} />;
  if (!data) return null;

  const { kpis, charts, tables, meta } = data;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-2xl sm:text-[28px] font-semibold tracking-tight text-foreground">
              Inventory Dashboard
            </h1>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Overview of stock, purchases, and allocations.
          </p>
        </div>

        <Button size="sm" asChild className="self-start sm:self-auto shrink-0">
          <Link to="/admin/items">
            <Plus className="h-3.5 w-3.5" />
            Add Item
          </Link>
        </Button>
      </div>

      {/* Working Filters */}
      <Card className="p-4 space-y-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <p className="mb-1 px-1 text-[11px] font-medium text-muted-foreground">Category</p>
            <Select
              value={filters.categoryId}
              onChange={(e) => {
                const next = { ...filters, categoryId: e.target.value };
                setFilters(next);
                load(next);
              }}
            >
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </Select>
          </div>
          <div>
            <p className="mb-1 px-1 text-[11px] font-medium text-muted-foreground">From Date</p>
            <Input
              type="date"
              value={filters.dateFrom}
              onChange={(e) => {
                const next = { ...filters, dateFrom: e.target.value };
                setFilters(next);
                load(next);
              }}
            />
          </div>
          <div>
            <p className="mb-1 px-1 text-[11px] font-medium text-muted-foreground">To Date</p>
            <Input
              type="date"
              value={filters.dateTo}
              onChange={(e) => {
                const next = { ...filters, dateTo: e.target.value };
                setFilters(next);
                load(next);
              }}
            />
          </div>
        </div>
        {(filters.categoryId || filters.locationId || filters.dateFrom || filters.dateTo) && (
          <div className="flex justify-end">
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                const cleared = { projectId: '', categoryId: '', locationId: '', dateFrom: '', dateTo: '' };
                setFilters(cleared);
                load(cleared);
              }}
            >
              Reset Filters
            </Button>
          </div>
        )}
      </Card>

      {/* Primary KPI Bento Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link to="/admin/items" className="col-span-1 sm:col-span-2 block">
          <Card className="h-full p-4 bg-gradient-to-br from-[#0D8A50] via-[#0B7745] to-[#064E2D] text-white animate-card-in stagger-1 hover-lift cursor-pointer">
            <div className="flex items-center justify-between text-xs text-emerald-100">
              <span className="font-semibold uppercase tracking-wider">Total Stock Valuation</span>
              <IndianRupee className="h-4 w-4" />
            </div>
            <p className="mt-2 text-3xl font-bold tabular-nums">{formatCurrency(kpis.totalStockValue, currency)}</p>
            <div className="mt-3 flex items-center gap-4 text-xs text-emerald-100 border-t border-white/15 pt-2.5">
              <span>Active Items: <strong className="text-white">{kpis.totalActiveItems}</strong></span>
              <span>Available Units: <strong className="text-white">{kpis.totalAvailableStock}</strong></span>
            </div>
          </Card>
        </Link>

        <Link to="/admin/allocations" className="block">
          <Card className="h-full p-4 animate-card-in stagger-2 hover-lift cursor-pointer">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Assigned &amp; Damaged</span>
              <ArrowLeftRight className="h-4 w-4 text-[#0C7C49]" />
            </div>
            <p className="mt-2 text-2xl font-bold tabular-nums text-foreground">
              {kpis.currentlyIssuedItems} <span className="text-sm font-normal text-rose-500">/ {kpis.damagedItems ?? 0} dmg</span>
            </p>
            <p className="mt-1 text-[11px] text-muted-foreground">{kpis.itemsUnderMaintenance ?? 0} in maintenance · {kpis.totalVendors ?? 0} vendors</p>
          </Card>
        </Link>

        <Link to="/admin/stock" className="block">
          <Card className="h-full p-4 animate-card-in stagger-3 hover-lift cursor-pointer">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Low / Out of Stock</span>
              <AlertTriangle className="h-4 w-4 text-amber-500" />
            </div>
            <p className="mt-2 text-2xl font-bold tabular-nums text-foreground">
              {kpis.lowStockItems} <span className="text-sm font-normal text-rose-500">/ {kpis.outOfStockItems} out</span>
            </p>
            <p className="mt-1 text-[11px] text-muted-foreground">Needs reorder attention</p>
          </Card>
        </Link>

      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-sm font-semibold text-foreground">Stock In vs Stock Out</h3>
              <p className="text-xs text-muted-foreground">Last 6 months</p>
            </div>
            <Layers className="h-4 w-4 text-[#0C7C49]" />
          </div>
          <div className="h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.monthlyStockInOut}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E9E6" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#6B7280' }} axisLine={false} tickLine={false} />
                <YAxis width={36} tick={{ fontSize: 11, fill: '#6B7280' }} axisLine={false} tickLine={false} />
                <Tooltip cursor={{ fill: 'rgba(12, 124, 73, 0.08)' }} contentStyle={{ borderRadius: '12px', border: '1px solid #E5E9E6', boxShadow: '0 4px 16px rgba(0,0,0,0.08)', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="stockIn" name="Stock In" fill="#0C7C49" radius={[10, 10, 10, 10]} maxBarSize={26} />
                <Bar dataKey="stockOut" name="Stock Out" fill="#94B9A6" radius={[10, 10, 10, 10]} maxBarSize={26} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-sm font-semibold text-foreground">Monthly Purchase Expenditure ({currency})</h3>
              <p className="text-xs text-muted-foreground">Accepted Goods Receipts expenditure trend</p>
            </div>
            <TrendingUp className="h-4 w-4 text-[#0C7C49]" />
          </div>
          <div className="h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={charts.monthlyExpenditure}>
                <defs>
                  <linearGradient id="invSpendGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0C7C49" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#0C7C49" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E9E6" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#6B7280' }} axisLine={false} tickLine={false} />
                <YAxis width={36} tick={{ fontSize: 11, fill: '#6B7280' }} axisLine={false} tickLine={false} />
                <Tooltip formatter={(v) => [formatCurrency(v, currency), 'Expenditure']} />
                <Area type="monotone" dataKey="expenditure" stroke="#0C7C49" strokeWidth={2.5} fill="url(#invSpendGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Charts Row 2: Category Distribution + Low Stock */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="p-5 flex flex-col">
          <div>
            <h3 className="text-sm font-semibold text-foreground">Stock by Category</h3>
            <p className="text-xs text-muted-foreground mb-2">Available units</p>
          </div>
          {charts.categoryDistribution.length === 0 ? (
            <p className="text-xs text-muted-foreground py-12 text-center">No categorized stock yet.</p>
          ) : (() => {
            const sorted = [...charts.categoryDistribution].sort((a, b) => b.value - a.value);
            const topCats = sorted.slice(0, 5);
            const otherSum = sorted.slice(5).reduce((s, c) => s + c.value, 0);
            const donutData = otherSum > 0 ? [...topCats, { name: 'Other Categories', value: otherSum }] : topCats;
            return (
              <div className="my-auto grid grid-cols-1 sm:grid-cols-2 items-center gap-3 pt-2">
                <div className="h-[190px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={donutData} dataKey="value" nameKey="name" innerRadius={44} outerRadius={72} paddingAngle={3}>
                        {donutData.map((entry, idx) => (
                          <Cell key={entry.name} fill={GREEN_PALETTE[idx % GREEN_PALETTE.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="space-y-1.5 text-xs">
                  {donutData.map((entry, idx) => (
                    <div key={entry.name} className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 min-w-0">
                        <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: GREEN_PALETTE[idx % GREEN_PALETTE.length] }} />
                        <span className="truncate text-muted-foreground">{entry.name}</span>
                      </span>
                      <span className="font-semibold text-foreground tabular-nums">{entry.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between mb-1">
            <h3 className="text-sm font-semibold text-foreground">Low Stock &amp; Reorder Alerts</h3>
            <Link to="/admin/stock" className="text-xs font-semibold text-[#0C7C49] hover:underline">
              View all →
            </Link>
          </div>
          <p className="text-xs text-muted-foreground mb-2">Items at or below reorder threshold</p>
          {tables.lowStockAlerts.length === 0 ? (
            <p className="text-xs text-muted-foreground py-12 text-center">All items are adequately stocked.</p>
          ) : (
            <div className="space-y-2 mt-3">
              {tables.lowStockAlerts.slice(0, 4).map((item) => (
                <div key={item.id} className="flex items-center justify-between rounded-xl border border-border/60 px-3 py-2 text-xs">
                  <div className="min-w-0 pr-2">
                    <p className="font-semibold truncate">{item.name}</p>
                    <p className="text-[11px] text-muted-foreground">{item.sku}</p>
                  </div>
                  <Badge variant="outline" className={`shrink-0 ${item.alertType === 'OUT_OF_STOCK' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700'}`}>
                    {item.availableQty} left
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
