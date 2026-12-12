import { prisma } from '../config/prisma.js';

export async function logActivity({
  userId = null,
  actorName = 'System',
  action,
  entityType,
  entityId = null,
  details,
  metadata = null,
  ipAddress = null,
}) {
  try {
    return await prisma.activityLog.create({
      data: {
        userId,
        actorName,
        action,
        entityType,
        entityId,
        details,
        metadata,
        ipAddress,
      },
    });
  } catch (err) {
    console.error('Failed to log activity:', err.message);
    return null;
  }
}

export async function getRecentActivities(limit = 15, companyId = null) {
  return prisma.activityLog.findMany({
    where: companyId ? { OR: [{ companyId }, { companyId: null }] } : {},
    take: limit,
    orderBy: { createdAt: 'desc' },
    include: {
      user: {
        select: {
          email: true,
          role: true,
          employee: {
            select: {
              firstName: true,
              lastName: true,
              avatarUrl: true,
            },
          },
        },
      },
    },
  });
}
