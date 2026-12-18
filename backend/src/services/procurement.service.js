import { prisma } from '../config/prisma.js';
import { ApiError } from '../utils/ApiError.js';

const num = (v) => Number(v || 0);

async function nextSeq(prefix, modelName, companyId) {
  const fieldMap = {
    purchaseRequisition: 'prNo',
    purchaseOrder: 'poNo',
    goodsReceipt: 'grnNo',
    purchaseReturn: 'returnNo',
  };
  const field = fieldMap[modelName];
  if (field) {
    const rows = await prisma[modelName].findMany({
      where: { companyId },
      select: { [field]: true },
    });
    let max = 0;
    for (const r of rows) {
      const m = /(\d+)$/.exec(r[field] || '');
      if (m) max = Math.max(max, Number(m[1]));
    }
    return `${prefix}-${String(max + 1).padStart(4, '0')}`;
  }
  const count = await prisma[modelName].count({ where: { companyId } });
  return `${prefix}-${String(count + 1).padStart(4, '0')}`;
}

// ============================================================================
// PURCHASE REQUISITIONS & PURCHASE ORDERS
// ============================================================================

export async function listRequisitions(companyId) {
  return prisma.purchaseRequisition.findMany({
    where: { companyId },
    orderBy: { createdAt: 'desc' },
    include: {
      requestedBy: { select: { email: true } },
      approvedBy: { select: { email: true } },
      department: true,
      project: true,
    },
  });
}

export async function createRequisition(companyId, userId, data) {
  if (!data.purpose?.trim() || !Array.isArray(data.items) || data.items.length === 0) {
    throw new ApiError(400, 'Purpose and requisition items are required.');
  }
  const prNo = await nextSeq('PR', 'purchaseRequisition', companyId);
  return prisma.purchaseRequisition.create({
    data: {
      companyId,
      prNo,
      requestedById: userId,
      departmentId: data.departmentId || null,
      projectId: data.projectId || null,
      purpose: data.purpose.trim(),
      items: data.items,
      remarks: data.remarks || null,
      status: 'PENDING_APPROVAL',
    },
  });
}

export async function reviewRequisition(companyId, userId, id, status) {
  const existing = await prisma.purchaseRequisition.findFirst({ where: { id, companyId } });
  if (!existing) throw new ApiError(404, 'Purchase requisition not found.');
  return prisma.purchaseRequisition.update({
    where: { id },
    data: {
      status,
      approvedById: userId,
      approvedAt: new Date(),
    },
  });
}

export async function listPurchaseOrders(companyId, filters = {}) {
  return prisma.purchaseOrder.findMany({
    where: {
      companyId,
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.supplierId ? { supplierId: filters.supplierId } : {}),
    },
    orderBy: { orderDate: 'desc' },
    include: {
      supplier: true,
      location: true,
      orderedBy: { select: { email: true } },
      approvedBy: { select: { email: true } },
      lines: { include: { item: { include: { unit: true } } } },
      goodsReceipts: { select: { id: true, grnNo: true, receiptDate: true, totalAcceptedAmount: true } },
    },
  });
}

export async function createPurchaseOrder(companyId, userId, data) {
  if (!data.supplierId || !data.locationId || !Array.isArray(data.lines) || data.lines.length === 0) {
    throw new ApiError(400, 'Supplier, store location, and at least one PO line are required.');
  }

  const poNo = await nextSeq('PO', 'purchaseOrder', companyId);
  let subtotal = 0;
  let gstTotal = 0;

  const lineCreates = data.lines.map((l) => {
    const qty = Number(l.orderedQty);
    const price = Number(l.unitPrice || 0);
    const discount = Number(l.discount || 0);
    const gstRate = Number(l.gstRate ?? 18);
    const base = Math.max(0, qty * price - discount);
    const gstAmount = (base * gstRate) / 100;
    const lineTotal = base + gstAmount;
    subtotal += base;
    gstTotal += gstAmount;
    return {
      itemId: l.itemId,
      orderedQty: qty,
      unitPrice: price,
      discount,
      gstRate,
      gstAmount: Number(gstAmount.toFixed(2)),
      lineTotal: Number(lineTotal.toFixed(2)),
    };
  });

  const additionalCharges = Number(data.additionalCharges || 0);
  const totalAmount = subtotal + gstTotal + additionalCharges;

  // Ordering does NOT increase available stock until Goods Receipt (GRN).
  return prisma.purchaseOrder.create({
    data: {
      companyId,
      poNo,
      requisitionId: data.requisitionId || null,
      supplierId: data.supplierId,
      locationId: data.locationId,
      expectedDate: data.expectedDate ? new Date(data.expectedDate) : null,
      status: data.status || 'ORDERED',
      requestedByName: data.requestedByName || null,
      orderedById: userId,
      approvedById: data.approvedById || userId,
      subtotal: Number(subtotal.toFixed(2)),
      gstTotal: Number(gstTotal.toFixed(2)),
      additionalCharges: Number(additionalCharges.toFixed(2)),
      totalAmount: Number(totalAmount.toFixed(2)),
      remarks: data.remarks || null,
      lines: { create: lineCreates },
    },
    include: {
      supplier: true,
      location: true,
      lines: { include: { item: true } },
    },
  });
}

// ============================================================================
// GOODS RECEIPT NOTES (GRN) — ONLY ACCEPTED QUANTITIES INCREASE STOCK
// ============================================================================

export async function listGoodsReceipts(companyId) {
  return prisma.goodsReceipt.findMany({
    where: { companyId },
    orderBy: { receiptDate: 'desc' },
    include: {
      supplier: true,
      location: true,
      purchaseOrder: { select: { poNo: true } },
      receivedBy: { select: { email: true } },
      verifiedBy: { select: { email: true } },
      lines: { include: { item: { include: { unit: true, category: true } } } },
    },
  });
}

export async function createGoodsReceipt(companyId, userId, data) {
  if (!data.supplierId || !data.locationId || !data.deliveredBy?.trim() || !Array.isArray(data.lines) || data.lines.length === 0) {
    throw new ApiError(400, 'Supplier, store location, deliveredBy person, and at least one item line are required.');
  }

  const grnNo = await nextSeq('GRN', 'goodsReceipt', companyId);

  return prisma.$transaction(async (tx) => {
    let totalAcceptedAmount = 0;
    const grnLineCreates = [];

    for (const l of data.lines) {
      const receivedQty = Number(l.receivedQty || 0);
      const acceptedQty = Number(l.acceptedQty || 0);
      const rejectedQty = Number(l.rejectedQty || 0);
      if (!l.itemId || receivedQty <= 0 || acceptedQty < 0 || rejectedQty < 0) {
        throw new ApiError(400, 'Valid item and non-negative received/accepted/rejected quantities are required.');
      }

      const unitPrice = Number(l.unitPrice || 0);
      const gstRate = Number(l.gstRate ?? 18);
      const taxable = acceptedQty * unitPrice;
      const gstAmount = (taxable * gstRate) / 100;
      const finalAmount = taxable + gstAmount;
      totalAcceptedAmount += finalAmount;

      grnLineCreates.push({
        poLineId: l.poLineId || null,
        itemId: l.itemId,
        orderedQty: Number(l.orderedQty || receivedQty),
        receivedQty,
        acceptedQty,
        rejectedQty,
        unitPrice,
        gstRate,
        gstAmount: Number(gstAmount.toFixed(2)),
        finalAmount: Number(finalAmount.toFixed(2)),
        condition: rejectedQty > 0 && acceptedQty === 0 ? 'REJECTED' : 'ACCEPTED',
      });

      // ONLY acceptedQty increases available stock!
      if (acceptedQty > 0) {
        const bal = await tx.stockBalance.upsert({
          where: { itemId_locationId: { itemId: l.itemId, locationId: data.locationId } },
          update: { availableQty: { increment: acceptedQty } },
          create: {
            companyId,
            itemId: l.itemId,
            locationId: data.locationId,
            availableQty: acceptedQty,
          },
        });

        await tx.stockMovement.create({
          data: {
            companyId,
            itemId: l.itemId,
            locationId: data.locationId,
            movementType: 'PURCHASE_RECEIPT',
            quantity: acceptedQty,
            unitCost: unitPrice,
            balanceAfter: bal.availableQty,
            referenceType: 'GOODS_RECEIPT',
            referenceNumber: grnNo,
            performedById: userId,
            remarks: `GRN ${grnNo} accepted receipt (Invoice: ${data.invoiceNumber || 'N/A'})`,
          },
        });
      }

      if (l.poLineId) {
        await tx.purchaseOrderLine.update({
          where: { id: l.poLineId },
          data: {
            receivedQty: { increment: acceptedQty },
            rejectedQty: { increment: rejectedQty },
          },
        });
      }
    }

    const grn = await tx.goodsReceipt.create({
      data: {
        companyId,
        grnNo,
        poId: data.poId || null,
        supplierId: data.supplierId,
        locationId: data.locationId,
        invoiceNumber: data.invoiceNumber || null,
        invoiceDate: data.invoiceDate ? new Date(data.invoiceDate) : null,
        challanNumber: data.challanNumber || null,
        invoiceUrl: data.invoiceUrl || null,
        requestedByName: data.requestedByName || null,
        purchasedByName: data.purchasedByName || null,
        deliveredBy: data.deliveredBy.trim(),
        receivedById: userId,
        verifiedById: data.verifiedById || userId,
        totalAcceptedAmount: Number(totalAcceptedAmount.toFixed(2)),
        paymentStatus: data.paymentStatus || 'PAID',
        paymentMethod: data.paymentMethod || 'Bank Transfer',
        paidAmount: data.paidAmount !== undefined ? Number(data.paidAmount) : Number(totalAcceptedAmount.toFixed(2)),
        remarks: data.remarks || null,
        lines: { create: grnLineCreates },
      },
      include: {
        supplier: true,
        location: true,
        lines: { include: { item: true } },
      },
    });

    if (data.poId) {
      const po = await tx.purchaseOrder.findUnique({
        where: { id: data.poId },
        include: { lines: true },
      });
      if (po) {
        const allReceived = po.lines.every((pl) => num(pl.receivedQty) >= num(pl.orderedQty));
        await tx.purchaseOrder.update({
          where: { id: po.id },
          data: { status: allReceived ? 'RECEIVED' : 'PARTIALLY_RECEIVED' },
        });
      }
    }

    return grn;
  });
}

// ============================================================================
// PURCHASE RETURNS & EXPENDITURE ANALYTICS
// ============================================================================

export async function listPurchaseReturns(companyId) {
  return prisma.purchaseReturn.findMany({
    where: { companyId },
    orderBy: { returnDate: 'desc' },
    include: {
      supplier: true,
      location: true,
      item: { include: { unit: true } },
      processedBy: { select: { email: true } },
    },
  });
}

export async function createPurchaseReturn(companyId, userId, data) {
  const qty = Number(data.quantity || 0);
  const unitPrice = Number(data.unitPrice || 0);
  if (!data.supplierId || !data.locationId || !data.itemId || qty <= 0 || !data.reason?.trim()) {
    throw new ApiError(400, 'Supplier, location, item, positive quantity, and reason are required.');
  }

  const returnNo = await nextSeq('PRT', 'purchaseReturn', companyId);

  return prisma.$transaction(async (tx) => {
    const bal = await tx.stockBalance.findUnique({
      where: { itemId_locationId: { itemId: data.itemId, locationId: data.locationId } },
    });
    if (!bal || num(bal.availableQty) < qty) {
      throw new ApiError(400, `Insufficient available stock (${num(bal?.availableQty)}) for supplier return.`);
    }

    const updatedBal = await tx.stockBalance.update({
      where: { id: bal.id },
      data: { availableQty: { decrement: qty } },
    });

    const prt = await tx.purchaseReturn.create({
      data: {
        companyId,
        returnNo,
        grnId: data.grnId || null,
        supplierId: data.supplierId,
        locationId: data.locationId,
        itemId: data.itemId,
        quantity: qty,
        unitPrice,
        totalAmount: Number((qty * unitPrice).toFixed(2)),
        reason: data.reason.trim(),
        processedById: userId,
      },
      include: { supplier: true, item: true, location: true },
    });

    await tx.stockMovement.create({
      data: {
        companyId,
        itemId: data.itemId,
        locationId: data.locationId,
        movementType: 'PURCHASE_RETURN',
        quantity: qty,
        unitCost: unitPrice,
        balanceAfter: updatedBal.availableQty,
        referenceType: 'PURCHASE_RETURN',
        referenceId: prt.id,
        referenceNumber: returnNo,
        performedById: userId,
        remarks: data.reason.trim(),
      },
    });

    return prt;
  });
}

export async function getExpenditureAnalytics(companyId) {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const yearStart = new Date(now.getFullYear(), 0, 1);

  const [grns, openPOs] = await Promise.all([
    prisma.goodsReceipt.findMany({
      where: { companyId },
      orderBy: { receiptDate: 'desc' },
      include: {
        supplier: true,
        lines: { include: { item: { include: { category: true } } } },
      },
    }),
    prisma.purchaseOrder.count({
      where: { companyId, status: { in: ['PENDING_APPROVAL', 'APPROVED', 'ORDERED', 'PARTIALLY_RECEIVED'] } },
    }),
  ]);

  let todaySpend = 0;
  let monthSpend = 0;
  let yearSpend = 0;
  let totalSpend = 0;
  const supplierSpendMap = new Map();
  const categorySpendMap = new Map();

  for (const g of grns) {
    const amt = num(g.totalAcceptedAmount);
    const dt = new Date(g.receiptDate);
    totalSpend += amt;
    if (dt >= yearStart) yearSpend += amt;
    if (dt >= monthStart) monthSpend += amt;
    if (dt >= todayStart) todaySpend += amt;

    const sName = g.supplier?.name || 'Unknown Supplier';
    supplierSpendMap.set(sName, (supplierSpendMap.get(sName) || 0) + amt);

    for (const line of g.lines) {
      const cName = line.item?.category?.name || 'Uncategorized';
      categorySpendMap.set(cName, (categorySpendMap.get(cName) || 0) + num(line.finalAmount));
    }
  }

  return {
    summary: {
      todaySpend: Number(todaySpend.toFixed(2)),
      monthSpend: Number(monthSpend.toFixed(2)),
      yearSpend: Number(yearSpend.toFixed(2)),
      totalSpend: Number(totalSpend.toFixed(2)),
      pendingPurchaseOrders: openPOs,
      totalReceipts: grns.length,
    },
    bySupplier: Array.from(supplierSpendMap.entries()).map(([name, amount]) => ({
      name,
      amount: Number(amount.toFixed(2)),
    })),
    byCategory: Array.from(categorySpendMap.entries()).map(([name, amount]) => ({
      name,
      amount: Number(amount.toFixed(2)),
    })),
    recentReceipts: grns.slice(0, 20),
  };
}

export async function updateGoodsReceiptPayment(companyId, id, data) {
  const existing = await prisma.goodsReceipt.findFirst({ where: { id, companyId } });
  if (!existing) throw new ApiError(404, 'Goods receipt not found.');
  return prisma.goodsReceipt.update({
    where: { id },
    data: {
      ...(data.paymentStatus !== undefined ? { paymentStatus: data.paymentStatus } : {}),
      ...(data.paidAmount !== undefined ? { paidAmount: Number(data.paidAmount) } : {}),
    },
  });
}


export async function deleteGoodsReceipt(companyId, id) {
  const existing = await prisma.goodsReceipt.findFirst({ where: { id, companyId } });
  if (!existing) throw new ApiError(404, 'Goods receipt not found.');
  await prisma.$transaction(async (tx) => {
    await tx.goodsReceiptLine.deleteMany({ where: { grnId: id } });
    await tx.goodsReceipt.delete({ where: { id } });
  });
  return { deleted: true, id };
}
