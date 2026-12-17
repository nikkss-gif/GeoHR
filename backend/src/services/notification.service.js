import { prisma } from '../config/prisma.js';

export async function createNotification({ userId, title, message, type = 'SYSTEM', link = null, metadata = null }) {
  return prisma.notification.create({
    data: {
      userId,
      title,
      message,
      type,
      link,
      metadata,
    },
  });
}

export async function notifyAdmins({ title, message, type = 'SYSTEM', link = null, metadata = null }) {
  const admins = await prisma.user.findMany({
    where: { role: 'ADMIN', isActive: true },
    select: { id: true },
  });

  if (!admins.length) return [];

  return prisma.notification.createMany({
    data: admins.map((admin) => ({
      userId: admin.id,
      title,
      message,
      type,
      link,
      metadata,
    })),
  });
}

export async function broadcastAnnouncement({ title, message, link = null }) {
  const users = await prisma.user.findMany({
    where: { isActive: true },
    select: { id: true },
  });

  if (!users.length) return [];

  return prisma.notification.createMany({
    data: users.map((user) => ({
      userId: user.id,
      title,
      message,
      type: 'ANNOUNCEMENT',
      link,
    })),
  });
}

const INVENTORY_NOTIFICATION_FILTER = {
  AND: [
    {
      NOT: {
        type: {
          in: ['LEAVE', 'PAYROLL', 'ATTENDANCE', 'DOCUMENT'],
        },
      },
    },
    { NOT: { title: { contains: 'Leave', mode: 'insensitive' } } },
    { NOT: { title: { contains: 'Payroll', mode: 'insensitive' } } },
    { NOT: { title: { contains: 'Attendance', mode: 'insensitive' } } },
  ],
};

export async function listUserNotifications(userId, { unreadOnly = false, limit = 30 } = {}) {
  const baseWhere = {
    userId,
    ...INVENTORY_NOTIFICATION_FILTER,
  };

  const [items, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where: {
        ...baseWhere,
        ...(unreadOnly ? { isRead: false } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
    }),
    prisma.notification.count({
      where: { ...baseWhere, isRead: false },
    }),
  ]);

  return { items, unreadCount };
}

export async function markNotificationRead(userId, id) {
  const existing = await prisma.notification.findFirst({ where: { id, userId } });
  if (!existing) return null;
  return prisma.notification.update({
    where: { id },
    data: { isRead: true },
  });
}

export async function markAllNotificationsRead(userId) {
  return prisma.notification.updateMany({
    where: { userId, isRead: false, ...INVENTORY_NOTIFICATION_FILTER },
    data: { isRead: true },
  });
}
