import bcrypt from 'bcrypt';
import { prisma } from '../config/prisma.js';
import { ApiError } from '../utils/ApiError.js';
import { generateNextEmployeeCode } from '../utils/employeeCode.js';
import { logActivity } from './activity.service.js';
import { createNotification } from './notification.service.js';

function cleanOptional(val) {
  return val === '' || val === undefined ? null : val;
}

export async function listEmployees({
  companyId = null,
  search = '',
  departmentId = '',
  status = '',
  employmentType = '',
  page = 1,
  limit = 10,
}) {
  const skip = (page - 1) * limit;
  const where = {
    ...(companyId ? { companyId } : {}),
    ...(departmentId ? { departmentId } : {}),
    ...(status ? { status } : {}),
    ...(employmentType ? { employmentType } : {}),
    ...(search
      ? {
          OR: [
            { firstName: { contains: search, mode: 'insensitive' } },
            { lastName: { contains: search, mode: 'insensitive' } },
            { email: { contains: search, mode: 'insensitive' } },
            { employeeCode: { contains: search, mode: 'insensitive' } },
            { designation: { contains: search, mode: 'insensitive' } },
          ],
        }
      : {}),
  };

  const [items, total] = await Promise.all([
    prisma.employee.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { id: true, email: true, role: true, isActive: true, lastLoginAt: true } },
        department: { select: { id: true, name: true, code: true } },
        manager: { select: { id: true, firstName: true, lastName: true, employeeCode: true } },
        salaryStructure: { select: { basicSalary: true, currency: true } },
      },
    }),
    prisma.employee.count({ where }),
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

export async function getEmployeeById(id) {
  const employee = await prisma.employee.findUnique({
    where: { id },
    include: {
      user: { select: { id: true, email: true, role: true, isActive: true, lastLoginAt: true } },
      department: true,
      manager: { select: { id: true, firstName: true, lastName: true, designation: true, employeeCode: true } },
      subordinates: { select: { id: true, firstName: true, lastName: true, designation: true, employeeCode: true } },
      salaryStructure: true,
      documents: { orderBy: { createdAt: 'desc' }, take: 10 },
      leaves: {
        include: { leaveType: { select: { name: true, color: true } } },
        orderBy: { createdAt: 'desc' },
        take: 10,
      },
    },
  });

  if (!employee) {
    throw new ApiError(404, 'Employee not found.');
  }
  return employee;
}

export async function createEmployee(data, actor, companyId = null) {
  const existingUser = await prisma.user.findUnique({ where: { email: data.email } });
  if (existingUser) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  const rawPassword = data.password || 'Welcome@123';
  const passwordHash = await bcrypt.hash(rawPassword, 12);

  const result = await prisma.$transaction(async (tx) => {
    const employeeCode = await generateNextEmployeeCode(tx);

    const user = await tx.user.create({
      data: {
        email: data.email,
        passwordHash,
        role: data.role || 'EMPLOYEE',
        systemRole: data.role === 'ADMIN' ? 'HR_ADMIN' : 'EMPLOYEE',
        companyId,
        isActive: data.status !== 'INACTIVE' && data.status !== 'TERMINATED',
      },
    });

    const employee = await tx.employee.create({
      data: {
        companyId,
        employeeCode,
        userId: user.id,
        departmentId: cleanOptional(data.departmentId),
        managerId: cleanOptional(data.managerId),
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email,
        phone: cleanOptional(data.phone),
        personalEmail: cleanOptional(data.personalEmail),
        dateOfBirth: data.dateOfBirth ? new Date(data.dateOfBirth) : null,
        gender: cleanOptional(data.gender),
        maritalStatus: cleanOptional(data.maritalStatus),
        designation: data.designation,
        employmentType: data.employmentType || 'FULL_TIME',
        status: data.status || 'ACTIVE',
        joiningDate: new Date(data.joiningDate),
        workLocation: cleanOptional(data.workLocation),
        address: cleanOptional(data.address),
        city: cleanOptional(data.city),
        state: cleanOptional(data.state),
        country: cleanOptional(data.country),
        postalCode: cleanOptional(data.postalCode),
        emergencyContactName: cleanOptional(data.emergencyContactName),
        emergencyContactPhone: cleanOptional(data.emergencyContactPhone),
        emergencyContactRelation: cleanOptional(data.emergencyContactRelation),
      },
      include: {
        department: { select: { id: true, name: true, code: true } },
        user: { select: { id: true, email: true, role: true, isActive: true } },
      },
    });

    if (data.basicSalary !== undefined && data.basicSalary > 0) {
      await tx.salaryStructure.create({
        data: {
          employeeId: employee.id,
          basicSalary: data.basicSalary,
          hra: Math.round(data.basicSalary * 0.25),
          transportAllowance: 250,
          medicalAllowance: 200,
          specialAllowance: Math.round(data.basicSalary * 0.1),
          pfDeduction: Math.round(data.basicSalary * 0.06),
          taxDeduction: Math.round(data.basicSalary * 0.1),
          professionalTax: 50,
        },
      });
    }

    return employee;
  });

  await Promise.all([
    logActivity({
      userId: actor.id,
      actorName: actor.employee ? `${actor.employee.firstName} ${actor.employee.lastName}` : actor.email,
      action: 'EMPLOYEE_CREATED',
      entityType: 'EMPLOYEE',
      entityId: result.id,
      details: `Added employee ${result.firstName} ${result.lastName} (${result.employeeCode})`,
    }),
    createNotification({
      userId: result.userId,
      title: 'Welcome to VeloceHR',
      message: `Your employee profile (${result.employeeCode}) has been created. Please review your profile details.`,
      type: 'SYSTEM',
      link: '/portal/profile',
    }),
  ]);

  return result;
}

export async function updateEmployee(id, data, actor) {
  const existing = await prisma.employee.findUnique({
    where: { id },
    include: { user: true },
  });
  if (!existing) {
    throw new ApiError(404, 'Employee not found.');
  }

  const updated = await prisma.$transaction(async (tx) => {
    if (data.email && data.email !== existing.email) {
      await tx.user.update({
        where: { id: existing.userId },
        data: { email: data.email },
      });
    }

    if (data.role || data.status) {
      const userUpdate = {};
      if (data.role) userUpdate.role = data.role;
      if (data.status) {
        userUpdate.isActive = data.status === 'ACTIVE' || data.status === 'ON_LEAVE';
      }
      await tx.user.update({
        where: { id: existing.userId },
        data: userUpdate,
      });
    }

    return tx.employee.update({
      where: { id },
      data: {
        ...(data.firstName !== undefined ? { firstName: data.firstName } : {}),
        ...(data.lastName !== undefined ? { lastName: data.lastName } : {}),
        ...(data.email !== undefined ? { email: data.email } : {}),
        ...(data.departmentId !== undefined ? { departmentId: cleanOptional(data.departmentId) } : {}),
        ...(data.managerId !== undefined ? { managerId: cleanOptional(data.managerId) } : {}),
        ...(data.designation !== undefined ? { designation: data.designation } : {}),
        ...(data.employmentType !== undefined ? { employmentType: data.employmentType } : {}),
        ...(data.status !== undefined ? { status: data.status } : {}),
        ...(data.joiningDate !== undefined ? { joiningDate: new Date(data.joiningDate) } : {}),
        ...(data.phone !== undefined ? { phone: cleanOptional(data.phone) } : {}),
        ...(data.personalEmail !== undefined ? { personalEmail: cleanOptional(data.personalEmail) } : {}),
        ...(data.dateOfBirth !== undefined
          ? { dateOfBirth: data.dateOfBirth ? new Date(data.dateOfBirth) : null }
          : {}),
        ...(data.gender !== undefined ? { gender: cleanOptional(data.gender) } : {}),
        ...(data.maritalStatus !== undefined ? { maritalStatus: cleanOptional(data.maritalStatus) } : {}),
        ...(data.workLocation !== undefined ? { workLocation: cleanOptional(data.workLocation) } : {}),
        ...(data.address !== undefined ? { address: cleanOptional(data.address) } : {}),
        ...(data.city !== undefined ? { city: cleanOptional(data.city) } : {}),
        ...(data.state !== undefined ? { state: cleanOptional(data.state) } : {}),
        ...(data.country !== undefined ? { country: cleanOptional(data.country) } : {}),
        ...(data.postalCode !== undefined ? { postalCode: cleanOptional(data.postalCode) } : {}),
        ...(data.emergencyContactName !== undefined
          ? { emergencyContactName: cleanOptional(data.emergencyContactName) }
          : {}),
        ...(data.emergencyContactPhone !== undefined
          ? { emergencyContactPhone: cleanOptional(data.emergencyContactPhone) }
          : {}),
        ...(data.emergencyContactRelation !== undefined
          ? { emergencyContactRelation: cleanOptional(data.emergencyContactRelation) }
          : {}),
      },
      include: {
        department: { select: { id: true, name: true, code: true } },
        user: { select: { id: true, email: true, role: true, isActive: true } },
      },
    });
  });

  await logActivity({
    userId: actor.id,
    actorName: actor.employee ? `${actor.employee.firstName} ${actor.employee.lastName}` : actor.email,
    action: 'EMPLOYEE_UPDATED',
    entityType: 'EMPLOYEE',
    entityId: id,
    details: `Updated profile for ${updated.firstName} ${updated.lastName} (${updated.employeeCode})`,
  });

  return updated;
}

export async function deactivateOrDeleteEmployee(id, mode = 'deactivate', actor) {
  const existing = await prisma.employee.findUnique({ where: { id } });
  if (!existing) {
    throw new ApiError(404, 'Employee not found.');
  }

  if (existing.userId === actor.id) {
    throw new ApiError(400, 'You cannot deactivate or delete your own active account.');
  }

  const actorName = actor.employee ? `${actor.employee.firstName} ${actor.employee.lastName}` : actor.email;

  if (mode === 'delete') {
    await prisma.user.delete({ where: { id: existing.userId } });
    await logActivity({
      userId: actor.id,
      actorName,
      action: 'EMPLOYEE_DELETED',
      entityType: 'EMPLOYEE',
      entityId: id,
      details: `Permanently removed ${existing.firstName} ${existing.lastName} (${existing.employeeCode})`,
    });
    return { message: 'Employee permanently deleted.' };
  }

  await prisma.$transaction([
    prisma.employee.update({
      where: { id },
      data: { status: 'INACTIVE' },
    }),
    prisma.user.update({
      where: { id: existing.userId },
      data: { isActive: false },
    }),
  ]);

  await logActivity({
    userId: actor.id,
    actorName,
    action: 'EMPLOYEE_DEACTIVATED',
    entityType: 'EMPLOYEE',
    entityId: id,
    details: `Deactivated ${existing.firstName} ${existing.lastName} (${existing.employeeCode})`,
  });

  return { message: 'Employee deactivated successfully.' };
}

export async function updateMyProfile(userId, data) {
  const employee = await prisma.employee.findUnique({ where: { userId } });
  if (!employee) {
    throw new ApiError(404, 'Employee profile not found.');
  }

  const updated = await prisma.employee.update({
    where: { id: employee.id },
    data: {
      ...(data.phone !== undefined ? { phone: cleanOptional(data.phone) } : {}),
      ...(data.personalEmail !== undefined ? { personalEmail: cleanOptional(data.personalEmail) } : {}),
      ...(data.dateOfBirth !== undefined
        ? { dateOfBirth: data.dateOfBirth ? new Date(data.dateOfBirth) : null }
        : {}),
      ...(data.gender !== undefined ? { gender: cleanOptional(data.gender) } : {}),
      ...(data.maritalStatus !== undefined ? { maritalStatus: cleanOptional(data.maritalStatus) } : {}),
      ...(data.address !== undefined ? { address: cleanOptional(data.address) } : {}),
      ...(data.city !== undefined ? { city: cleanOptional(data.city) } : {}),
      ...(data.state !== undefined ? { state: cleanOptional(data.state) } : {}),
      ...(data.country !== undefined ? { country: cleanOptional(data.country) } : {}),
      ...(data.postalCode !== undefined ? { postalCode: cleanOptional(data.postalCode) } : {}),
      ...(data.emergencyContactName !== undefined
        ? { emergencyContactName: cleanOptional(data.emergencyContactName) }
        : {}),
      ...(data.emergencyContactPhone !== undefined
        ? { emergencyContactPhone: cleanOptional(data.emergencyContactPhone) }
        : {}),
      ...(data.emergencyContactRelation !== undefined
        ? { emergencyContactRelation: cleanOptional(data.emergencyContactRelation) }
        : {}),
    },
    include: {
      department: { select: { id: true, name: true, code: true } },
      manager: { select: { id: true, firstName: true, lastName: true, designation: true } },
    },
  });

  await logActivity({
    userId,
    actorName: `${updated.firstName} ${updated.lastName}`,
    action: 'PROFILE_UPDATED',
    entityType: 'EMPLOYEE',
    entityId: updated.id,
    details: `${updated.firstName} ${updated.lastName} updated personal profile`,
  });

  return updated;
}

export async function updateAvatar(employeeId, avatarUrl) {
  return prisma.employee.update({
    where: { id: employeeId },
    data: { avatarUrl },
    select: { id: true, avatarUrl: true },
  });
}

export async function getDesignationsSummary(companyId = null) {
  const rows = await prisma.employee.groupBy({
    where: companyId ? { companyId } : {},
    by: ['designation'],
    _count: { id: true },
    orderBy: { _count: { id: 'desc' } },
  });
  return rows.map((r) => ({ designation: r.designation, count: r._count.id }));
}
