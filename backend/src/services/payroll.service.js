import { prisma } from '../config/prisma.js';
import { ApiError } from '../utils/ApiError.js';
import { countWorkingDaysInMonth, getMonthRange } from '../utils/date.js';
import { logActivity } from './activity.service.js';
import { createNotification } from './notification.service.js';

export function computeSalaryMetrics(structure) {
  const basicSalary = Number(structure.basicSalary || 0);
  const hra = Number(structure.hra || 0);
  const transportAllowance = Number(structure.transportAllowance || 0);
  const medicalAllowance = Number(structure.medicalAllowance || 0);
  const specialAllowance = Number(structure.specialAllowance || 0);
  const bonus = Number(structure.bonus || 0);

  const totalAllowances = hra + transportAllowance + medicalAllowance + specialAllowance + bonus;
  const grossSalary = basicSalary + totalAllowances;

  const pfDeduction = Number(structure.pfDeduction || 0);
  const taxDeduction = Number(structure.taxDeduction || 0);
  const professionalTax = Number(structure.professionalTax || 0);
  const otherDeductions = Number(structure.otherDeductions || 0);

  const totalDeductions = pfDeduction + taxDeduction + professionalTax + otherDeductions;
  const netSalary = Math.max(0, grossSalary - totalDeductions);

  return {
    basicSalary,
    totalAllowances,
    grossSalary,
    totalDeductions,
    netSalary,
    breakdown: {
      earnings: {
        basicSalary,
        hra,
        transportAllowance,
        medicalAllowance,
        specialAllowance,
        bonus,
      },
      deductions: {
        pfDeduction,
        taxDeduction,
        professionalTax,
        otherDeductions,
      },
      currency: structure.currency || 'USD',
    },
  };
}

export async function listSalaryStructures({ companyId = null, search = '' } = {}) {
  const where =
    companyId || search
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
      : {};

  const items = await prisma.salaryStructure.findMany({
    where,
    include: {
      employee: {
        select: {
          id: true,
          employeeCode: true,
          firstName: true,
          lastName: true,
          designation: true,
          status: true,
          department: { select: { name: true } },
        },
      },
    },
    orderBy: { updatedAt: 'desc' },
  });

  return items.map((s) => ({
    ...s,
    computed: computeSalaryMetrics(s),
  }));
}

export async function upsertSalaryStructure(data, actor) {
  const emp = await prisma.employee.findUnique({ where: { id: data.employeeId } });
  if (!emp) {
    throw new ApiError(404, 'Employee not found.');
  }

  const payload = {
    basicSalary: data.basicSalary,
    hra: data.hra ?? 0,
    transportAllowance: data.transportAllowance ?? 0,
    medicalAllowance: data.medicalAllowance ?? 0,
    specialAllowance: data.specialAllowance ?? 0,
    bonus: data.bonus ?? 0,
    pfDeduction: data.pfDeduction ?? 0,
    taxDeduction: data.taxDeduction ?? 0,
    professionalTax: data.professionalTax ?? 0,
    otherDeductions: data.otherDeductions ?? 0,
    currency: data.currency || 'USD',
    effectiveFrom: data.effectiveFrom ? new Date(data.effectiveFrom) : new Date(),
    bankName: data.bankName || null,
    bankAccountNumber: data.bankAccountNumber || null,
    taxId: data.taxId || null,
  };

  const structure = await prisma.salaryStructure.upsert({
    where: { employeeId: data.employeeId },
    update: payload,
    create: {
      employeeId: data.employeeId,
      ...payload,
    },
    include: {
      employee: {
        select: { id: true, firstName: true, lastName: true, employeeCode: true },
      },
    },
  });

  await logActivity({
    userId: actor.id,
    actorName: actor.employee ? `${actor.employee.firstName} ${actor.employee.lastName}` : actor.email,
    action: 'SALARY_STRUCTURE_UPDATED',
    entityType: 'PAYROLL',
    entityId: structure.id,
    details: `Updated salary structure for ${emp.firstName} ${emp.lastName} (${emp.employeeCode})`,
  });

  return { ...structure, computed: computeSalaryMetrics(structure) };
}

export async function generateMonthlyPayroll({ month, year, employeeId = null, status = 'PROCESSED' }, actor, companyId = null) {
  const { start, end } = getMonthRange(month, year);
  const workingDays = countWorkingDaysInMonth(month, year);

  const employees = await prisma.employee.findMany({
    where: {
      ...(companyId ? { companyId } : {}),
      ...(employeeId ? { id: employeeId } : { status: { in: ['ACTIVE', 'ON_LEAVE'] } }),
      salaryStructure: { isNot: null },
    },
    include: {
      salaryStructure: true,
      attendance: {
        where: { date: { gte: start, lte: end } },
      },
      leaves: {
        where: {
          status: 'APPROVED',
          startDate: { lte: end },
          endDate: { gte: start },
        },
        include: { leaveType: true },
      },
    },
  });

  if (!employees.length) {
    throw new ApiError(400, 'No eligible employees with salary structures found for payroll generation.');
  }

  const createdOrUpdated = [];

  for (const emp of employees) {
    const metrics = computeSalaryMetrics(emp.salaryStructure);
    const presentDays = emp.attendance.reduce((sum, a) => {
      if (a.status === 'PRESENT' || a.status === 'LATE') return sum + 1;
      if (a.status === 'HALF_DAY') return sum + 0.5;
      return sum;
    }, 0);
    const leaveDays = emp.leaves.reduce((sum, l) => sum + l.totalDays, 0);
    const unpaidLeaveDays = emp.leaves
      .filter((l) => !l.leaveType.isPaid)
      .reduce((sum, l) => sum + l.totalDays, 0);

    const unpaidDeduction =
      unpaidLeaveDays > 0 && workingDays > 0
        ? Math.round((metrics.grossSalary / workingDays) * unpaidLeaveDays)
        : 0;

    const totalDeductions = metrics.totalDeductions + unpaidDeduction;
    const netSalary = Math.max(0, metrics.grossSalary - totalDeductions);
    const effectivePresent = presentDays > 0 ? presentDays : Math.max(0, workingDays - leaveDays);

    const record = await prisma.payroll.upsert({
      where: {
        employeeId_month_year: {
          employeeId: emp.id,
          month,
          year,
        },
      },
      update: {
        payPeriodStart: start,
        payPeriodEnd: new Date(Date.UTC(year, month, 0)),
        workingDays,
        presentDays: effectivePresent,
        leaveDays,
        basicSalary: metrics.basicSalary,
        totalAllowances: metrics.totalAllowances,
        grossSalary: metrics.grossSalary,
        totalDeductions,
        netSalary,
        breakdown: {
          ...metrics.breakdown,
          deductions: {
            ...metrics.breakdown.deductions,
            unpaidLeaveDeduction: unpaidDeduction,
          },
        },
        status,
        paymentDate: status === 'PAID' ? new Date() : null,
        generatedById: actor.id,
      },
      create: {
        employeeId: emp.id,
        month,
        year,
        payPeriodStart: start,
        payPeriodEnd: new Date(Date.UTC(year, month, 0)),
        workingDays,
        presentDays: effectivePresent,
        leaveDays,
        basicSalary: metrics.basicSalary,
        totalAllowances: metrics.totalAllowances,
        grossSalary: metrics.grossSalary,
        totalDeductions,
        netSalary,
        breakdown: {
          ...metrics.breakdown,
          deductions: {
            ...metrics.breakdown.deductions,
            unpaidLeaveDeduction: unpaidDeduction,
          },
        },
        status,
        paymentDate: status === 'PAID' ? new Date() : null,
        generatedById: actor.id,
      },
      include: {
        employee: {
          select: { id: true, firstName: true, lastName: true, employeeCode: true, userId: true },
        },
      },
    });

    createdOrUpdated.push(record);

    if (status === 'PAID' || status === 'PROCESSED') {
      const monthLabel = start.toLocaleString('en-US', { month: 'long', timeZone: 'UTC' });
      await createNotification({
        userId: emp.userId,
        title: `Payslip Ready — ${monthLabel} ${year}`,
        message: `Your salary slip for ${monthLabel} ${year} (Net: $${netSalary.toLocaleString()}) is now available.`,
        type: 'PAYROLL',
        link: '/portal/payroll',
      });
    }
  }

  await logActivity({
    userId: actor.id,
    actorName: actor.employee ? `${actor.employee.firstName} ${actor.employee.lastName}` : actor.email,
    action: 'PAYROLL_GENERATED',
    entityType: 'PAYROLL',
    details: `Generated payroll for ${month}/${year} (${createdOrUpdated.length} employee(s))`,
  });

  return createdOrUpdated;
}

export async function listPayrollRecords({
  companyId = null,
  month = '',
  year = '',
  status = '',
  employeeId = '',
  search = '',
  page = 1,
  limit = 20,
}) {
  const where = {
    ...(month ? { month: Number.parseInt(month, 10) } : {}),
    ...(year ? { year: Number.parseInt(year, 10) } : {}),
    ...(status ? { status } : {}),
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

  const [items, total, aggregate] = await Promise.all([
    prisma.payroll.findMany({
      where,
      skip,
      take: limit,
      orderBy: [{ year: 'desc' }, { month: 'desc' }, { createdAt: 'desc' }],
      include: {
        employee: {
          select: {
            id: true,
            employeeCode: true,
            firstName: true,
            lastName: true,
            designation: true,
            avatarUrl: true,
            department: { select: { name: true } },
            salaryStructure: { select: { bankName: true, bankAccountNumber: true, currency: true } },
          },
        },
      },
    }),
    prisma.payroll.count({ where }),
    prisma.payroll.aggregate({
      where,
      _sum: {
        grossSalary: true,
        totalDeductions: true,
        netSalary: true,
      },
    }),
  ]);

  return {
    items,
    summary: {
      totalGross: aggregate._sum.grossSalary || 0,
      totalDeductions: aggregate._sum.totalDeductions || 0,
      totalNet: aggregate._sum.netSalary || 0,
    },
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function updatePayrollStatus(id, { status, paymentRef = null, notes = null }, actor) {
  const existing = await prisma.payroll.findUnique({
    where: { id },
    include: { employee: true },
  });
  if (!existing) {
    throw new ApiError(404, 'Payroll record not found.');
  }

  const updated = await prisma.payroll.update({
    where: { id },
    data: {
      status,
      paymentRef: paymentRef ?? existing.paymentRef,
      notes: notes ?? existing.notes,
      paymentDate: status === 'PAID' ? new Date() : existing.paymentDate,
    },
    include: {
      employee: {
        select: { id: true, firstName: true, lastName: true, employeeCode: true, userId: true },
      },
    },
  });

  if (status === 'PAID') {
    await createNotification({
      userId: existing.employee.userId,
      title: 'Salary Disbursed',
      message: `Your salary for ${existing.month}/${existing.year} ($${existing.netSalary.toLocaleString()}) has been marked as Paid.`,
      type: 'PAYROLL',
      link: '/portal/payroll',
    });
  }

  await logActivity({
    userId: actor.id,
    actorName: actor.employee ? `${actor.employee.firstName} ${actor.employee.lastName}` : actor.email,
    action: 'PAYROLL_STATUS_UPDATED',
    entityType: 'PAYROLL',
    entityId: id,
    details: `Marked ${existing.employee.firstName} ${existing.employee.lastName} (${existing.month}/${existing.year}) payroll as ${status}`,
  });

  return updated;
}

export async function getPayrollById(id) {
  const record = await prisma.payroll.findUnique({
    where: { id },
    include: {
      employee: {
        include: {
          department: true,
          salaryStructure: true,
        },
      },
    },
  });
  if (!record) {
    throw new ApiError(404, 'Payroll record not found.');
  }
  return record;
}

export async function getMyPayrollOverview(employeeId) {
  const [salaryStructure, payslips] = await Promise.all([
    prisma.salaryStructure.findUnique({ where: { employeeId } }),
    prisma.payroll.findMany({
      where: { employeeId },
      orderBy: [{ year: 'desc' }, { month: 'desc' }],
    }),
  ]);

  return {
    salaryStructure: salaryStructure
      ? { ...salaryStructure, computed: computeSalaryMetrics(salaryStructure) }
      : null,
    payslips,
  };
}
