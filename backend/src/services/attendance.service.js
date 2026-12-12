import { prisma } from '../config/prisma.js';
import { ApiError } from '../utils/ApiError.js';
import { getMonthRange, toUtcDateOnly } from '../utils/date.js';
import { logActivity } from './activity.service.js';

function parseStartTimeMinutes(workStartTime = '09:00') {
  const [h, m] = workStartTime.split(':').map((v) => Number.parseInt(v, 10));
  return (Number.isNaN(h) ? 9 : h) * 60 + (Number.isNaN(m) ? 0 : m);
}

export async function checkIn(user, { location = 'Office / Remote', notes = null } = {}) {
  if (!user.employee) {
    throw new ApiError(400, 'Employee profile is required to check in.');
  }

  const now = new Date();
  const today = toUtcDateOnly(now);

  const existing = await prisma.attendance.findUnique({
    where: {
      employeeId_date: {
        employeeId: user.employee.id,
        date: today,
      },
    },
  });

  if (existing?.checkIn) {
    throw new ApiError(400, 'You have already checked in today.');
  }

  const settings = await prisma.companySetting.findUnique({ where: { id: 'default' } });
  const startMinutes = parseStartTimeMinutes(settings?.workStartTime || '09:00');
  const grace = settings?.lateGraceMinutes ?? 15;
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const lateMinutes = Math.max(0, currentMinutes - startMinutes);
  const isLate = lateMinutes > grace;
  const status = isLate ? 'LATE' : 'PRESENT';

  const record = await prisma.attendance.upsert({
    where: {
      employeeId_date: {
        employeeId: user.employee.id,
        date: today,
      },
    },
    update: {
      checkIn: now,
      status,
      isLate,
      lateMinutes: isLate ? lateMinutes : 0,
      location,
      notes,
    },
    create: {
      employeeId: user.employee.id,
      date: today,
      checkIn: now,
      status,
      isLate,
      lateMinutes: isLate ? lateMinutes : 0,
      location,
      notes,
    },
  });

  await logActivity({
    userId: user.id,
    actorName: `${user.employee.firstName} ${user.employee.lastName}`,
    action: 'ATTENDANCE_CHECKIN',
    entityType: 'ATTENDANCE',
    entityId: record.id,
    details: `${user.employee.firstName} ${user.employee.lastName} checked in (${status})`,
  });

  return record;
}

export async function checkOut(user, { notes = null } = {}) {
  if (!user.employee) {
    throw new ApiError(400, 'Employee profile is required to check out.');
  }

  const now = new Date();
  const today = toUtcDateOnly(now);

  const existing = await prisma.attendance.findUnique({
    where: {
      employeeId_date: {
        employeeId: user.employee.id,
        date: today,
      },
    },
  });

  if (!existing || !existing.checkIn) {
    throw new ApiError(400, 'Please check in before checking out.');
  }

  if (existing.checkOut) {
    throw new ApiError(400, 'You have already checked out today.');
  }

  const diffMs = Math.max(0, now.getTime() - new Date(existing.checkIn).getTime());
  const workHours = Number((diffMs / (1000 * 60 * 60)).toFixed(2));

  let nextStatus = existing.status;
  if (workHours > 0 && workHours < 4) {
    nextStatus = 'HALF_DAY';
  }

  const updated = await prisma.attendance.update({
    where: { id: existing.id },
    data: {
      checkOut: now,
      workHours,
      status: nextStatus,
      ...(notes ? { notes } : {}),
    },
  });

  await logActivity({
    userId: user.id,
    actorName: `${user.employee.firstName} ${user.employee.lastName}`,
    action: 'ATTENDANCE_CHECKOUT',
    entityType: 'ATTENDANCE',
    entityId: updated.id,
    details: `${user.employee.firstName} ${user.employee.lastName} checked out (${workHours}h)`,
  });

  return updated;
}

export async function getMyAttendance(employeeId, { month, year }) {
  const now = new Date();
  const targetMonth = month ? Number.parseInt(month, 10) : now.getUTCMonth() + 1;
  const targetYear = year ? Number.parseInt(year, 10) : now.getUTCFullYear();
  const { start, end } = getMonthRange(targetMonth, targetYear);
  const today = toUtcDateOnly(now);

  const [records, todayRecord] = await Promise.all([
    prisma.attendance.findMany({
      where: {
        employeeId,
        date: { gte: start, lte: end },
      },
      orderBy: { date: 'desc' },
    }),
    prisma.attendance.findUnique({
      where: { employeeId_date: { employeeId, date: today } },
    }),
  ]);

  const summary = {
    present: records.filter((r) => r.status === 'PRESENT').length,
    late: records.filter((r) => r.status === 'LATE' || r.isLate).length,
    halfDay: records.filter((r) => r.status === 'HALF_DAY').length,
    absent: records.filter((r) => r.status === 'ABSENT').length,
    onLeave: records.filter((r) => r.status === 'ON_LEAVE').length,
    totalHours: Number(records.reduce((sum, r) => sum + (r.workHours || 0), 0).toFixed(2)),
  };

  return {
    month: targetMonth,
    year: targetYear,
    todayRecord,
    summary,
    records,
  };
}

export async function listAttendance({
  companyId = null,
  date = '',
  month = '',
  year = '',
  employeeId = '',
  departmentId = '',
  status = '',
  search = '',
  page = 1,
  limit = 20,
}) {
  const where = {};

  if (date) {
    where.date = toUtcDateOnly(date);
  } else if (month && year) {
    const { start, end } = getMonthRange(Number.parseInt(month, 10), Number.parseInt(year, 10));
    where.date = { gte: start, lte: end };
  }

  if (employeeId) where.employeeId = employeeId;
  if (status) where.status = status;

  if (companyId || departmentId || search) {
    where.employee = {
      ...(companyId ? { companyId } : {}),
      ...(departmentId ? { departmentId } : {}),
      ...(search
        ? {
            OR: [
              { firstName: { contains: search, mode: 'insensitive' } },
              { lastName: { contains: search, mode: 'insensitive' } },
              { employeeCode: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };
  }

  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    prisma.attendance.findMany({
      where,
      skip,
      take: limit,
      orderBy: [{ date: 'desc' }, { checkIn: 'desc' }],
      include: {
        employee: {
          select: {
            id: true,
            employeeCode: true,
            firstName: true,
            lastName: true,
            designation: true,
            avatarUrl: true,
            department: { select: { id: true, name: true } },
          },
        },
      },
    }),
    prisma.attendance.count({ where }),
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

export async function getMonthlyAttendanceReport({ companyId = null, month, year, departmentId = '' }) {
  const now = new Date();
  const targetMonth = month ? Number.parseInt(month, 10) : now.getUTCMonth() + 1;
  const targetYear = year ? Number.parseInt(year, 10) : now.getUTCFullYear();
  const { start, end } = getMonthRange(targetMonth, targetYear);

  const employees = await prisma.employee.findMany({
    where: {
      ...(companyId ? { companyId } : {}),
      status: { in: ['ACTIVE', 'ON_LEAVE'] },
      ...(departmentId ? { departmentId } : {}),
    },
    orderBy: { firstName: 'asc' },
    include: {
      department: { select: { name: true } },
      attendance: {
        where: { date: { gte: start, lte: end } },
      },
    },
  });

  return employees.map((emp) => {
    const present = emp.attendance.filter((a) => a.status === 'PRESENT').length;
    const late = emp.attendance.filter((a) => a.status === 'LATE' || a.isLate).length;
    const halfDay = emp.attendance.filter((a) => a.status === 'HALF_DAY').length;
    const absent = emp.attendance.filter((a) => a.status === 'ABSENT').length;
    const onLeave = emp.attendance.filter((a) => a.status === 'ON_LEAVE').length;
    const totalHours = Number(emp.attendance.reduce((s, a) => s + (a.workHours || 0), 0).toFixed(1));

    return {
      employeeId: emp.id,
      employeeCode: emp.employeeCode,
      name: `${emp.firstName} ${emp.lastName}`,
      department: emp.department?.name || 'Unassigned',
      designation: emp.designation,
      present,
      late,
      halfDay,
      absent,
      onLeave,
      totalHours,
    };
  });
}

export async function upsertAttendanceRecord(data, actor) {
  const normalizedDate = toUtcDateOnly(data.date);
  const checkInDate = data.checkIn ? new Date(data.checkIn) : null;
  const checkOutDate = data.checkOut ? new Date(data.checkOut) : null;

  let workHours = null;
  if (checkInDate && checkOutDate && checkOutDate > checkInDate) {
    workHours = Number(((checkOutDate - checkInDate) / (1000 * 60 * 60)).toFixed(2));
  }

  const record = await prisma.attendance.upsert({
    where: {
      employeeId_date: {
        employeeId: data.employeeId,
        date: normalizedDate,
      },
    },
    update: {
      checkIn: checkInDate,
      checkOut: checkOutDate,
      status: data.status,
      workHours,
      isLate: data.status === 'LATE',
      notes: data.notes || null,
      location: data.location || null,
    },
    create: {
      employeeId: data.employeeId,
      date: normalizedDate,
      checkIn: checkInDate,
      checkOut: checkOutDate,
      status: data.status,
      workHours,
      isLate: data.status === 'LATE',
      notes: data.notes || null,
      location: data.location || null,
    },
    include: {
      employee: { select: { firstName: true, lastName: true, employeeCode: true } },
    },
  });

  await logActivity({
    userId: actor.id,
    actorName: actor.employee ? `${actor.employee.firstName} ${actor.employee.lastName}` : actor.email,
    action: 'ATTENDANCE_RECORDED',
    entityType: 'ATTENDANCE',
    entityId: record.id,
    details: `Marked ${record.employee.firstName} ${record.employee.lastName} as ${record.status} on ${data.date}`,
  });

  return record;
}
