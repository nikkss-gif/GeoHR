import { prisma } from '../config/prisma.js';

const num = (v) => Number(v || 0);

export async function generateInventoryReport(companyId, type = 'available_inventory', filters = {}) {
  const now = new Date();

  switch (type) {
    case 'available_inventory':
    case 'item_stock': {
      const items = await prisma.inventoryItem.findMany({
        where: { companyId, isActive: true },
        include: { category: true, unit: true, stockBalances: { include: { location: true } } },
        orderBy: { name: 'asc' },
      });
      return items.map((i) => {
        const available = i.stockBalances.reduce((a, b) => a + num(b.availableQty), 0);
        const issued = i.stockBalances.reduce((a, b) => a + num(b.issuedQty), 0);
        const damaged = i.stockBalances.reduce((a, b) => a + num(b.damagedQty), 0);
        return {
          SKU: i.sku,
          Item: i.name,
          Category: i.category?.name || '-',
          Type: i.itemType,
          Unit: i.unit?.code || 'PCS',
          Available: available,
          Issued: issued,
          Damaged: damaged,
          ReorderLevel: num(i.reorderLevel),
          UnitPrice: num(i.purchasePrice),
          StockValue: Number((available * num(i.purchasePrice)).toFixed(2)),
        };
      });
    }

    case 'low_stock': {
      const items = await prisma.inventoryItem.findMany({
        where: { companyId, isActive: true },
        include: { category: true, unit: true, stockBalances: true },
      });
      return items
        .map((i) => {
          const available = i.stockBalances.reduce((a, b) => a + num(b.availableQty), 0);
          return {
            SKU: i.sku,
            Item: i.name,
            Category: i.category?.name || '-',
            Available: available,
            ReorderLevel: num(i.reorderLevel),
            MinStock: num(i.minStock),
            Status: available <= 0 ? 'OUT_OF_STOCK' : 'LOW_STOCK',
          };
        })
        .filter((r) => r.Available <= r.ReorderLevel);
    }

    case 'stock_ledger': {
      const rows = await prisma.stockMovement.findMany({
        where: { companyId },
        orderBy: { createdAt: 'desc' },
        take: 250,
        include: { item: true, location: true, employee: true, department: true },
      });
      return rows.map((r) => ({
        Date: r.createdAt.toISOString().split('T')[0],
        Reference: r.referenceNumber || '-',
        Type: r.movementType,
        Item: `${r.item.name} (${r.item.sku})`,
        Location: r.location.name,
        Quantity: num(r.quantity),
        BalanceAfter: num(r.balanceAfter),
        Employee: r.employee ? `${r.employee.firstName} ${r.employee.lastName}` : '-',
        Department: r.department?.name || '-',
        Remarks: r.remarks || '-',
      }));
    }

    case 'employee_issued':
    case 'pending_returns':
    case 'overdue_returns': {
      const lines = await prisma.itemIssueLine.findMany({
        where: {
          issue: { companyId },
          ...(type !== 'employee_issued' ? { itemType: 'RETURNABLE' } : {}),
        },
        include: {
          item: true,
          issue: { include: { employee: { include: { department: true } }, project: true } },
        },
        orderBy: { issue: { issueDate: 'desc' } },
      });
      return lines
        .map((l) => {
          const remaining = num(l.issuedQty) - num(l.returnedQty) - num(l.damagedQty) - num(l.lostQty);
          const isOverdue = l.expectedReturnDate && new Date(l.expectedReturnDate) < now && remaining > 0;
          return {
            IssueNo: l.issue.issueNo,
            Employee: `${l.issue.employee.firstName} ${l.issue.employee.lastName}`,
            Code: l.issue.employee.employeeCode,
            Department: l.issue.employee.department?.name || '-',
            Item: l.item.name,
            Type: l.itemType,
            IssuedQty: num(l.issuedQty),
            ReturnedQty: num(l.returnedQty),
            RemainingQty: remaining,
            IssueDate: l.issue.issueDate.toISOString().split('T')[0],
            ExpectedReturn: l.expectedReturnDate ? l.expectedReturnDate.toISOString().split('T')[0] : '-',
            Status: isOverdue ? 'OVERDUE' : l.status,
          };
        })
        .filter((r) => {
          if (type === 'pending_returns') return r.RemainingQty > 0;
          if (type === 'overdue_returns') return r.Status === 'OVERDUE';
          return true;
        });
    }

    case 'return_history': {
      const rows = await prisma.itemReturn.findMany({
        where: { companyId },
        orderBy: { returnDate: 'desc' },
        include: { employee: true, item: true, issue: true },
      });
      return rows.map((r) => ({
        ReturnNo: r.returnNo,
        IssueNo: r.issue.issueNo,
        Employee: `${r.employee.firstName} ${r.employee.lastName}`,
        Item: r.item.name,
        ReturnedQty: num(r.returnQty),
        AcceptedQty: num(r.acceptedQty),
        DamagedQty: num(r.damagedQty),
        MissingQty: num(r.missingQty),
        Condition: r.condition,
        ReturnDate: r.returnDate.toISOString().split('T')[0],
      }));
    }

    case 'department_consumption':
    case 'project_consumption': {
      const movements = await prisma.stockMovement.findMany({
        where: {
          companyId,
          movementType: { in: ['ISSUE_CONSUMABLE', 'ISSUE_RETURNABLE'] },
        },
        include: { department: true, project: true, item: true },
      });
      const map = new Map();
      for (const m of movements) {
        const key = type === 'department_consumption' ? m.department?.name || 'Unassigned' : m.project?.name || 'General Office';
        const cur = map.get(key) || { Name: key, TotalIssuedQty: 0, EstimatedValue: 0, Transactions: 0 };
        cur.TotalIssuedQty += num(m.quantity);
        cur.EstimatedValue += num(m.quantity) * num(m.unitCost || m.item?.purchasePrice);
        cur.Transactions += 1;
        map.set(key, cur);
      }
      return Array.from(map.values()).map((r) => ({
        ...r,
        EstimatedValue: Number(r.EstimatedValue.toFixed(2)),
      }));
    }

    case 'purchase_register':
    case 'monthly_expenditure':
    case 'goods_receipt':
    case 'supplier_history': {
      const grns = await prisma.goodsReceipt.findMany({
        where: { companyId },
        orderBy: { receiptDate: 'desc' },
        include: { supplier: true, purchaseOrder: true, location: true },
      });
      return grns.map((g) => ({
        GRN: g.grnNo,
        PO: g.purchaseOrder?.poNo || '-',
        ReceiptDate: g.receiptDate.toISOString().split('T')[0],
        Supplier: g.supplier.name,
        InvoiceNo: g.invoiceNumber || '-',
        DeliveredBy: g.deliveredBy,
        PurchasedBy: g.purchasedByName || '-',
        Store: g.location.name,
        AcceptedAmount: num(g.totalAcceptedAmount),
      }));
    }

    case 'damaged_lost': {
      const bals = await prisma.stockBalance.findMany({
        where: { companyId, OR: [{ damagedQty: { gt: 0 } }, { missingQty: { gt: 0 } }] },
        include: { item: true, location: true },
      });
      return bals.map((b) => ({
        SKU: b.item.sku,
        Item: b.item.name,
        Location: b.location.name,
        DamagedQty: num(b.damagedQty),
        MissingQty: num(b.missingQty),
      }));
    }

    case 'adjustments': {
      const rows = await prisma.stockAdjustment.findMany({
        where: { companyId },
        orderBy: { createdAt: 'desc' },
        include: { item: true, location: true },
      });
      return rows.map((r) => ({
        AdjustmentNo: r.adjustmentNo,
        Date: r.createdAt.toISOString().split('T')[0],
        Item: r.item.name,
        Location: r.location.name,
        Type: r.adjustmentType,
        Quantity: num(r.quantity),
        Reason: r.reason,
      }));
    }

    case 'physical_variance': {
      const rows = await prisma.stockCount.findMany({
        where: { companyId },
        orderBy: { createdAt: 'desc' },
        include: { item: true, location: true },
      });
      return rows.map((r) => ({
        CountNo: r.countNo,
        Date: r.createdAt.toISOString().split('T')[0],
        Item: r.item.name,
        Location: r.location.name,
        SystemQty: num(r.systemQty),
        CountedQty: num(r.countedQty),
        VarianceQty: num(r.varianceQty),
      }));
    }

    case 'employee_clearance': {
      const rows = await prisma.employeeClearance.findMany({
        where: { companyId },
        orderBy: { createdAt: 'desc' },
        include: { employee: { include: { department: true } } },
      });
      return rows.map((r) => ({
        Employee: `${r.employee.firstName} ${r.employee.lastName}`,
        Code: r.employee.employeeCode,
        Department: r.employee.department?.name || '-',
        Status: r.status,
        Unreturned: r.unreturnedCount,
        Overdue: r.overdueCount,
        Damaged: r.damagedCount,
        Lost: r.lostCount,
        VerifiedAt: r.verifiedAt ? r.verifiedAt.toISOString().split('T')[0] : '-',
      }));
    }

    case 'maintenance_report': {
      const rows = await prisma.maintenanceRecord.findMany({
        where: { companyId },
        orderBy: { reportedAt: 'desc' },
        include: { item: true, location: true },
      });
      return rows.map((r) => ({
        TicketNo: r.ticketNo,
        Item: r.item.name,
        Location: r.location.name,
        Quantity: num(r.quantity),
        Status: r.repairStatus,
        EstimatedCost: num(r.estimatedCost),
        ActualCost: num(r.actualCost),
        Vendor: r.vendorName || '-',
        ReportedAt: r.reportedAt.toISOString().split('T')[0],
      }));
    }

    case 'lost_disposed': {
      const [scrapped, lostLines] = await Promise.all([
        prisma.maintenanceRecord.findMany({
          where: { companyId, repairStatus: { in: ['NOT_REPAIRABLE', 'SCRAPPED'] } },
          include: { item: true, location: true },
        }),
        prisma.itemIssueLine.findMany({
          where: { issue: { companyId }, lostQty: { gt: 0 } },
          include: { item: true, issue: { include: { employee: true } } },
        }),
      ]);
      return [
        ...scrapped.map((s) => ({
          Ref: s.ticketNo,
          Type: s.repairStatus,
          Item: s.item.name,
          Quantity: num(s.quantity),
          HolderOrStore: s.location.name,
          Reason: s.issueDescription,
        })),
        ...lostLines.map((l) => ({
          Ref: l.issue.issueNo,
          Type: 'LOST_IN_CUSTODY',
          Item: l.item.name,
          Quantity: num(l.lostQty),
          HolderOrStore: `${l.issue.employee.firstName} ${l.issue.employee.lastName}`,
          Reason: 'Reported lost during return',
        })),
      ];
    }

    default:
      return [];
  }
}

export function rowsToCsv(rows) {
  if (!rows || rows.length === 0) return '';
  const headers = Object.keys(rows[0]);
  const esc = (val) => {
    const str = val === null || val === undefined ? '' : String(val);
    return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
  };
  return [headers.join(','), ...rows.map((r) => headers.map((h) => esc(r[h])).join(','))].join('\n');
}
