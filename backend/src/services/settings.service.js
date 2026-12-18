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

export async function listHolidays() {
  return [];
}

export async function createHoliday() {
  return null;
}

export async function deleteHoliday() {
  return null;
}
