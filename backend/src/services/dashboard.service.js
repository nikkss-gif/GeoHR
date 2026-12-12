import { prisma } from '../config/prisma.js';
import { toUtcDateOnly } from '../utils/date.js';
import { getRecentActivities } from './activity.service.js';
import { getEmployeeLeaveBalances } from './leave.service.js';

export async function getAdminDashboardData(companyId = null) {
  const today = toUtcDateOnly(new Date());
  const currentYear = today.getUTCFullYear();
  const currentMonth = today.getUTCMonth();
  const compFilter = companyId ? { companyId } : {};
  const empCompFilter = companyId ? { employee: { companyId } } : {};

  const [
    totalEmployees,
    activeEmployees,
    employeesOnLeave,
    todayAttendance,
    pendingLeavesCount,
    departments,
    allEmployees,
    recentActivities,
    upcomingHolidays,
  ] = await Promise.all([
    prisma.employee.count({ where: compFilter }),
    prisma.employee.count({ where: { ...compFilter, status: 'ACTIVE' } }),
    prisma.employee.count({ where: { ...compFilter, status: 'ON_LEAVE' } }),
    prisma.attendance.findMany({
      where: { date: today, ...empCompFilter },
      select: { status: true, isLate: true },
    }),
    prisma.leave.count({ where: { status: 'PENDING', ...empCompFilter } }),
    prisma.department.findMany({
      where: compFilter,
      include: {
        _count: { select: { employees: true } },
      },
      orderBy: { name: 'asc' },
    }),
    prisma.employee.findMany({
      where: { ...compFilter, status: { in: ['ACTIVE', 'ON_LEAVE'] } },
      select: {
        id: true,
        employeeCode: true,
        firstName: true,
        lastName: true,
        designation: true,
        verificationStatus: true,
        avatarUrl: true,
        dateOfBirth: true,
        joiningDate: true,
        department: { select: { name: true } },
      },
    }),
    getRecentActivities(10, companyId),
    prisma.holiday.findMany({
      where: { date: { gte: today }, ...(companyId ? { OR: [{ companyId }, { companyId: null }] } : {}) },
      orderBy: { date: 'asc' },
      take: 5,
    }),
  ]);

  const presentToday = todayAttendance.filter((a) =>
    ['PRESENT', 'LATE', 'HALF_DAY'].includes(a.status)
  ).length;
  const lateToday = todayAttendance.filter((a) => a.isLate || a.status === 'LATE').length;
  const absentToday = Math.max(0, activeEmployees - presentToday - employeesOnLeave);

  // Monthly attendance trend (last 6 months)
  const monthlyChart = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(Date.UTC(currentYear, currentMonth - i, 1));
    const mStart = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1));
    const mEnd = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0, 23, 59, 59, 999));

    const records = await prisma.attendance.findMany({
      where: { date: { gte: mStart, lte: mEnd }, ...empCompFilter },
      select: { status: true },
    });

    const label = mStart.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' });
    monthlyChart.push({
      month: label,
      present: records.filter((r) => r.status === 'PRESENT').length,
      late: records.filter((r) => r.status === 'LATE').length,
      halfDay: records.filter((r) => r.status === 'HALF_DAY').length,
      absent: records.filter((r) => r.status === 'ABSENT').length,
    });
  }

  // Upcoming birthdays in next 45 days
  const upcomingBirthdays = allEmployees
    .filter((emp) => emp.dateOfBirth)
    .map((emp) => {
      const dob = new Date(emp.dateOfBirth);
      let nextBday = new Date(Date.UTC(currentYear, dob.getUTCMonth(), dob.getUTCDate()));
      if (nextBday < today) {
        nextBday = new Date(Date.UTC(currentYear + 1, dob.getUTCMonth(), dob.getUTCDate()));
      }
      const daysUntil = Math.round((nextBday - today) / (1000 * 60 * 60 * 24));
      return { ...emp, nextBirthday: nextBday, daysUntil };
    })
    .filter((emp) => emp.daysUntil <= 60)
    .sort((a, b) => a.daysUntil - b.daysUntil)
    .slice(0, 5);

  // Recent joinings (only employees with confirmed joining dates)
  const recentJoinings = [...allEmployees]
    .filter((e) => e.joiningDate)
    .sort((a, b) => new Date(b.joiningDate) - new Date(a.joiningDate))
    .slice(0, 5);

  const departmentDistribution = departments.map((dept) => ({
    id: dept.id,
    name: dept.name,
    code: dept.code,
    count: dept._count.employees,
  }));

  // Employee growth over last 6 months (real cumulative headcount by joiningDate)
  const employeeGrowthChart = [];
  for (let i = 5; i >= 0; i--) {
    const mEnd = new Date(Date.UTC(currentYear, currentMonth - i + 1, 0, 23, 59, 59, 999));
    const label = new Date(Date.UTC(currentYear, currentMonth - i, 1)).toLocaleString('en-US', {
      month: 'short',
      timeZone: 'UTC',
    });
    const headcount = await prisma.employee.count({
      where: {
        ...compFilter,
        OR: [{ joiningDate: { lte: mEnd } }, { joiningDate: null }],
        status: { in: ['ACTIVE', 'ON_LEAVE'] },
      },
    });
    employeeGrowthChart.push({ month: label, headcount });
  }

  // Monthly payroll overview (last 6 months from payroll table)
  const monthlyPayrollOverview = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(Date.UTC(currentYear, currentMonth - i, 1));
    const m = d.getUTCMonth() + 1;
    const y = d.getUTCFullYear();
    const label = d.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' });
    const agg = await prisma.payroll.aggregate({
      where: { month: m, year: y, ...empCompFilter },
      _sum: { grossSalary: true, netSalary: true, totalDeductions: true },
    });
    monthlyPayrollOverview.push({
      month: label,
      gross: Math.round(agg._sum.grossSalary || 0),
      net: Math.round(agg._sum.netSalary || 0),
      deductions: Math.round(agg._sum.totalDeductions || 0),
    });
  }

  // Leave distribution by leaveType
  const [leaveTypesAll, groupedLeaves, pendingApprovals] = await Promise.all([
    prisma.leaveType.findMany({ select: { id: true, name: true, color: true } }),
    prisma.leave.groupBy({
      by: ['leaveTypeId'],
      _count: { id: true },
      _sum: { totalDays: true },
    }),
    prisma.leave.findMany({
      where: { status: 'PENDING', ...empCompFilter },
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: {
        leaveType: { select: { name: true, color: true } },
        employee: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            employeeCode: true,
            avatarUrl: true,
            department: { select: { name: true } },
          },
        },
      },
    }),
  ]);

  const leaveDistribution = leaveTypesAll
    .map((lt) => {
      const match = groupedLeaves.find((g) => g.leaveTypeId === lt.id);
      return {
        id: lt.id,
        name: lt.name,
        color: lt.color,
        count: match?._count?.id || 0,
        days: match?._sum?.totalDays || 0,
      };
    })
    .filter((x) => x.count > 0);

  return {
    metrics: {
      totalEmployees,
      activeEmployees,
      presentToday,
      employeesOnLeave,
      lateToday,
      absentToday,
      pendingLeavesCount,
      departmentCount: departments.length,
    },
    attendanceOverview: {
      present: presentToday,
      late: lateToday,
      onLeave: employeesOnLeave,
      absent: absentToday,
    },
    departmentDistribution,
    monthlyAttendanceChart: monthlyChart,
    employeeGrowthChart,
    monthlyPayrollOverview,
    leaveDistribution,
    pendingApprovals,
    upcomingBirthdays,
    recentJoinings,
    recentActivities,
    upcomingHolidays,
  };
}

export async function listActivityLogs({ companyId = null, search = '', entityType = '', action = '', page = 1, limit = 20 }) {
  const where = {
    ...(companyId ? { OR: [{ companyId }, { companyId: null }] } : {}),
    ...(entityType ? { entityType } : {}),
    ...(action ? { action: { contains: action, mode: 'insensitive' } } : {}),
    ...(search
      ? {
          OR: [
            { actorName: { contains: search, mode: 'insensitive' } },
            { details: { contains: search, mode: 'insensitive' } },
            { action: { contains: search, mode: 'insensitive' } },
          ],
        }
      : {}),
  };

  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    prisma.activityLog.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        user: {
          select: {
            email: true,
            role: true,
            employee: { select: { firstName: true, lastName: true, avatarUrl: true, employeeCode: true } },
          },
        },
      },
    }),
    prisma.activityLog.count({ where }),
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

export async function getEmployeeDashboardData(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      employee: {
        include: {
          department: { select: { id: true, name: true, code: true } },
          manager: { select: { id: true, firstName: true, lastName: true, designation: true } },
        },
      },
    },
  });

  if (!user?.employee) {
    return null;
  }

  const empId = user.employee.id;
  const today = toUtcDateOnly(new Date());
  const monthStart = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1));
  const monthEnd = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() + 1, 0, 23, 59, 59, 999));

  const [
    todayRecord,
    monthlyAttendance,
    leaveBalances,
    recentLeaves,
    upcomingHolidays,
    recentNotifications,
    recentActivities,
    latestPayslip,
  ] = await Promise.all([
    prisma.attendance.findUnique({
      where: { employeeId_date: { employeeId: empId, date: today } },
    }),
    prisma.attendance.findMany({
      where: {
        employeeId: empId,
        date: { gte: monthStart, lte: monthEnd },
      },
      orderBy: { date: 'desc' },
    }),
    getEmployeeLeaveBalances(empId),
    prisma.leave.findMany({
      where: { employeeId: empId },
      include: { leaveType: { select: { name: true, color: true } } },
      orderBy: { createdAt: 'desc' },
      take: 4,
    }),
    prisma.holiday.findMany({
      where: { date: { gte: today } },
      orderBy: { date: 'asc' },
      take: 5,
    }),
    prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 5,
    }),
    prisma.activityLog.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 6,
    }),
    prisma.payroll.findFirst({
      where: { employeeId: empId },
      orderBy: [{ year: 'desc' }, { month: 'desc' }],
    }),
  ]);

  const presentDays = monthlyAttendance.filter((a) => ['PRESENT', 'LATE'].includes(a.status)).length;
  const lateDays = monthlyAttendance.filter((a) => a.isLate || a.status === 'LATE').length;
  const halfDays = monthlyAttendance.filter((a) => a.status === 'HALF_DAY').length;
  const totalHours = Number(
    monthlyAttendance.reduce((sum, a) => sum + (a.workHours || 0), 0).toFixed(1)
  );

  const attendanceChart = [...monthlyAttendance]
    .slice(0, 14)
    .reverse()
    .map((a) => ({
      date: new Date(a.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }),
      hours: Number((a.workHours || 0).toFixed(1)),
      status: a.status,
    }));

  return {
    employee: user.employee,
    todayAttendance: todayRecord,
    attendanceSummary: {
      presentDays,
      lateDays,
      halfDays,
      totalHours,
      recordsThisMonth: monthlyAttendance.length,
    },
    attendanceChart,
    leaveBalances,
    recentLeaves,
    upcomingHolidays,
    recentNotifications,
    recentActivities,
    latestPayslip,
  };
}
