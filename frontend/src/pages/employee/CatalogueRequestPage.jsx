import React, { useEffect, useState } from 'react';
import { Package, Plus, Search, ShoppingBag } from 'lucide-react';
import { departmentApi, inventoryApi, orgApi } from '@/api/services';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { PageHeader } from '@/components/shared/PageHeader';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';

export function CatalogueRequestPage() {
  const { user } = useAuth();
  const { toast } = useToast();

  const [items, setItems] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [projects, setProjects] = useState([]);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [stockFilter, setStockFilter] = useState('');
  const [cart, setCart] = useState([]);

  const [form, setForm] = useState({
    departmentId: user?.employee?.departmentId || '',
    projectId: '',
    requiredDate: '',
    priority: 'NORMAL',
    purpose: '',
  });

  useEffect(() => {
    Promise.all([
      inventoryApi.listItems({ isActive: true }),
      departmentApi.list(),
      orgApi.listProjects(),
    ])
      .then(([it, depts, projs]) => {
        setItems(it || []);
        setDepartments(depts || []);
        setProjects(projs || []);
      })
      .catch(() => {});
  }, []);

  const addToRequest = (item) => {
    setCart((prev) => {
      const existing = prev.find((c) => c.itemId === item.id);
      if (existing) {
        return prev.map((c) => (c.itemId === item.id ? { ...c, requestedQty: Number(c.requestedQty) + 1 } : c));
      }
      return [...prev, { itemId: item.id, name: item.name, sku: item.sku, availableQty: item.availableQty, requestedQty: 1 }];
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (cart.length === 0) {
      toast({ title: 'Select at least one item', variant: 'error' });
      return;
    }
    try {
      await inventoryApi.createRequest({
        ...form,
        departmentId: form.departmentId || null,
        projectId: form.projectId || null,
        items: cart.map((c) => ({ itemId: c.itemId, requestedQty: Number(c.requestedQty) })),
      });
      toast({ title: 'Material request submitted', variant: 'success' });
      setCart([]);
      setForm((f) => ({ ...f, purpose: '' }));
    } catch (err) {
      toast({ title: 'Submission failed', description: err.message, variant: 'error' });
    }
  };

  const categoryOptions = Array.from(new Set(items.map((i) => i.category?.name).filter(Boolean))).sort();
  const filtered = items.filter((i) => {
    const q = search.trim().toLowerCase();
    const matchesQ = !q || i.name.toLowerCase().includes(q) || i.sku.toLowerCase().includes(q);
    const matchesCat = !categoryFilter || i.category?.name === categoryFilter;
    const matchesType = !typeFilter || i.itemType === typeFilter;
    const matchesStock = !stockFilter || (stockFilter === 'IN_STOCK' ? Number(i.availableQty) > 0 : Number(i.availableQty) <= 0);
    return matchesQ && matchesCat && matchesType && matchesStock;
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Internal Catalogue"
        title="Browse Catalogue & Request Material"
        description="Check live office stock availability and submit an internal material request."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search items..." className="pl-10" />
            </div>
            <Select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="w-full sm:w-44">
              <option value="">All Categories</option>
              {categoryOptions.map((c) => <option key={c} value={c}>{c}</option>)}
            </Select>
            <Select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="w-full sm:w-40">
              <option value="">All Types</option>
              <option value="CONSUMABLE">Consumable</option>
              <option value="RETURNABLE">Returnable</option>
            </Select>
            <Select value={stockFilter} onChange={(e) => setStockFilter(e.target.value)} className="w-full sm:w-36">
              <option value="">All Stock</option>
              <option value="IN_STOCK">In Stock Only</option>
              <option value="OUT_OF_STOCK">Out of Stock</option>
            </Select>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {filtered.map((item) => (
              <Card key={item.id} className="p-4 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] text-muted-foreground">{item.sku}</span>
                    <Badge variant="outline" className={item.itemType === 'RETURNABLE' ? 'bg-[#EBF5F0] text-[#0C7C49]' : ''}>{item.itemType}</Badge>
                  </div>
                  <h3 className="mt-1.5 text-sm font-semibold text-foreground">{item.name}</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Available: <strong className={item.availableQty > 0 ? 'text-[#0C7C49]' : 'text-rose-600'}>{item.availableQty} {item.unit?.code || 'PCS'}</strong>
                  </p>
                </div>
                <Button size="sm" variant="outline" onClick={() => addToRequest(item)}>
                  <Plus className="h-3.5 w-3.5" />
                  Add to Request
                </Button>
              </Card>
            ))}
          </div>
        </div>

        <Card className="p-5 h-fit space-y-4">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <ShoppingBag className="h-4 w-4 text-[#0C7C49]" />
            Material Request Slip ({cart.length})
          </h3>
          <form onSubmit={handleSubmit} className="space-y-3">
            {cart.length === 0 ? (
              <p className="text-xs text-muted-foreground py-4 text-center">Add items from the catalogue to build your request.</p>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {cart.map((c, idx) => (
                  <div key={c.itemId} className="flex items-center justify-between gap-2 rounded-xl border border-border/60 p-2 text-xs">
                    <span className="truncate font-medium flex-1">{c.name}</span>
                    <Input
                      type="number"
                      min="1"
                      value={c.requestedQty}
                      onChange={(e) => {
                        const n = [...cart];
                        n[idx].requestedQty = e.target.value;
                        setCart(n);
                      }}
                      className="w-20 h-7"
                    />
                  </div>
                ))}
              </div>
            )}
            <div><Label>Department</Label><Select value={form.departmentId} onChange={(e) => setForm({ ...form, departmentId: e.target.value })}><option value="">Select Department</option>{departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</Select></div>
            <div><Label>Project (Optional)</Label><Select value={form.projectId} onChange={(e) => setForm({ ...form, projectId: e.target.value })}><option value="">General Office</option>{projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select></div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div><Label>Required Date</Label><Input type="date" value={form.requiredDate} onChange={(e) => setForm({ ...form, requiredDate: e.target.value })} /></div>
              <div><Label>Priority</Label><Select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}><option value="NORMAL">Normal</option><option value="HIGH">High</option><option value="URGENT">Urgent</option></Select></div>
            </div>
            <div><Label>Business Purpose *</Label><Input value={form.purpose} onChange={(e) => setForm({ ...form, purpose: e.target.value })} placeholder="Why is this material needed?" required /></div>
            <Button type="submit" className="w-full" disabled={cart.length === 0}>Submit Material Request</Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
