import { prisma } from '../config/prisma.js';
import { logActivity } from './activity.service.js';

export async function getCompanySettings() {
  let settings = await prisma.companySetting.findUnique({ where: { id: 'default' } });
  if (!settings) {
    settings = await prisma.companySetting.create({ data: { id: 'default' } });
  }
  return settings;
}

export async function updateCompanySettings(data, actor) {
  await getCompanySettings();
  const updated = await prisma.companySetting.update({
    where: { id: 'default' },
    data,
  });

  await logActivity({
    userId: actor.id,
    actorName: actor.employee ? `${actor.employee.firstName} ${actor.employee.lastName}` : actor.email,
    action: 'SETTINGS_UPDATED',
    entityType: 'SETTINGS',
    entityId: 'default',
    details: 'Updated company profile & system preferences',
  });

  return updated;
}

export async function listHolidays(year = null, companyId = null) {
  const where = {
    ...(companyId ? { OR: [{ companyId }, { companyId: null }] } : {}),
    ...(year
      ? {
          date: {
            gte: new Date(Date.UTC(Number(year), 0, 1)),
            lte: new Date(Date.UTC(Number(year), 11, 31, 23, 59, 59)),
          },
        }
      : {}),
  };
  return prisma.holiday.findMany({
    where,
    orderBy: { date: 'asc' },
  });
}

export async function createHoliday(data, actor, companyId = null) {
  const holiday = await prisma.holiday.create({
    data: {
      companyId,
      name: data.name,
      date: new Date(data.date),
      type: data.type || 'PUBLIC',
      description: data.description || null,
      isRecurring: Boolean(data.isRecurring),
    },
  });

  await logActivity({
    userId: actor.id,
    actorName: actor.employee ? `${actor.employee.firstName} ${actor.employee.lastName}` : actor.email,
    action: 'HOLIDAY_CREATED',
    entityType: 'HOLIDAY',
    entityId: holiday.id,
    details: `Added holiday "${holiday.name}"`,
  });

  return holiday;
}

export async function deleteHoliday(id) {
  return prisma.holiday.delete({ where: { id } });
}
