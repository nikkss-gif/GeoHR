import { prisma } from '../config/prisma.js';
import { toCsv } from '../utils/csv.js';
import { formatIsoDate, getMonthRange } from '../utils/date.js';

export async function getReportData({ companyId = null, type = 'employees', month, year, departmentId = '' }) {
  const now = new Date();
  const targetMonth = month ? Number.parseInt(month, 10) : now.getUTCMonth() + 1;
  const targetYear = year ? Number.parseInt(year, 10) : now.getUTCFullYear();
  const { start, end } = getMonthRange(targetMonth, targetYear);

  if (type === 'employees') {
    const rows = await prisma.employee.findMany({
      where: {
        ...(companyId ? { companyId } : {}),
        ...(departmentId ? { departmentId } : {}),
      },
      include: {
        department: { select: { name: true } },
        salaryStructure: { select: { basicSalary: true, currency: true } },
      },
      orderBy: { employeeCode: 'asc' },
    });

    return rows.map((e) => ({
      employeeCode: e.employeeCode,
      name: `${e.firstName} ${e.lastName}`,
      email: e.email,
      department: e.department?.name || 'Unassigned',
      designation: e.designation,
      employmentType: e.employmentType,
      status: e.status,
      joiningDate: formatIsoDate(e.joiningDate),
      workLocation: e.workLocation || '-',
      basicSalary: e.salaryStructure?.basicSalary ?? 0,
    }));
  }

  if (type === 'attendance') {
    const rows = await prisma.attendance.findMany({
      where: {
        date: { gte: start, lte: end },
        ...(companyId || departmentId ? { employee: { ...(companyId ? { companyId } : {}), ...(departmentId ? { departmentId } : {}) } } : {}),
      },
      include: {
        employee: {
          select: {
            employeeCode: true,
            firstName: true,
            lastName: true,
            department: { select: { name: true } },
          },
        },
      },
      orderBy: [{ date: 'desc' }],
    });

    return rows.map((r) => ({
      date: formatIsoDate(r.date),
      employeeCode: r.employee.employeeCode,
      employeeName: `${r.employee.firstName} ${r.employee.lastName}`,
      department: r.employee.department?.name || 'Unassigned',
      status: r.status,
      checkIn: r.checkIn ? new Date(r.checkIn).toISOString() : '-',
      checkOut: r.checkOut ? new Date(r.checkOut).toISOString() : '-',
      workHours: r.workHours ?? 0,
      lateMinutes: r.lateMinutes ?? 0,
    }));
  }

  if (type === 'leaves') {
    const rows = await prisma.leave.findMany({
      where: {
        startDate: { lte: end },
        endDate: { gte: start },
        ...(companyId || departmentId ? { employee: { ...(companyId ? { companyId } : {}), ...(departmentId ? { departmentId } : {}) } } : {}),
      },
      include: {
        leaveType: { select: { name: true } },
        employee: {
          select: {
            employeeCode: true,
            firstName: true,
            lastName: true,
            department: { select: { name: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return rows.map((l) => ({
      employeeCode: l.employee.employeeCode,
      employeeName: `${l.employee.firstName} ${l.employee.lastName}`,
      department: l.employee.department?.name || 'Unassigned',
      leaveType: l.leaveType.name,
      startDate: formatIsoDate(l.startDate),
      endDate: formatIsoDate(l.endDate),
      totalDays: l.totalDays,
      status: l.status,
      reason: l.reason,
    }));
  }

  if (type === 'payroll') {
    const rows = await prisma.payroll.findMany({
      where: {
        month: targetMonth,
        year: targetYear,
        ...(companyId || departmentId ? { employee: { ...(companyId ? { companyId } : {}), ...(departmentId ? { departmentId } : {}) } } : {}),
      },
      include: {
        employee: {
          select: {
            employeeCode: true,
            firstName: true,
            lastName: true,
            designation: true,
            department: { select: { name: true } },
          },
        },
      },
      orderBy: { employee: { employeeCode: 'asc' } },
    });

    return rows.map((p) => ({
      employeeCode: p.employee.employeeCode,
      employeeName: `${p.employee.firstName} ${p.employee.lastName}`,
      department: p.employee.department?.name || 'Unassigned',
      period: `${p.month}/${p.year}`,
      workingDays: p.workingDays,
      presentDays: p.presentDays,
      basicSalary: p.basicSalary,
      totalAllowances: p.totalAllowances,
      grossSalary: p.grossSalary,
      totalDeductions: p.totalDeductions,
      netSalary: p.netSalary,
      status: p.status,
    }));
  }

  return [];
}

export async function exportReportCsv(params) {
  const rows = await getReportData(params);
  if (!rows.length) {
    return 'No data available for the selected filters\r\n';
  }

  const keys = Object.keys(rows[0]);
  const headers = keys.map((key) => ({
    key,
    label: key
      .replace(/([A-Z])/g, ' $1')
      .replace(/^./, (c) => c.toUpperCase())
      .trim(),
  }));

  return toCsv(headers, rows);
}
