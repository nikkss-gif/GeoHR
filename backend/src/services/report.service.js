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
    }));
  }

  if (type === 'attendance' || type === 'leaves' || type === 'payroll') {
    return [];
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
