import fs from 'fs';
import path from 'path';
import { prisma } from '../config/prisma.js';
import { ApiError } from '../utils/ApiError.js';

export const INVOICE_UPLOAD_DIR = path.resolve(process.cwd(), 'uploads', 'invoices');
fs.mkdirSync(INVOICE_UPLOAD_DIR, { recursive: true });

export const ALLOWED_INVOICE_MIMES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/jpg',
  'image/png',
]);

export async function recordInvoiceAttachment({ companyId, entityType, entityId, invoiceStatus, fileMeta, userId }) {
  if (!entityType || !entityId) {
    throw new ApiError(400, 'entityType and entityId are required.');
  }
  const status = invoiceStatus === 'YES' ? 'YES' : 'NO';
  if (status === 'YES' && !fileMeta?.filePath) {
    throw new ApiError(400, 'Invoice file is required when invoice availability is YES.');
  }

  return prisma.invoiceAttachment.upsert({
    where: { entityType_entityId: { entityType, entityId } },
    update: {
      invoiceStatus: status,
      fileName: status === 'YES' ? fileMeta.fileName : null,
      filePath: status === 'YES' ? fileMeta.filePath : null,
      mimeType: status === 'YES' ? fileMeta.mimeType : null,
      fileSize: status === 'YES' ? fileMeta.fileSize : null,
      uploadedById: userId || null,
    },
    create: {
      companyId,
      entityType,
      entityId,
      invoiceStatus: status,
      fileName: status === 'YES' ? fileMeta.fileName : null,
      filePath: status === 'YES' ? fileMeta.filePath : null,
      mimeType: status === 'YES' ? fileMeta.mimeType : null,
      fileSize: status === 'YES' ? fileMeta.fileSize : null,
      uploadedById: userId || null,
    },
  });
}

export async function listInvoices(companyId, { entityType, entityId } = {}) {
  return prisma.invoiceAttachment.findMany({
    where: {
      companyId,
      ...(entityType ? { entityType } : {}),
      ...(entityId ? { entityId } : {}),
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function getInvoiceForDownload(companyId, id) {
  const rec = await prisma.invoiceAttachment.findFirst({ where: { id, companyId } });
  if (!rec || rec.invoiceStatus !== 'YES' || !rec.filePath) {
    throw new ApiError(404, 'Invoice file not found.');
  }
  if (!fs.existsSync(rec.filePath)) {
    throw new ApiError(404, 'Invoice file missing on server.');
  }
  return rec;
}
