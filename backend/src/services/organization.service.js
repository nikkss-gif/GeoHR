import { prisma } from '../config/prisma.js';
import { ApiError } from '../utils/ApiError.js';

export async function listCompanies() {
  const companies = await prisma.company.findMany({
    where: { slug: 'geoplanet' },
    orderBy: [{ isDefault: 'desc' }, { name: 'asc' }],
    include: {
      _count: {
        select: {
          employees: true,
          departments: true,
          projects: true,
        },
      },
    },
  });
  return companies;
}

export async function updateCompany(id, data) {
  const existing = await prisma.company.findUnique({ where: { id } });
  if (!existing) throw new ApiError(404, 'Company not found.');

  return prisma.company.update({
    where: { id },
    data: {
      ...(data.name !== undefined ? { name: data.name } : {}),
      ...(data.legalName !== undefined ? { legalName: data.legalName } : {}),
      ...(data.overview !== undefined ? { overview: data.overview } : {}),
      ...(data.website !== undefined ? { website: data.website } : {}),
      ...(data.supportEmail !== undefined ? { supportEmail: data.supportEmail } : {}),
      ...(data.phone !== undefined ? { phone: data.phone } : {}),
      ...(data.address !== undefined ? { address: data.address } : {}),
      ...(data.businessAreas !== undefined ? { businessAreas: data.businessAreas } : {}),
      ...(data.currency !== undefined ? { currency: data.currency } : {}),
      ...(data.timezone !== undefined ? { timezone: data.timezone } : {}),
      ...(data.workStartTime !== undefined ? { workStartTime: data.workStartTime } : {}),
      ...(data.workEndTime !== undefined ? { workEndTime: data.workEndTime } : {}),
      ...(data.lateGraceMinutes !== undefined ? { lateGraceMinutes: Number(data.lateGraceMinutes) } : {}),
      ...(data.workingDaysPerWeek !== undefined ? { workingDaysPerWeek: Number(data.workingDaysPerWeek) } : {}),
      ...(data.defaultAnnualLeaves !== undefined ? { defaultAnnualLeaves: Number(data.defaultAnnualLeaves) } : {}),
    },
  });
}

// Designations Master
export async function getPermissionsMatrix() {
  return prisma.rolePermission.findMany({
    orderBy: [{ systemRole: 'asc' }, { module: 'asc' }],
  });
}

export async function updatePermissionEntry({ systemRole, module, canView, canCreate, canEdit, canDelete, canApprove }) {
  return prisma.rolePermission.upsert({
    where: { systemRole_module: { systemRole, module } },
    update: { canView, canCreate, canEdit, canDelete, canApprove },
    create: { systemRole, module, canView, canCreate, canEdit, canDelete, canApprove },
  });
}

// Org Chart
export async function getOrgChart(companyId) {
  const [company, departments, employees, advisors] = await Promise.all([
    companyId ? prisma.company.findUnique({ where: { id: companyId } }) : null,
    prisma.department.findMany({
      where: companyId ? { companyId } : {},
      orderBy: { name: 'asc' },
      include: {
        head: {
          select: {
            id: true,
            employeeCode: true,
            firstName: true,
            lastName: true,
            designation: true,
            verificationStatus: true,
            avatarUrl: true,
          },
        },
        employees: {
          orderBy: { firstName: 'asc' },
          select: {
            id: true,
            employeeCode: true,
            firstName: true,
            lastName: true,
            designation: true,
            verificationStatus: true,
            status: true,
            avatarUrl: true,
            user: { select: { systemRole: true } },
          },
        },
      },
    }),
    prisma.employee.findMany({
      where: companyId ? { companyId } : {},
      select: {
        id: true,
        employeeCode: true,
        firstName: true,
        lastName: true,
        designation: true,
        verificationStatus: true,
        departmentId: true,
        managerId: true,
      },
    }),
    Promise.resolve([]),
  ]);

  const leadership = employees.filter((e) =>
    ['Managing Director', 'Executive Director'].includes(e.designation)
  );

  return { company, leadership, departments, advisors };
}

// Projects
export async function listProjects(companyId) {
  return prisma.project.findMany({
    where: companyId ? { companyId } : {},
    orderBy: { name: 'asc' },
    include: {
      department: { select: { id: true, name: true, code: true } },
      manager: { select: { id: true, firstName: true, lastName: true, employeeCode: true, designation: true } },
      members: {
        include: {
          employee: {
            select: { id: true, firstName: true, lastName: true, employeeCode: true, designation: true, avatarUrl: true },
          },
        },
      },
    },
  });
}

export async function createProject(companyId, data) {
  if (!companyId) throw new ApiError(400, 'Company context required.');
  return prisma.project.create({
    data: {
      companyId,
      name: data.name,
      code: data.code.toUpperCase(),
      description: data.description || null,
      category: data.category || null,
      status: data.status || 'ACTIVE',
      departmentId: data.departmentId || null,
      managerId: data.managerId || null,
      isPublicReference: Boolean(data.isPublicReference),
    },
    include: {
      department: { select: { id: true, name: true, code: true } },
      manager: { select: { id: true, firstName: true, lastName: true } },
      members: true,
    },
  });
}

export async function updateProject(id, data) {
  return prisma.project.update({
    where: { id },
    data: {
      ...(data.name !== undefined ? { name: data.name } : {}),
      ...(data.description !== undefined ? { description: data.description } : {}),
      ...(data.category !== undefined ? { category: data.category } : {}),
      ...(data.status !== undefined ? { status: data.status } : {}),
      ...(data.departmentId !== undefined ? { departmentId: data.departmentId || null } : {}),
      ...(data.managerId !== undefined ? { managerId: data.managerId || null } : {}),
    },
    include: {
      department: { select: { id: true, name: true, code: true } },
      manager: { select: { id: true, firstName: true, lastName: true } },
      members: {
        include: {
          employee: {
            select: { id: true, firstName: true, lastName: true, employeeCode: true, designation: true },
          },
        },
      },
    },
  });
}

export async function assignProjectMembers(projectId, employeeIds, role = 'Contributor') {
  for (const employeeId of employeeIds) {
    await prisma.projectMember.upsert({
      where: { projectId_employeeId: { projectId, employeeId } },
      update: { role },
      create: { projectId, employeeId, role },
    });
  }
  return prisma.project.findUnique({
    where: { id: projectId },
    include: {
      members: {
        include: {
          employee: { select: { id: true, firstName: true, lastName: true, employeeCode: true } },
        },
      },
    },
  });
}

export async function deleteProject(id) {
  return prisma.project.delete({ where: { id } });
}

// Recruitment
