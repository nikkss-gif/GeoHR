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
          advisors: true,
          jobOpenings: true,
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
export async function listDesignations() {
  return prisma.designation.findMany({
    orderBy: [{ category: 'asc' }, { title: 'asc' }],
    include: {
      _count: { select: { employees: true } },
    },
  });
}

export async function createDesignation(data) {
  if (!data.title?.trim() || !data.category?.trim()) {
    throw new ApiError(400, 'Title and category are required.');
  }
  return prisma.designation.create({
    data: {
      title: data.title.trim(),
      category: data.category.trim(),
      description: data.description || null,
      isActive: data.isActive ?? true,
    },
  });
}

export async function updateDesignation(id, data) {
  return prisma.designation.update({
    where: { id },
    data: {
      ...(data.title !== undefined ? { title: data.title.trim() } : {}),
      ...(data.category !== undefined ? { category: data.category.trim() } : {}),
      ...(data.description !== undefined ? { description: data.description } : {}),
      ...(data.isActive !== undefined ? { isActive: Boolean(data.isActive) } : {}),
    },
  });
}

export async function deleteDesignation(id) {
  return prisma.designation.delete({ where: { id } });
}

// Advisors (kept separate from regular employees)
export async function listAdvisors(companyId) {
  return prisma.advisor.findMany({
    where: companyId ? { companyId } : {},
    orderBy: [{ firstName: 'asc' }],
  });
}

export async function createAdvisor(companyId, data) {
  if (!companyId) throw new ApiError(400, 'Company context required.');
  return prisma.advisor.create({
    data: {
      companyId,
      firstName: data.firstName,
      lastName: data.lastName,
      title: data.title,
      category: data.category || 'Advisory Board',
      verificationStatus: data.verificationStatus || 'PENDING_HR_VERIFICATION',
      isConfirmedEmployee: false,
      notes: data.notes || null,
    },
  });
}

export async function verifyAdvisor(id, verificationStatus) {
  return prisma.advisor.update({
    where: { id },
    data: { verificationStatus },
  });
}

// Role Permissions Matrix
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
    prisma.advisor.findMany({
      where: companyId ? { companyId } : {},
      orderBy: { firstName: 'asc' },
    }),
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
export async function listJobOpenings(companyId) {
  return prisma.jobOpening.findMany({
    where: companyId ? { companyId } : {},
    orderBy: { createdAt: 'desc' },
    include: {
      department: { select: { id: true, name: true, code: true } },
      candidates: { orderBy: { createdAt: 'desc' } },
    },
  });
}

export async function createJobOpening(companyId, data) {
  if (!companyId) throw new ApiError(400, 'Company context required.');
  return prisma.jobOpening.create({
    data: {
      companyId,
      title: data.title,
      departmentId: data.departmentId || null,
      designation: data.designation,
      location: data.location || 'India / Hybrid',
      employmentType: data.employmentType || 'FULL_TIME',
      openingsCount: Number(data.openingsCount || 1),
      status: data.status || 'OPEN',
      description: data.description || null,
    },
    include: { department: true, candidates: true },
  });
}

export async function updateJobOpening(id, data) {
  return prisma.jobOpening.update({
    where: { id },
    data: {
      ...(data.title !== undefined ? { title: data.title } : {}),
      ...(data.status !== undefined ? { status: data.status } : {}),
      ...(data.openingsCount !== undefined ? { openingsCount: Number(data.openingsCount) } : {}),
      ...(data.location !== undefined ? { location: data.location } : {}),
      ...(data.description !== undefined ? { description: data.description } : {}),
    },
  });
}

export async function addCandidate(jobOpeningId, data) {
  return prisma.candidate.create({
    data: {
      jobOpeningId,
      fullName: data.fullName,
      email: data.email,
      phone: data.phone || null,
      stage: data.stage || 'APPLIED',
      interviewDate: data.interviewDate ? new Date(data.interviewDate) : null,
      notes: data.notes || null,
      rating: data.rating ? Number(data.rating) : null,
    },
  });
}

export async function updateCandidate(id, data) {
  return prisma.candidate.update({
    where: { id },
    data: {
      ...(data.stage !== undefined ? { stage: data.stage } : {}),
      ...(data.interviewDate !== undefined
        ? { interviewDate: data.interviewDate ? new Date(data.interviewDate) : null }
        : {}),
      ...(data.notes !== undefined ? { notes: data.notes } : {}),
      ...(data.rating !== undefined ? { rating: Number(data.rating) } : {}),
    },
  });
}
