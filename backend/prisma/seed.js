import bcrypt from 'bcrypt';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const DESIGNATIONS_MASTER = [
  // Leadership
  { title: 'Managing Director', category: 'Leadership' },
  { title: 'Executive Director', category: 'Leadership' },
  { title: 'Strategic Business Advisor', category: 'Leadership' },
  { title: 'Financial Strategy Advisor', category: 'Leadership' },
  { title: 'Industry & Policy Advisor', category: 'Leadership' },
  { title: 'Technology & Innovation Advisor', category: 'Leadership' },
  // Human Resources
  { title: 'HR Manager', category: 'Human Resources' },
  { title: 'Human Resource Manager', category: 'Human Resources' },
  { title: 'HR Executive', category: 'Human Resources' },
  { title: 'Talent Acquisition Executive', category: 'Human Resources' },
  // Engineering & Technology
  { title: 'Engineering Manager', category: 'Engineering & Technology' },
  { title: 'Technical Manager', category: 'Engineering & Technology' },
  { title: 'Product Manager', category: 'Engineering & Technology' },
  { title: 'Senior Software Engineer', category: 'Engineering & Technology' },
  { title: 'Software Engineer', category: 'Engineering & Technology' },
  { title: 'Associate Software Engineer', category: 'Engineering & Technology' },
  { title: 'Web Engineer', category: 'Engineering & Technology' },
  { title: 'Mobile Application Engineer', category: 'Engineering & Technology' },
  { title: 'Backend Developer', category: 'Engineering & Technology' },
  { title: 'Frontend Developer', category: 'Engineering & Technology' },
  { title: 'AI/ML Engineer', category: 'Engineering & Technology' },
  { title: 'Data Analyst', category: 'Engineering & Technology' },
  { title: 'GIS Developer', category: 'Engineering & Technology' },
  { title: 'GIS Analyst', category: 'Engineering & Technology' },
  { title: 'Remote Sensing Analyst', category: 'Engineering & Technology' },
  { title: 'QA Engineer', category: 'Engineering & Technology' },
  // Design
  { title: 'Product Designer', category: 'Design' },
  { title: 'UI/UX Designer', category: 'Design' },
  { title: 'Design Strategist', category: 'Design' },
  // Growth & Marketing
  { title: 'Marketing Manager', category: 'Growth & Marketing' },
  { title: 'Marketing Executive', category: 'Growth & Marketing' },
  { title: 'Digital Marketing Executive', category: 'Growth & Marketing' },
  { title: 'SEO Executive', category: 'Growth & Marketing' },
  // Finance & Administration
  { title: 'Finance Manager', category: 'Finance & Administration' },
  { title: 'Senior Finance Analyst', category: 'Finance & Administration' },
  { title: 'Accountant', category: 'Finance & Administration' },
  { title: 'Admin Executive', category: 'Finance & Administration' },
  // Project & Field Operations
  { title: 'Project Manager', category: 'Project & Field Operations' },
  { title: 'Project Coordinator', category: 'Project & Field Operations' },
  { title: 'Field Manager', category: 'Project & Field Operations' },
  { title: 'Field Coordinator', category: 'Project & Field Operations' },
  { title: 'Survey Executive', category: 'Project & Field Operations' },
];

const RBAC_MODULES = [
  'dashboard',
  'employees',
  'advisors',
  'departments',
  'attendance',
  'leaves',
  'payroll',
  'documents',
  'projects',
  'recruitment',
  'reports',
  'holidays',
  'activity_logs',
  'settings',
];

function buildPermissionRow(systemRole, module) {
  if (systemRole === 'SUPER_ADMIN') {
    return { canView: true, canCreate: true, canEdit: true, canDelete: true, canApprove: true };
  }
  if (systemRole === 'HR_ADMIN') {
    const isAdminOnly = module === 'settings';
    return {
      canView: true,
      canCreate: !isAdminOnly,
      canEdit: true,
      canDelete: !isAdminOnly && module !== 'payroll',
      canApprove: ['leaves', 'attendance', 'employees'].includes(module),
    };
  }
  if (systemRole === 'DEPT_MANAGER') {
    return {
      canView: ['dashboard', 'employees', 'departments', 'attendance', 'leaves', 'projects', 'holidays', 'documents'].includes(module),
      canCreate: ['projects'].includes(module),
      canEdit: ['projects'].includes(module),
      canDelete: false,
      canApprove: ['leaves', 'attendance'].includes(module),
    };
  }
  if (systemRole === 'PROJECT_MANAGER') {
    return {
      canView: ['dashboard', 'employees', 'projects', 'attendance', 'leaves', 'holidays', 'documents'].includes(module),
      canCreate: module === 'projects',
      canEdit: module === 'projects',
      canDelete: false,
      canApprove: false,
    };
  }
  if (systemRole === 'FINANCE_MANAGER') {
    return {
      canView: ['dashboard', 'payroll', 'reports', 'employees', 'departments', 'documents'].includes(module),
      canCreate: module === 'payroll',
      canEdit: module === 'payroll',
      canDelete: false,
      canApprove: module === 'payroll',
    };
  }
  if (systemRole === 'RECRUITER') {
    return {
      canView: ['dashboard', 'recruitment', 'departments', 'employees', 'holidays'].includes(module),
      canCreate: module === 'recruitment',
      canEdit: module === 'recruitment',
      canDelete: module === 'recruitment',
      canApprove: module === 'recruitment',
    };
  }
  if (systemRole === 'ADVISOR_VIEWER') {
    return {
      canView: ['dashboard', 'projects', 'holidays'].includes(module),
      canCreate: false,
      canEdit: false,
      canDelete: false,
      canApprove: false,
    };
  }
  // EMPLOYEE
  return {
    canView: ['dashboard', 'attendance', 'leaves', 'payroll', 'documents', 'holidays', 'projects'].includes(module),
    canCreate: module === 'leaves',
    canEdit: false,
    canDelete: false,
    canApprove: false,
  };
}

async function seed() {
  console.log('Running safe idempotent upsert seed for Optatech Innovations & GeoPlanet Solution...');

  // 1. Upsert Companies (INR / Asia/Kolkata)
  const optatech = await prisma.company.upsert({
    where: { slug: 'optatech' },
    update: {
      name: 'Optatech Innovations',
      legalName: 'Optatech Innovations Pvt. Ltd.',
      overview:
        'Optatech builds intelligent technology systems and scalable digital solutions for real-world business and institutional challenges.',
      website: 'https://www.optatechinnovation.com/',
      supportEmail: 'hr@optatech.demo',
      address: 'India (Demo Placeholder)',
      currency: 'INR',
      timezone: 'Asia/Kolkata',
      isDefault: false,
      businessAreas: [
        'Product Engineering',
        'AI & Data Intelligence',
        'Cloud, DevOps & Infrastructure',
        'Digital Growth & Marketing Tech',
        'Enterprise & Government Systems',
        'Blockchain Development',
        'IoT and Cybersecurity',
        'Web and Mobile Application Development',
        'UI/UX Design',
        'Big Data & AI Analytics',
      ],
    },
    create: {
      slug: 'optatech',
      name: 'Optatech Innovations',
      legalName: 'Optatech Innovations Pvt. Ltd.',
      overview:
        'Optatech builds intelligent technology systems and scalable digital solutions for real-world business and institutional challenges.',
      website: 'https://www.optatechinnovation.com/',
      supportEmail: 'hr@optatech.demo',
      address: 'India (Demo Placeholder)',
      currency: 'INR',
      timezone: 'Asia/Kolkata',
      workStartTime: '09:30',
      workEndTime: '18:30',
      isDefault: true,
      businessAreas: [
        'Product Engineering',
        'AI & Data Intelligence',
        'Cloud, DevOps & Infrastructure',
        'Digital Growth & Marketing Tech',
        'Enterprise & Government Systems',
        'Blockchain Development',
        'IoT and Cybersecurity',
        'Web and Mobile Application Development',
        'UI/UX Design',
        'Big Data & AI Analytics',
      ],
    },
  });

  const geoplanet = await prisma.company.upsert({
    where: { slug: 'geoplanet' },
    update: {
      name: 'GeoPlanet Solution Pvt. Ltd.',
      legalName: 'GeoPlanet Solution Pvt. Ltd.',
      overview:
        'Originally initiated in 2011, GeoPlanet Solution Pvt. Ltd. is a specialized firm offering advanced geospatial technology, GIS consulting, remote sensing, and environmental management solutions — bridging technology and nature for sustainable development.',
      website: 'https://geoplanetsolution.com/',
      supportEmail: 'info@geoplanetsolution.com',
      phone: '+91-7976528143',
      address: '408-410, 4th Floor, JTM Mall, Jagatpura, Jaipur, Rajasthan – 302017, India',
      currency: 'INR',
      timezone: 'Asia/Kolkata',
      isDefault: true,
      businessAreas: [
        'GIS & Spatial Analytics',
        'Low Altitude Aerial & UAV/Drone Mapping',
        'Remote Sensing, Hyperspectral & SAR Mapping',
        'Custom Web & GIS Software Development',
        'Environmental Management & Impact Studies',
        'Forestry Studies & Carbon Consultancy',
        'GeoTree Reforestation & CSR Green Projects',
        'Groundwater & Hydrological Analysis',
        'Mineral Exploration & Surveying',
      ],
    },
    create: {
      slug: 'geoplanet',
      name: 'GeoPlanet Solution Pvt. Ltd.',
      legalName: 'GeoPlanet Solution Pvt. Ltd.',
      overview:
        'Originally initiated in 2011, GeoPlanet Solution Pvt. Ltd. is a specialized firm offering advanced geospatial technology, GIS consulting, remote sensing, and environmental management solutions — bridging technology and nature for sustainable development.',
      website: 'https://geoplanetsolution.com/',
      supportEmail: 'info@geoplanetsolution.com',
      phone: '+91-7976528143',
      address: '408-410, 4th Floor, JTM Mall, Jagatpura, Jaipur, Rajasthan – 302017, India',
      currency: 'INR',
      timezone: 'Asia/Kolkata',
      workStartTime: '09:30',
      workEndTime: '18:30',
      isDefault: true,
      businessAreas: [
        'GIS & Spatial Analytics',
        'Low Altitude Aerial & UAV/Drone Mapping',
        'Remote Sensing, Hyperspectral & SAR Mapping',
        'Custom Web & GIS Software Development',
        'Environmental Management & Impact Studies',
        'Forestry Studies & Carbon Consultancy',
        'GeoTree Reforestation & CSR Green Projects',
        'Groundwater & Hydrological Analysis',
        'Mineral Exploration & Surveying',
      ],
    },
  });

  // Update default CompanySetting to GeoPlanet Solution Pvt. Ltd. (INR / India)
  await prisma.companySetting.upsert({
    where: { id: 'default' },
    update: {
      companyName: geoplanet.name,
      legalName: geoplanet.legalName,
      website: geoplanet.website,
      supportEmail: geoplanet.supportEmail,
      phone: geoplanet.phone,
      address: geoplanet.address,
      currency: 'INR',
      timezone: 'Asia/Kolkata',
      workStartTime: '09:30',
      workEndTime: '18:30',
    },
    create: {
      id: 'default',
      companyName: geoplanet.name,
      legalName: geoplanet.legalName,
      website: geoplanet.website,
      supportEmail: geoplanet.supportEmail,
      phone: geoplanet.phone,
      address: geoplanet.address,
      currency: 'INR',
      timezone: 'Asia/Kolkata',
      workStartTime: '09:30',
      workEndTime: '18:30',
    },
  });

  // 2. Upsert Designations Master
  const desigMap = {};
  for (const d of DESIGNATIONS_MASTER) {
    const rec = await prisma.designation.upsert({
      where: { title: d.title },
      update: { category: d.category },
      create: { title: d.title, category: d.category },
    });
    desigMap[d.title] = rec;
  }

  // 3. Upsert RBAC Permissions Matrix
  const systemRoles = [
    'SUPER_ADMIN',
    'HR_ADMIN',
    'DEPT_MANAGER',
    'PROJECT_MANAGER',
    'FINANCE_MANAGER',
    'RECRUITER',
    'EMPLOYEE',
    'ADVISOR_VIEWER',
  ];
  for (const role of systemRoles) {
    for (const mod of RBAC_MODULES) {
      const perms = buildPermissionRow(role, mod);
      await prisma.rolePermission.upsert({
        where: { systemRole_module: { systemRole: role, module: mod } },
        update: perms,
        create: { systemRole: role, module: mod, ...perms },
      });
    }
  }

  // 4. Upsert Optatech Departments
  const optaDeptsDef = [
    { name: 'Executive Leadership', code: 'EXEC', description: 'Strategic direction, governance, and executive oversight.' },
    { name: 'Engineering & Technology', code: 'ENG', description: 'Product engineering, AI/data intelligence, cloud, and full-stack delivery.' },
    { name: 'Design & Experience', code: 'DSN', description: 'UI/UX design systems, product design, and design strategy.' },
    { name: 'Growth & Marketing', code: 'MKT', description: 'Brand growth, digital marketing, and institutional partnerships.' },
    { name: 'Finance & Compliance', code: 'FIN', description: 'Financial planning, compliance, and corporate accounting.' },
    { name: 'Human Resources', code: 'HR', description: 'People operations, talent acquisition, and employee lifecycle.' },
  ];

  const optaDepts = {};
  for (const d of optaDeptsDef) {
    optaDepts[d.code] = await prisma.department.upsert({
      where: { companyId_code: { companyId: optatech.id, code: d.code } },
      update: { name: d.name, description: d.description, isProposed: false },
      create: { companyId: optatech.id, name: d.name, code: d.code, description: d.description, isProposed: false },
    });
  }

  // 5. Upsert GeoPlanet Proposed Departments (configurable)
  const geoDeptsDef = [
    { name: 'Management & Leadership', code: 'MGT', description: 'Configurable leadership and institutional governance unit.' },
    { name: 'Software Engineering', code: 'SWE', description: 'Configurable web, mobile, and cloud application engineering.' },
    { name: 'GIS & Geospatial Technology', code: 'GIS', description: 'Configurable GIS platforms, spatial analytics, and mapping systems.' },
    { name: 'AI & Machine Learning', code: 'AIML', description: 'Configurable geospatial AI, computer vision, and predictive models.' },
    { name: 'Remote Sensing', code: 'RS', description: 'Configurable satellite imagery and earth observation analytics.' },
    { name: 'UI/UX & Product Design', code: 'UIUX', description: 'Configurable dashboard UX and geospatial visualization design.' },
    { name: 'Project Management', code: 'PM', description: 'Configurable program delivery and institutional coordination.' },
    { name: 'Field Operations', code: 'FLD', description: 'Configurable geo-tagging, field surveys, and ground data collection.' },
    { name: 'Quality Assurance', code: 'QA', description: 'Configurable software and spatial data quality assurance.' },
    { name: 'Human Resources & Administration', code: 'HRA', description: 'Configurable HR operations and office administration.' },
  ];

  const geoDepts = {};
  for (const d of geoDeptsDef) {
    geoDepts[d.code] = await prisma.department.upsert({
      where: { companyId_code: { companyId: geoplanet.id, code: d.code } },
      update: { name: d.name, description: d.description, isProposed: true },
      create: { companyId: geoplanet.id, name: d.name, code: d.code, description: d.description, isProposed: true },
    });
  }

  // 6. Ensure Super Admin & Demo Employee accounts have companyId + systemRole
  const adminHash = await bcrypt.hash('Admin@123', 10);
  const empHash = await bcrypt.hash('Employee@123', 10);

  await prisma.user.upsert({
    where: { email: 'admin@velocehr.com' },
    update: { role: 'ADMIN', systemRole: 'SUPER_ADMIN', companyId: optatech.id },
    create: {
      email: 'admin@velocehr.com',
      passwordHash: adminHash,
      role: 'ADMIN',
      systemRole: 'SUPER_ADMIN',
      companyId: optatech.id,
      isActive: true,
    },
  });

  await prisma.user.upsert({
    where: { email: 'employee@velocehr.com' },
    update: { role: 'EMPLOYEE', systemRole: 'EMPLOYEE', companyId: optatech.id },
    create: {
      email: 'employee@velocehr.com',
      passwordHash: empHash,
      role: 'EMPLOYEE',
      systemRole: 'EMPLOYEE',
      companyId: optatech.id,
      isActive: true,
    },
  });

  // 7. Upsert Publicly Listed Optatech Team (Pending HR Verification, Demo Placeholder emails)
  const optatechTeam = [
    { code: 'OPT-0001', firstName: 'Siddharth', lastName: 'Kothari', designation: 'Managing Director', dept: 'EXEC', role: 'ADMIN', systemRole: 'SUPER_ADMIN' },
    { code: 'OPT-0002', firstName: 'Sanskar', lastName: 'Sharma', designation: 'Executive Director', dept: 'EXEC', role: 'ADMIN', systemRole: 'SUPER_ADMIN' },
    { code: 'OPT-0003', firstName: 'Sarthak', lastName: 'Bhardwaj', designation: 'Human Resource Manager', dept: 'HR', role: 'ADMIN', systemRole: 'HR_ADMIN' },
    { code: 'OPT-0004', firstName: 'Chetan', lastName: 'Sharma', designation: 'Engineering Manager', dept: 'ENG', role: 'EMPLOYEE', systemRole: 'DEPT_MANAGER' },
    { code: 'OPT-0005', firstName: 'Ashi', lastName: 'Jain', designation: 'Product Manager', dept: 'ENG', role: 'EMPLOYEE', systemRole: 'PROJECT_MANAGER' },
    { code: 'OPT-0006', firstName: 'Mudit', lastName: 'Choudhary', designation: 'Senior Software Engineer', dept: 'ENG', role: 'EMPLOYEE', systemRole: 'EMPLOYEE' },
    { code: 'OPT-0007', firstName: 'Chandan', lastName: 'Kumar', designation: 'Senior Software Engineer', dept: 'ENG', role: 'EMPLOYEE', systemRole: 'EMPLOYEE' },
    { code: 'OPT-0008', firstName: 'Rakshita', lastName: 'Jain', designation: 'Software Engineer', dept: 'ENG', role: 'EMPLOYEE', systemRole: 'EMPLOYEE' },
    { code: 'OPT-0009', firstName: 'Saksham', lastName: 'Bansal', designation: 'Associate Software Engineer', dept: 'ENG', role: 'EMPLOYEE', systemRole: 'EMPLOYEE' },
    { code: 'OPT-0010', firstName: 'Devesh', lastName: 'Agarwal', designation: 'Associate Software Engineer', dept: 'ENG', role: 'EMPLOYEE', systemRole: 'EMPLOYEE' },
    { code: 'OPT-0011', firstName: 'Akshay', lastName: 'Maheshwari', designation: 'Product Designer', dept: 'DSN', role: 'EMPLOYEE', systemRole: 'DEPT_MANAGER' },
    { code: 'OPT-0012', firstName: 'Sapna', lastName: 'Tehlyani', designation: 'Design Strategist', dept: 'DSN', role: 'EMPLOYEE', systemRole: 'EMPLOYEE' },
    { code: 'OPT-0013', firstName: 'Sanskriti', lastName: 'Sharma', designation: 'Marketing Manager', dept: 'MKT', role: 'EMPLOYEE', systemRole: 'DEPT_MANAGER' },
    { code: 'OPT-0014', firstName: 'Riya', lastName: 'Raj', designation: 'Marketing Executive', dept: 'MKT', role: 'EMPLOYEE', systemRole: 'EMPLOYEE' },
    { code: 'OPT-0015', firstName: 'Kanika', lastName: 'Jain', designation: 'Finance Manager', dept: 'FIN', role: 'EMPLOYEE', systemRole: 'FINANCE_MANAGER' },
    { code: 'OPT-0016', firstName: 'Diyashi', lastName: 'Jain', designation: 'Senior Finance Analyst', dept: 'FIN', role: 'EMPLOYEE', systemRole: 'EMPLOYEE' },
  ];

  const optaEmployees = {};
  for (const member of optatechTeam) {
    const demoEmail = `${member.firstName.toLowerCase()}.${member.lastName.toLowerCase()}@optatech.demo`;
    const user = await prisma.user.upsert({
      where: { email: demoEmail },
      update: {
        role: member.role,
        systemRole: member.systemRole,
        companyId: optatech.id,
      },
      create: {
        email: demoEmail,
        passwordHash: empHash,
        role: member.role,
        systemRole: member.systemRole,
        companyId: optatech.id,
        isActive: true,
      },
    });

    optaEmployees[member.code] = await prisma.employee.upsert({
      where: { employeeCode: member.code },
      update: {
        companyId: optatech.id,
        departmentId: optaDepts[member.dept].id,
        designationId: desigMap[member.designation]?.id || null,
        designation: member.designation,
        verificationStatus: 'PENDING_HR_VERIFICATION',
        isPublicImport: true,
        notes: 'Imported from public Optatech About page. Pending HR verification (demo placeholder email; no unverified phone/salary/bank data).',
      },
      create: {
        companyId: optatech.id,
        employeeCode: member.code,
        userId: user.id,
        departmentId: optaDepts[member.dept].id,
        designationId: desigMap[member.designation]?.id || null,
        firstName: member.firstName,
        lastName: member.lastName,
        email: demoEmail,
        designation: member.designation,
        employmentType: 'FULL_TIME',
        status: 'ACTIVE',
        verificationStatus: 'PENDING_HR_VERIFICATION',
        isPublicImport: true,
        workLocation: 'India (Pending HR Verification)',
        country: 'India',
        notes: 'Imported from public Optatech About page. Pending HR verification (demo placeholder email; no unverified phone/salary/bank data).',
      },
    });
  }

  // Link Department Heads from Optatech public team
  await prisma.department.update({ where: { id: optaDepts.EXEC.id }, data: { headEmployeeId: optaEmployees['OPT-0001'].id } });
  await prisma.department.update({ where: { id: optaDepts.HR.id }, data: { headEmployeeId: optaEmployees['OPT-0003'].id } });
  await prisma.department.update({ where: { id: optaDepts.ENG.id }, data: { headEmployeeId: optaEmployees['OPT-0004'].id } });
  await prisma.department.update({ where: { id: optaDepts.DSN.id }, data: { headEmployeeId: optaEmployees['OPT-0011'].id } });
  await prisma.department.update({ where: { id: optaDepts.MKT.id }, data: { headEmployeeId: optaEmployees['OPT-0013'].id } });
  await prisma.department.update({ where: { id: optaDepts.FIN.id }, data: { headEmployeeId: optaEmployees['OPT-0015'].id } });

  // 8. Upsert Advisory Board Members SEPARATELY in advisors table (no attendance/leave/payroll accounts)
  const advisorsList = [
    { firstName: 'Jitendra', lastName: 'Dixit', title: 'Strategic Business Advisor' },
    { firstName: 'Vinay', lastName: 'Kothari', title: 'Financial Strategy Advisor' },
    { firstName: 'Bhupendra', lastName: 'Sharma', title: 'Industry & Policy Advisor' },
    { firstName: 'Yogendra', lastName: 'Dixit', title: 'Technology & Innovation Advisor' },
  ];

  for (const adv of advisorsList) {
    const existing = await prisma.advisor.findFirst({
      where: { companyId: optatech.id, firstName: adv.firstName, lastName: adv.lastName },
    });
    if (!existing) {
      await prisma.advisor.create({
        data: {
          companyId: optatech.id,
          firstName: adv.firstName,
          lastName: adv.lastName,
          title: adv.title,
          category: 'Advisory Board',
          verificationStatus: 'PENDING_HR_VERIFICATION',
          isConfirmedEmployee: false,
          notes: 'Publicly listed Advisory Board member. Stored separately from regular employees.',
        },
      });
    }
  }

  // 9. Upsert Optatech Public Projects
  const optatechProjects = [
    { code: 'OPT-CARB', name: 'CarbonVerse', category: 'Sustainability & AI', dept: 'ENG', mgr: 'OPT-0005', desc: 'Carbon tracking and sustainability intelligence platform.' },
    { code: 'OPT-FARM', name: 'FarmVision', category: 'AgriTech & IoT', dept: 'ENG', mgr: 'OPT-0004', desc: 'Intelligent agricultural monitoring and analytics solution.' },
    { code: 'OPT-GIOS', name: 'GIOS', category: 'Enterprise Systems', dept: 'ENG', mgr: 'OPT-0004', desc: 'Scalable institutional operations and intelligence system.' },
    { code: 'OPT-GEOT', name: 'GeoTrace', category: 'Geospatial & IoT', dept: 'ENG', mgr: 'OPT-0005', desc: 'Location intelligence and traceability platform.' },
    { code: 'OPT-UNIV', name: 'UniverzOne', category: 'EdTech Platform', dept: 'DSN', mgr: 'OPT-0005', desc: 'Unified digital campus and academic ecosystem.' },
    { code: 'OPT-BIOM', name: 'BioMIS', category: 'Bio-Health MIS', dept: 'ENG', mgr: 'OPT-0004', desc: 'Management information system for bio-health workflows.' },
    { code: 'OPT-EDUA', name: 'EduAI', category: 'AI & Education', dept: 'ENG', mgr: 'OPT-0005', desc: 'AI-powered personalized learning and institutional analytics.' },
    { code: 'OPT-DSDS', name: 'DSDS', category: 'Data Systems', dept: 'FIN', mgr: 'OPT-0004', desc: 'Digital decision support and analytics system.' },
  ];

  for (const p of optatechProjects) {
    await prisma.project.upsert({
      where: { companyId_code: { companyId: optatech.id, code: p.code } },
      update: {
        name: p.name,
        category: p.category,
        description: p.desc,
        departmentId: optaDepts[p.dept].id,
        managerId: optaEmployees[p.mgr].id,
        isPublicReference: true,
      },
      create: {
        companyId: optatech.id,
        code: p.code,
        name: p.name,
        category: p.category,
        description: p.desc,
        status: 'ACTIVE',
        departmentId: optaDepts[p.dept].id,
        managerId: optaEmployees[p.mgr].id,
        isPublicReference: true,
      },
    });
  }

  // 10. Upsert GeoPlanet Project Contexts from geoplanetsolution.com
  const geoProjects = [
    { code: 'GEO-HARY', name: 'Haryalo Rajasthan', category: 'Environmental Monitoring', dept: 'GIS', desc: 'Statewide plantation monitoring and green cover geospatial intelligence.' },
    { code: 'GEO-TREE', name: 'GeoTree Reforestation & Carbon Offsets', category: 'Forestry & CSR', dept: 'FLD', desc: 'Tree plantation, carbon calculators, and corporate emission offset tracking.' },
    { code: 'GEO-SMART', name: 'Smart Cities 3D Geospatial Stack', category: 'Urban Planning & GIS', dept: 'GIS', desc: '3D visualization stacks and geospatial data integration for urban infrastructure.' },
    { code: 'GEO-HYDRO', name: 'Hydrological & Groundwater Monitoring', category: 'Water Resources', dept: 'RS', desc: 'Groundwater studies, watershed analysis, and hydrological assessments.' },
    { code: 'GEO-UAV', name: 'UAV/Drone Aerial Mapping & Surveying', category: 'Geospatial Mapping', dept: 'FLD', desc: 'Low altitude aerial mapping, utility mapping, and precision surveying.' },
    { code: 'GEO-AGRI', name: 'Precision Agriculture & Soil Analytics', category: 'Agriculture', dept: 'AIML', desc: 'Precision agriculture mapping, crop health, and soil intelligence.' },
    { code: 'GEO-DASH', name: 'GIS-Based Dashboards', category: 'Cloud GIS', dept: 'SWE', desc: 'Interactive spatial analytics and executive monitoring portals.' },
    { code: 'GEO-CERT', name: 'Digital Certification Systems', category: 'GovTech Systems', dept: 'PM', desc: 'Automated geospatial verification and digital certificate issuance.' },
    { code: 'GEO-FLDC', name: 'Field Data Collection & Monitoring', category: 'Remote Sensing', dept: 'RS', desc: 'Ground-truth survey pipelines integrated with satellite earth observation.' },
  ];

  // Link existing demo admin/employee users to GeoPlanet Solution Pvt. Ltd.
  await prisma.user.updateMany({
    where: { email: { in: ['admin@velocehr.com', 'employee@velocehr.com'] } },
    data: { companyId: geoplanet.id },
  });
  await prisma.employee.updateMany({
    where: { email: { in: ['admin@velocehr.com', 'employee@velocehr.com'] } },
    data: { companyId: geoplanet.id },
  });
  await prisma.employee.updateMany({
    where: { OR: [{ email: 'admin@velocehr.com' }, { firstName: 'Elena' }] },
    data: { firstName: 'Ashok', lastName: 'Sharma', companyId: geoplanet.id },
  });
  await prisma.employee.updateMany({
    where: { OR: [{ email: 'employee@velocehr.com' }, { firstName: 'Liam' }] },
    data: { firstName: 'Nikhil', lastName: 'Vyas', companyId: geoplanet.id },
  });
  await prisma.salaryStructure.updateMany({
    where: { currency: 'USD' },
    data: { currency: 'INR' },
  });
  await prisma.employee.updateMany({
    where: { workLocation: { contains: 'San Francisco' } },
    data: { workLocation: 'Jaipur HQ', city: 'Jaipur', state: 'Rajasthan', country: 'India' },
  });

  for (const p of geoProjects) {
    await prisma.project.upsert({
      where: { companyId_code: { companyId: geoplanet.id, code: p.code } },
      update: {
        name: p.name,
        category: p.category,
        description: p.desc,
        departmentId: geoDepts[p.dept].id,
        isPublicReference: true,
      },
      create: {
        companyId: geoplanet.id,
        code: p.code,
        name: p.name,
        category: p.category,
        description: p.desc,
        status: 'ACTIVE',
        departmentId: geoDepts[p.dept].id,
        isPublicReference: true,
      },
    });
  }

  // 11. Upsert Leave Types (if not already present)
  const leaveTypesSeed = [
    { name: 'Annual Leave', code: 'ANNUAL', defaultDaysPerYear: 20, isPaid: true, carryForward: true, color: '#0C7C49', description: 'Paid annual vacation & personal time off' },
    { name: 'Sick Leave', code: 'SICK', defaultDaysPerYear: 10, isPaid: true, carryForward: false, color: '#E11D48', description: 'Medical recovery and wellness days' },
    { name: 'Casual Leave', code: 'CASUAL', defaultDaysPerYear: 6, isPaid: true, carryForward: false, color: '#D97706', description: 'Short-notice personal errands' },
    { name: 'Parental Leave', code: 'PARENTAL', defaultDaysPerYear: 60, isPaid: true, carryForward: false, color: '#059669', description: 'Maternity, paternity, and adoption leave' },
    { name: 'Unpaid Leave', code: 'UNPAID', defaultDaysPerYear: 30, isPaid: false, carryForward: false, color: '#64748B', description: 'Extended leave without pay' },
  ];
  for (const lt of leaveTypesSeed) {
    await prisma.leaveType.upsert({
      where: { code: lt.code },
      update: { color: lt.color },
      create: lt,
    });
  }

  // 12. Upsert Indian Public Holidays (idempotent check)
  const indiaHolidays = [
    { name: 'Republic Day', date: new Date('2027-01-26T00:00:00.000Z'), type: 'PUBLIC', description: 'National Public Holiday (India)' },
    { name: 'Holi', date: new Date('2027-03-22T00:00:00.000Z'), type: 'PUBLIC', description: 'Festival of Colors (India)' },
    { name: 'Independence Day', date: new Date('2027-08-15T00:00:00.000Z'), type: 'PUBLIC', description: 'National Public Holiday (India)' },
    { name: 'Gandhi Jayanti', date: new Date('2027-10-02T00:00:00.000Z'), type: 'PUBLIC', description: 'National Public Holiday (India)' },
  ];

  for (const comp of [optatech, geoplanet]) {
    for (const h of indiaHolidays) {
      const existing = await prisma.holiday.findFirst({
        where: { companyId: comp.id, name: h.name, date: h.date },
      });
      if (!existing) {
        await prisma.holiday.create({
          data: {
            companyId: comp.id,
            name: h.name,
            date: h.date,
            type: h.type,
            description: h.description,
            isRecurring: true,
          },
        });
      }
    }
  }

  // 13. Upsert Sample Open Roles in Recruitment (clearly marked configurable)
  const sampleJobs = [
    { companyId: optatech.id, title: 'AI/ML Engineer — CarbonVerse & EduAI', deptId: optaDepts.ENG.id, designation: 'AI/ML Engineer', location: 'India / Hybrid' },
    { companyId: optatech.id, title: 'UI/UX Designer — Design Systems', deptId: optaDepts.DSN.id, designation: 'UI/UX Designer', location: 'India / Hybrid' },
    { companyId: geoplanet.id, title: 'GIS Developer — Spatial Dashboards', deptId: geoDepts.GIS.id, designation: 'GIS Developer', location: 'Jaipur, Rajasthan' },
    { companyId: geoplanet.id, title: 'Remote Sensing Analyst — Haryalo Rajasthan', deptId: geoDepts.RS.id, designation: 'Remote Sensing Analyst', location: 'Jaipur, Rajasthan' },
  ];

  for (const job of sampleJobs) {
    const existing = await prisma.jobOpening.findFirst({
      where: { companyId: job.companyId, title: job.title },
    });
    if (!existing) {
      await prisma.jobOpening.create({
        data: {
          companyId: job.companyId,
          title: job.title,
          departmentId: job.deptId,
          designation: job.designation,
          location: job.location,
          status: 'OPEN',
          openingsCount: 1,
          description: `Configurable recruitment requisition for ${job.designation}.`,
        },
      });
    }
  }

  console.log('Idempotent upsert seed completed cleanly (existing records preserved)!');
}

seed()
  .catch((err) => {
    console.error('Seed error:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
