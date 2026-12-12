import fs from 'fs';
import { prisma } from '../config/prisma.js';
import { ApiError } from '../utils/ApiError.js';
import { logActivity } from './activity.service.js';
import { createNotification } from './notification.service.js';

export async function listDocuments({
  category = '',
  employeeId = '',
  search = '',
  isCompanyWide = undefined,
  page = 1,
  limit = 20,
}) {
  const where = {
    ...(category ? { category } : {}),
    ...(employeeId ? { employeeId } : {}),
    ...(isCompanyWide !== undefined ? { isCompanyWide } : {}),
    ...(search
      ? {
          OR: [
            { title: { contains: search, mode: 'insensitive' } },
            { originalName: { contains: search, mode: 'insensitive' } },
            { description: { contains: search, mode: 'insensitive' } },
          ],
        }
      : {}),
  };

  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    prisma.document.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        employee: {
          select: {
            id: true,
            employeeCode: true,
            firstName: true,
            lastName: true,
            designation: true,
          },
        },
        uploadedBy: {
          select: {
            id: true,
            email: true,
            employee: { select: { firstName: true, lastName: true } },
          },
        },
      },
    }),
    prisma.document.count({ where }),
  ]);

  return {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function listMyDocuments(employeeId) {
  return prisma.document.findMany({
    where: {
      OR: [{ employeeId }, { isCompanyWide: true }],
    },
    orderBy: { createdAt: 'desc' },
    include: {
      uploadedBy: {
        select: {
          email: true,
          employee: { select: { firstName: true, lastName: true } },
        },
      },
    },
  });
}

export async function createDocumentRecord({ file, body, actor }) {
  if (!file) {
    throw new ApiError(400, 'Please attach a file to upload.');
  }

  const isCompanyWide = body.isCompanyWide === true || body.isCompanyWide === 'true' || !body.employeeId;
  const employeeId = body.employeeId && body.employeeId !== 'COMPANY' ? body.employeeId : null;

  let targetEmployee = null;
  if (employeeId) {
    targetEmployee = await prisma.employee.findUnique({ where: { id: employeeId } });
    if (!targetEmployee) {
      throw new ApiError(404, 'Target employee not found.');
    }
  }

  const doc = await prisma.document.create({
    data: {
      employeeId,
      uploadedById: actor.id,
      title: body.title || file.originalname,
      category: body.category || 'OTHER',
      description: body.description || null,
      fileName: file.filename,
      originalName: file.originalname,
      mimeType: file.mimetype,
      fileSize: file.size,
      filePath: file.path,
      isCompanyWide: Boolean(isCompanyWide && !employeeId),
    },
    include: {
      employee: {
        select: { id: true, firstName: true, lastName: true, employeeCode: true },
      },
    },
  });

  if (targetEmployee) {
    await createNotification({
      userId: targetEmployee.userId,
      title: 'New Document Uploaded',
      message: `HR uploaded "${doc.title}" (${doc.category.replace('_', ' ')}) to your profile.`,
      type: 'DOCUMENT',
      link: '/portal/documents',
    });
  }

  await logActivity({
    userId: actor.id,
    actorName: actor.employee ? `${actor.employee.firstName} ${actor.employee.lastName}` : actor.email,
    action: 'DOCUMENT_UPLOADED',
    entityType: 'DOCUMENT',
    entityId: doc.id,
    details: `Uploaded document "${doc.title}" (${doc.category})`,
  });

  return doc;
}

export async function getDocumentForDownload(id, user) {
  const doc = await prisma.document.findUnique({ where: { id } });
  if (!doc) {
    throw new ApiError(404, 'Document not found.');
  }

  if (user.role !== 'ADMIN') {
    const isOwner = doc.employeeId && user.employee && doc.employeeId === user.employee.id;
    if (!isOwner && !doc.isCompanyWide) {
      throw new ApiError(403, 'You do not have access to this document.');
    }
  }

  return doc;
}

export async function deleteDocument(id, actor) {
  const doc = await prisma.document.findUnique({ where: { id } });
  if (!doc) {
    throw new ApiError(404, 'Document not found.');
  }

  await prisma.document.delete({ where: { id } });
  if (doc.filePath && fs.existsSync(doc.filePath)) {
    fs.unlink(doc.filePath, () => {});
  }

  await logActivity({
    userId: actor.id,
    actorName: actor.employee ? `${actor.employee.firstName} ${actor.employee.lastName}` : actor.email,
    action: 'DOCUMENT_DELETED',
    entityType: 'DOCUMENT',
    entityId: id,
    details: `Deleted document "${doc.title}"`,
  });

  return { message: 'Document deleted successfully.' };
}
