import { prisma } from '../config/prisma.js';
import { ApiError } from '../utils/ApiError.js';
import { countWorkingDaysInRange, toUtcDateOnly } from '../utils/date.js';
import { logActivity } from './activity.service.js';
import { createNotification, notifyAdmins } from './notification.service.js';

export async function listLeaveTypes(includeInactive = false) {
  return prisma.leaveType.findMany({
    where: includeInactive ? {} : { isActive: true },
    orderBy: { name: 'asc' },
  });
}

export async function createLeaveType(data) {
  return prisma.leaveType.create({ data });
}

export async function updateLeaveType(id, data) {
  return prisma.leaveType.update({ where: { id }, data });
}

export async function getEmployeeLeaveBalances(employeeId, year = new Date().getUTCFullYear()) {
  const yearStart = new Date(Date.UTC(year, 0, 1));
  const yearEnd = new Date(Date.UTC(year, 11, 31, 23, 59, 59, 999));

  const [leaveTypes, leaves] = await Promise.all([
    prisma.leaveType.findMany({ where: { isActive: true }, orderBy: { name: 'asc' } }),
    prisma.leave.findMany({
      where: {
        employeeId,
        startDate: { gte: yearStart, lte: yearEnd },
        status: { in: ['APPROVED', 'PENDING'] },
      },
    }),
  ]);

  return leaveTypes.map((lt) => {
    const typeLeaves = leaves.filter((l) => l.leaveTypeId === lt.id);
    const used = typeLeaves
      .filter((l) => l.status === 'APPROVED')
      .reduce((sum, l) => sum + l.totalDays, 0);
    const pending = typeLeaves
      .filter((l) => l.status === 'PENDING')
      .reduce((sum, l) => sum + l.totalDays, 0);
    const remaining = Math.max(0, lt.defaultDaysPerYear - used);

    return {
      leaveTypeId: lt.id,
      name: lt.name,
      code: lt.code,
      color: lt.color,
      isPaid: lt.isPaid,
      allocated: lt.defaultDaysPerYear,
      used,
      pending,
      remaining,
    };
  });
}

export async function applyLeave(user, data) {
  if (!user.employee) {
    throw new ApiError(400, 'Employee profile is required to apply for leave.');
  }

  const startDate = toUtcDateOnly(data.startDate);
  const endDate = toUtcDateOnly(data.endDate);

  if (endDate < startDate) {
    throw new ApiError(400, 'End date cannot be earlier than start date.');
  }

  const leaveType = await prisma.leaveType.findUnique({ where: { id: data.leaveTypeId } });
  if (!leaveType || !leaveType.isActive) {
    throw new ApiError(404, 'Selected leave type is unavailable.');
  }

  let totalDays = countWorkingDaysInRange(startDate, endDate, true);
  if (totalDays === 0) {
    totalDays = Math.max(1, Math.round((endDate - startDate) / (1000 * 60 * 60 * 24)) + 1);
  }
  if (data.isHalfDay) {
    if (startDate.getTime() !== endDate.getTime()) {
      throw new ApiError(400, 'Half-day leave can only be applied for a single day.');
    }
    totalDays = 0.5;
  }

  const overlapping = await prisma.leave.findFirst({
    where: {
      employeeId: user.employee.id,
      status: { in: ['PENDING', 'APPROVED'] },
      startDate: { lte: endDate },
      endDate: { gte: startDate },
    },
  });

  if (overlapping) {
    throw new ApiError(409, 'You already have a pending or approved leave overlapping these dates.');
  }

  if (leaveType.isPaid) {
    const balances = await getEmployeeLeaveBalances(user.employee.id, startDate.getUTCFullYear());
    const balance = balances.find((b) => b.leaveTypeId === leaveType.id);
    if (balance && totalDays > balance.remaining - balance.pending) {
      throw new ApiError(
        400,
        `Insufficient ${leaveType.name} balance. Remaining available: ${Math.max(0, balance.remaining - balance.pending)} day(s).`
      );
    }
  }

  const leave = await prisma.leave.create({
    data: {
      employeeId: user.employee.id,
      leaveTypeId: data.leaveTypeId,
      startDate,
      endDate,
      totalDays,
      isHalfDay: Boolean(data.isHalfDay),
      reason: data.reason,
      status: 'PENDING',
    },
    include: {
      leaveType: true,
    },
  });

  const empName = `${user.employee.firstName} ${user.employee.lastName}`;
  await Promise.all([
    notifyAdmins({
      title: 'New Leave Application',
      message: `${empName} requested ${totalDays} day(s) of ${leaveType.name}.`,
      type: 'LEAVE',
      link: '/admin/leaves',
    }),
    logActivity({
      userId: user.id,
      actorName: empName,
      action: 'LEAVE_APPLIED',
      entityType: 'LEAVE',
      entityId: leave.id,
      details: `${empName} applied for ${totalDays} day(s) of ${leaveType.name}`,
    }),
  ]);

  return leave;
}

export async function listLeaves({
  companyId = null,
  status = '',
  leaveTypeId = '',
  employeeId = '',
  search = '',
  page = 1,
  limit = 15,
}) {
  const where = {
    ...(status ? { status } : {}),
    ...(leaveTypeId ? { leaveTypeId } : {}),
    ...(employeeId ? { employeeId } : {}),
    ...(companyId || search
      ? {
          employee: {
            ...(companyId ? { companyId } : {}),
            ...(search
              ? {
                  OR: [
                    { firstName: { contains: search, mode: 'insensitive' } },
                    { lastName: { contains: search, mode: 'insensitive' } },
                    { employeeCode: { contains: search, mode: 'insensitive' } },
                  ],
                }
              : {}),
          },
        }
      : {}),
  };

  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    prisma.leave.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        leaveType: true,
        employee: {
          select: {
            id: true,
            employeeCode: true,
            firstName: true,
            lastName: true,
            designation: true,
            avatarUrl: true,
            department: { select: { name: true } },
          },
        },
        reviewedBy: {
          select: { id: true, firstName: true, lastName: true },
        },
      },
    }),
    prisma.leave.count({ where }),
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

export async function reviewLeave(id, { status, reviewComment = null }, actor) {
  const existing = await prisma.leave.findUnique({
    where: { id },
    include: {
      employee: { include: { user: true } },
      leaveType: true,
    },
  });

  if (!existing) {
    throw new ApiError(404, 'Leave application not found.');
  }

  if (existing.status !== 'PENDING') {
    throw new ApiError(400, `This leave request has already been ${existing.status.toLowerCase()}.`);
  }

  const updated = await prisma.leave.update({
    where: { id },
    data: {
      status,
      reviewComment,
      reviewedById: actor.employee?.id || null,
      reviewedAt: new Date(),
    },
    include: {
      leaveType: true,
      employee: {
        select: { id: true, firstName: true, lastName: true, employeeCode: true, userId: true },
      },
      reviewedBy: { select: { id: true, firstName: true, lastName: true } },
    },
  });

  const actorName = actor.employee ? `${actor.employee.firstName} ${actor.employee.lastName}` : actor.email;
  const empName = `${existing.employee.firstName} ${existing.employee.lastName}`;

  await Promise.all([
    createNotification({
      userId: existing.employee.userId,
      title: `Leave Request ${status === 'APPROVED' ? 'Approved' : 'Rejected'}`,
      message: `Your ${existing.leaveType.name} request (${existing.totalDays} day(s)) has been ${status.toLowerCase()}${reviewComment ? `: "${reviewComment}"` : '.'}`,
      type: 'LEAVE',
      link: '/portal/leaves',
    }),
    logActivity({
      userId: actor.id,
      actorName,
      action: `LEAVE_${status}`,
      entityType: 'LEAVE',
      entityId: id,
      details: `${actorName} ${status.toLowerCase()} ${empName}'s ${existing.leaveType.name} request`,
    }),
  ]);

  return updated;
}

export async function cancelMyLeave(id, user) {
  if (!user.employee) {
    throw new ApiError(400, 'Employee profile required.');
  }
  const existing = await prisma.leave.findUnique({ where: { id } });
  if (!existing || existing.employeeId !== user.employee.id) {
    throw new ApiError(404, 'Leave application not found.');
  }
  if (existing.status !== 'PENDING') {
    throw new ApiError(400, 'Only pending leave applications can be cancelled.');
  }

  return prisma.leave.update({
    where: { id },
    data: { status: 'CANCELLED' },
  });
}

export async function getLeaveCalendar({ companyId = null, month, year }) {
  const now = new Date();
  const targetMonth = month ? Number.parseInt(month, 10) : now.getUTCMonth() + 1;
  const targetYear = year ? Number.parseInt(year, 10) : now.getUTCFullYear();
  const start = new Date(Date.UTC(targetYear, targetMonth - 1, 1));
  const end = new Date(Date.UTC(targetYear, targetMonth, 0, 23, 59, 59, 999));

  const [leaves, holidays] = await Promise.all([
    prisma.leave.findMany({
      where: {
        status: 'APPROVED',
        startDate: { lte: end },
        endDate: { gte: start },
        ...(companyId ? { employee: { companyId } } : {}),
      },
      include: {
        leaveType: true,
        employee: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            employeeCode: true,
            department: { select: { name: true } },
          },
        },
      },
      orderBy: { startDate: 'asc' },
    }),
    prisma.holiday.findMany({
      where: { date: { gte: start, lte: end } },
      orderBy: { date: 'asc' },
    }),
  ]);

  return { month: targetMonth, year: targetYear, leaves, holidays };
}
