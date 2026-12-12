import { prisma } from '../config/prisma.js';
import { ApiError } from '../utils/ApiError.js';
import { logActivity } from './activity.service.js';

export async function listDepartments(companyId = null) {
  const departments = await prisma.department.findMany({
    where: companyId ? { companyId } : {},
    orderBy: { name: 'asc' },
    include: {
      head: {
        select: { id: true, firstName: true, lastName: true, designation: true, avatarUrl: true, employeeCode: true },
      },
      employees: {
        select: {
          id: true,
          employeeCode: true,
          firstName: true,
          lastName: true,
          designation: true,
          status: true,
          avatarUrl: true,
        },
      },
    },
  });

  return departments.map((dept) => {
    const activeCount = dept.employees.filter((e) => e.status === 'ACTIVE').length;
    const onLeaveCount = dept.employees.filter((e) => e.status === 'ON_LEAVE').length;
    return {
      ...dept,
      stats: {
        totalEmployees: dept.employees.length,
        activeCount,
        onLeaveCount,
      },
    };
  });
}

export async function createDepartment(data, actor, companyId = null) {
  const department = await prisma.department.create({
    data: {
      companyId,
      name: data.name,
      code: data.code,
      description: data.description || null,
      location: data.location || null,
      budget: data.budget ?? null,
      headEmployeeId: data.headEmployeeId || null,
    },
    include: {
      head: { select: { id: true, firstName: true, lastName: true, designation: true } },
    },
  });

  await logActivity({
    userId: actor.id,
    actorName: actor.employee ? `${actor.employee.firstName} ${actor.employee.lastName}` : actor.email,
    action: 'DEPARTMENT_CREATED',
    entityType: 'DEPARTMENT',
    entityId: department.id,
    details: `Created department ${department.name} (${department.code})`,
  });

  return department;
}

export async function updateDepartment(id, data, actor) {
  const existing = await prisma.department.findUnique({ where: { id } });
  if (!existing) {
    throw new ApiError(404, 'Department not found.');
  }

  const updated = await prisma.department.update({
    where: { id },
    data: {
      ...(data.name !== undefined ? { name: data.name } : {}),
      ...(data.code !== undefined ? { code: data.code } : {}),
      ...(data.description !== undefined ? { description: data.description || null } : {}),
      ...(data.location !== undefined ? { location: data.location || null } : {}),
      ...(data.budget !== undefined ? { budget: data.budget } : {}),
      ...(data.headEmployeeId !== undefined ? { headEmployeeId: data.headEmployeeId || null } : {}),
    },
    include: {
      head: { select: { id: true, firstName: true, lastName: true, designation: true } },
    },
  });

  await logActivity({
    userId: actor.id,
    actorName: actor.employee ? `${actor.employee.firstName} ${actor.employee.lastName}` : actor.email,
    action: 'DEPARTMENT_UPDATED',
    entityType: 'DEPARTMENT',
    entityId: id,
    details: `Updated department ${updated.name}`,
  });

  return updated;
}

export async function deleteDepartment(id, actor) {
  const existing = await prisma.department.findUnique({
    where: { id },
    include: { _count: { select: { employees: true } } },
  });
  if (!existing) {
    throw new ApiError(404, 'Department not found.');
  }
  if (existing._count.employees > 0) {
    throw new ApiError(400, 'Reassign or remove employees before deleting this department.');
  }

  await prisma.department.delete({ where: { id } });

  await logActivity({
    userId: actor.id,
    actorName: actor.employee ? `${actor.employee.firstName} ${actor.employee.lastName}` : actor.email,
    action: 'DEPARTMENT_DELETED',
    entityType: 'DEPARTMENT',
    entityId: id,
    details: `Deleted department ${existing.name}`,
  });

  return { message: 'Department deleted successfully.' };
}

export async function assignEmployeesToDepartment(departmentId, employeeIds, actor) {
  const dept = await prisma.department.findUnique({ where: { id: departmentId } });
  if (!dept) {
    throw new ApiError(404, 'Department not found.');
  }

  await prisma.employee.updateMany({
    where: { id: { in: employeeIds } },
    data: { departmentId },
  });

  await logActivity({
    userId: actor.id,
    actorName: actor.employee ? `${actor.employee.firstName} ${actor.employee.lastName}` : actor.email,
    action: 'DEPARTMENT_ASSIGNED',
    entityType: 'DEPARTMENT',
    entityId: departmentId,
    details: `Assigned ${employeeIds.length} employee(s) to ${dept.name}`,
  });

  return { message: `Assigned ${employeeIds.length} employee(s) to ${dept.name}.` };
}
