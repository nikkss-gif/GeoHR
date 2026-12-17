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
  // Update historical notification & activity log text from old demo names
  await prisma.$executeRawUnsafe(`
    UPDATE notifications
    SET message = REPLACE(REPLACE(REPLACE(REPLACE(message, 'Liam Mercer', 'Nikhil Vyas'), 'Elena Vance', 'Ashok Sharma'), 'VeloceHR', 'GeoHR'), 'Liam', 'Nikhil Vyas'),
        title = REPLACE(title, 'VeloceHR', 'GeoHR')
    WHERE message LIKE '%Liam%' OR message LIKE '%Elena%' OR message LIKE '%VeloceHR%' OR title LIKE '%VeloceHR%';
  `);
  await prisma.$executeRawUnsafe(`
    UPDATE activity_logs
    SET details = REPLACE(REPLACE(REPLACE(REPLACE(details, 'Liam Mercer', 'Nikhil Vyas'), 'Elena Vance', 'Ashok Sharma'), 'VeloceHR', 'GeoHR'), 'Liam', 'Nikhil Vyas'),
        actor_name = REPLACE(REPLACE(REPLACE(actor_name, 'Liam Mercer', 'Nikhil Vyas'), 'Elena Vance', 'Ashok Sharma'), 'Liam', 'Nikhil Vyas')
    WHERE details LIKE '%Liam%' OR details LIKE '%Elena%' OR details LIKE '%VeloceHR%' OR actor_name LIKE '%Liam%' OR actor_name LIKE '%Elena%';
  `);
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

  // 14. Upsert GeoPlanet Inventory Masters (Units, Categories, Main Store, RBAC & Configurable Starter Items)
  const unitsSeed = [
    { name: 'Pieces', code: 'PCS' },
    { name: 'Boxes', code: 'BOX' },
    { name: 'Packets', code: 'PKT' },
    { name: 'Sets', code: 'SET' },
    { name: 'Rolls', code: 'ROL' },
    { name: 'Meters', code: 'MTR' },
    { name: 'Kilograms', code: 'KG' },
    { name: 'Litres', code: 'LTR' },
    { name: 'Bottles', code: 'BTL' },
    { name: 'Pairs', code: 'PR' },
    { name: 'Packs', code: 'PCK' },
  ];
  const unitMap = {};
  for (const u of unitsSeed) {
    const rec = await prisma.unitOfMeasure.upsert({
      where: { companyId_code: { companyId: geoplanet.id, code: u.code } },
      update: { name: u.name },
      create: { companyId: geoplanet.id, name: u.name, code: u.code },
    });
    unitMap[u.code] = rec;
  }

  const categoriesSeed = [
    { code: 'OFF-STAT', name: 'Office Stationery' },
    { code: 'PRT-SUP', name: 'Printing' },
    { code: 'IT-CONS', name: 'IT Accessories' },
    { code: 'ELEC-SUP', name: 'Electrical' },
    { code: 'HSK-SUP', name: 'Housekeeping' },
    { code: 'PANTRY', name: 'Pantry' },
    { code: 'GIS-MAP', name: 'GIS Equipment' },
    { code: 'FLD-SURV', name: 'Field Gear' },
    { code: 'UAV-TECH', name: 'Drone & UAV' },
    { code: 'ENV-SAMP', name: 'Lab & Sampling' },
    { code: 'WTR-TEST', name: 'Water Testing' },
    { code: 'FOR-PLNT', name: 'Plantation' },
    { code: 'SAFE-PPE', name: 'Safety & PPE' },
    { code: 'PRJ-CONS', name: 'Project Supplies' },
    { code: 'GEN-OFF', name: 'Office Supplies' },
  ];
  const catMap = {};
  for (const c of categoriesSeed) {
    const rec = await prisma.itemCategory.upsert({
      where: { companyId_code: { companyId: geoplanet.id, code: c.code } },
      update: { name: c.name },
      create: { companyId: geoplanet.id, code: c.code, name: c.name, description: `Configurable ${c.name} category` },
    });
    catMap[c.code] = rec;
  }

  const mainStore = await prisma.storeLocation.upsert({
    where: { companyId_code: { companyId: geoplanet.id, code: 'MAIN-STORE' } },
    update: { name: 'Main Office Store', type: 'MAIN_STORE', isDefault: true },
    create: {
      companyId: geoplanet.id,
      code: 'MAIN-STORE',
      name: 'Main Office Store',
      type: 'MAIN_STORE',
      address: 'Main Office Store (Configurable)',
      isDefault: true,
    },
  });

  // Inventory Roles x Modules Permission Matrix
  const invRoles = [
    'SUPER_ADMIN',
    'COMPANY_ADMIN',
    'INVENTORY_MANAGER',
    'STOREKEEPER',
    'PURCHASE_MANAGER',
    'DEPT_MANAGER',
    'PROJECT_MANAGER',
    'EMPLOYEE',
    'ACCOUNTANT',
    'AUDITOR_VIEWER',
  ];
  const invModules = [
    'dashboard',
    'items',
    'categories',
    'stock',
    'requests',
    'issues',
    'returns',
    'handovers',
    'clearances',
    'procurement',
    'suppliers',
    'expenditure',
    'reports',
    'settings',
  ];
  for (const role of invRoles) {
    for (const mod of invModules) {
      const full = ['SUPER_ADMIN', 'COMPANY_ADMIN'].includes(role);
      const isInvMgr = role === 'INVENTORY_MANAGER';
      const isStore = role === 'STOREKEEPER';
      const isPurch = role === 'PURCHASE_MANAGER';
      const isMgr = ['DEPT_MANAGER', 'PROJECT_MANAGER'].includes(role);
      const isAcct = role === 'ACCOUNTANT';
      const isEmp = role === 'EMPLOYEE';
      const perms = {
        canView: full || !isEmp || ['items', 'requests', 'issues', 'returns'].includes(mod),
        canCreate:
          full ||
          (isInvMgr && !['settings'].includes(mod)) ||
          (isStore && ['stock', 'issues', 'returns', 'handovers', 'procurement'].includes(mod)) ||
          (isPurch && ['procurement', 'suppliers', 'items'].includes(mod)) ||
          (isMgr && ['requests'].includes(mod)) ||
          (isEmp && ['requests'].includes(mod)),
        canEdit: full || isInvMgr || (isStore && ['stock', 'returns'].includes(mod)) || (isPurch && ['procurement', 'suppliers'].includes(mod)),
        canDelete: full || (isInvMgr && ['items', 'categories'].includes(mod)),
        canApprove: full || isInvMgr || (isMgr && ['requests'].includes(mod)) || (isPurch && ['procurement'].includes(mod)),
        canReject: full || isInvMgr || (isMgr && ['requests'].includes(mod)) || (isPurch && ['procurement'].includes(mod)),
        canReceive: full || isInvMgr || isStore || isPurch,
        canIssue: full || isInvMgr || isStore,
        canReturn: full || isInvMgr || isStore,
        canTransfer: full || isInvMgr || isStore,
        canAdjust: full || isInvMgr || isStore,
        canExport: full || isInvMgr || isPurch || isAcct || role === 'AUDITOR_VIEWER',
      };
      await prisma.rolePermission.upsert({
        where: { systemRole_module: { systemRole: role, module: mod } },
        update: perms,
        create: { systemRole: role, module: mod, ...perms },
      });
    }
  }

  // Configurable Starter Supplier & Starter Items (only if company has 0 suppliers/items so existing data is untouched)
  const existingSuppCount = await prisma.supplier.count({ where: { companyId: geoplanet.id } });
  let starterSupplier = await prisma.supplier.findFirst({ where: { companyId: geoplanet.id } });
  if (existingSuppCount === 0) {
    starterSupplier = await prisma.supplier.create({
      data: {
        companyId: geoplanet.id,
        name: 'Jaipur Office & Survey Mart (Sample)',
        companyName: 'Jaipur Office & Survey Mart',
        contactPerson: 'Configurable Contact',
        paymentTerms: 'Net 30',
        category: 'Office & Field Supplies',
        notes: 'Sample starter supplier record — edit or add your verified vendors.',
      },
    });
  }

  const starterItems = [
    { sku: 'GEO-STN-001', name: 'A4 Copier Paper (75 GSM, 500 Sheets)', cat: 'PRT-SUP', unit: 'PKT', type: 'CONSUMABLE', price: 295, qty: 40, reorder: 10 },
    { sku: 'GEO-STN-002', name: 'Ballpoint Pens (Blue Pack of 20)', cat: 'OFF-STAT', unit: 'PCK', type: 'CONSUMABLE', price: 180, qty: 25, reorder: 5 },
    { sku: 'GEO-IT-001', name: 'Wireless Optical Mouse', cat: 'IT-CONS', unit: 'PCS', type: 'RETURNABLE', price: 650, qty: 12, reorder: 3 },
    { sku: 'GEO-FLD-001', name: 'Handheld GPS Survey Unit', cat: 'GIS-MAP', unit: 'PCS', type: 'RETURNABLE', price: 18500, qty: 6, reorder: 2 },
    { sku: 'GEO-SAFE-001', name: 'Reflective Field Safety Vest', cat: 'SAFE-PPE', unit: 'PCS', type: 'RETURNABLE', price: 320, qty: 18, reorder: 5 },
    { sku: 'GEO-WTR-001', name: 'Water Sampling Sterile Bottles (Set of 10)', cat: 'WTR-TEST', unit: 'SET', type: 'CONSUMABLE', price: 850, qty: 8, reorder: 3 },
  ];

  for (const si of starterItems) {
    const existingItem = await prisma.inventoryItem.findUnique({
      where: { companyId_sku: { companyId: geoplanet.id, sku: si.sku } },
    });
    if (!existingItem) {
      const createdItem = await prisma.inventoryItem.create({
        data: {
          companyId: geoplanet.id,
          sku: si.sku,
          barcode: si.sku,
          name: si.name,
          description: 'Configurable starter item for GeoPlanet internal inventory.',
          categoryId: catMap[si.cat]?.id,
          unitId: unitMap[si.unit]?.id,
          itemType: si.type,
          purchasePrice: si.price,
          gstRate: 18,
          reorderLevel: si.reorder,
          minStock: 2,
          maxStock: 100,
          preferredSupplierId: starterSupplier?.id,
          defaultLocationId: mainStore.id,
        },
      });
      await prisma.stockBalance.create({
        data: {
          companyId: geoplanet.id,
          itemId: createdItem.id,
          locationId: mainStore.id,
          availableQty: si.qty,
        },
      });
      await prisma.stockMovement.create({
        data: {
          companyId: geoplanet.id,
          itemId: createdItem.id,
          locationId: mainStore.id,
          movementType: 'STOCK_IN',
          quantity: si.qty,
          unitCost: si.price,
          balanceAfter: si.qty,
          referenceType: 'INITIAL_SEED',
          referenceNumber: si.sku,
          remarks: 'Initial configurable starter stock',
        },
      });
    }
  }

  // 15. Rich Configurable Demo Dataset for GeoPlanet Inventory (Idempotent)
  const fieldStore = await prisma.storeLocation.upsert({
    where: { companyId_code: { companyId: geoplanet.id, code: 'FIELD-STORE' } },
    update: {},
    create: {
      companyId: geoplanet.id,
      code: 'FIELD-STORE',
      name: 'Jaipur Field Survey Store',
      type: 'FIELD_STORE',
      address: 'Jagatpura Field Dispatch Bay, Jaipur',
    },
  });
  const uavLab = await prisma.storeLocation.upsert({
    where: { companyId_code: { companyId: geoplanet.id, code: 'UAV-LAB' } },
    update: {},
    create: {
      companyId: geoplanet.id,
      code: 'UAV-LAB',
      name: 'UAV & GIS Equipment Room',
      type: 'PROJECT_STORE',
      address: '4th Floor, JTM Mall, Jaipur',
    },
  });

  const extraSuppliers = [
    { name: 'PinkCity IT & Peripherals (Sample)', category: 'IT & Networking', gstin: '08AABCP1234F1Z5', contactPerson: 'Rajesh Gupta', phone: '+91-9829000001' },
    { name: 'Aravalli GeoSurvey Instruments (Sample)', category: 'GIS & Survey Gear', gstin: '08AABCA5678K1Z2', contactPerson: 'Mahesh Verma', phone: '+91-9829000002' },
    { name: 'Rajasthan Safety & PPE Co. (Sample)', category: 'Safety & Field PPE', gstin: '08AABCR9012M1Z8', contactPerson: 'Suresh Meena', phone: '+91-9829000003' },
  ];
  for (const sup of extraSuppliers) {
    const exists = await prisma.supplier.findFirst({ where: { companyId: geoplanet.id, name: sup.name } });
    if (!exists) {
      await prisma.supplier.create({
        data: { companyId: geoplanet.id, ...sup, companyName: sup.name, paymentTerms: 'Net 30' },
      });
    }
  }
  const allSuppliers = await prisma.supplier.findMany({ where: { companyId: geoplanet.id } });
  const supIT = allSuppliers.find((s) => s.name.includes('PinkCity')) || starterSupplier;
  const supGeo = allSuppliers.find((s) => s.name.includes('Aravalli')) || starterSupplier;
  const supSafe = allSuppliers.find((s) => s.name.includes('Rajasthan Safety')) || starterSupplier;

  const extraItems = [
    { sku: 'GEO-PRT-002', name: 'HP LaserJet Toner Cartridge (88A)', cat: 'PRT-SUP', unit: 'PCS', type: 'CONSUMABLE', price: 3200, qty: 2, reorder: 4, loc: mainStore.id, sup: supIT?.id },
    { sku: 'GEO-STN-003', name: 'Spiral Field Survey Notebooks (Pack of 10)', cat: 'OFF-STAT', unit: 'PCK', type: 'CONSUMABLE', price: 450, qty: 18, reorder: 5, loc: mainStore.id, sup: starterSupplier?.id },
    { sku: 'GEO-UAV-001', name: 'UAV LiPo Flight Battery Pack (6S)', cat: 'UAV-TECH', unit: 'PCS', type: 'RETURNABLE', price: 14500, qty: 4, reorder: 2, loc: uavLab.id, sup: supGeo?.id },
    { sku: 'GEO-GIS-002', name: 'Laser Distance Meter (100m)', cat: 'GIS-MAP', unit: 'PCS', type: 'RETURNABLE', price: 6800, qty: 5, reorder: 2, loc: fieldStore.id, sup: supGeo?.id },
    { sku: 'GEO-SAFE-002', name: 'Field Survey Safety Helmet (Yellow)', cat: 'SAFE-PPE', unit: 'PCS', type: 'RETURNABLE', price: 420, qty: 14, reorder: 5, loc: fieldStore.id, sup: supSafe?.id },
    { sku: 'GEO-ENV-001', name: 'Soil Core Sampling Kit', cat: 'ENV-SAMP', unit: 'SET', type: 'RETURNABLE', price: 4200, qty: 3, reorder: 2, loc: fieldStore.id, sup: supGeo?.id },
    { sku: 'GEO-PAN-001', name: 'Office Tea & Coffee Premix (1 Kg)', cat: 'PANTRY', unit: 'KG', type: 'CONSUMABLE', price: 540, qty: 1, reorder: 3, loc: mainStore.id, sup: starterSupplier?.id },
    { sku: 'GEO-ELEC-001', name: 'Heavy Duty Extension Spike Guard (6-Socket)', cat: 'ELEC-SUP', unit: 'PCS', type: 'RETURNABLE', price: 780, qty: 0, reorder: 3, loc: mainStore.id, sup: supIT?.id },
  ];

  for (const ei of extraItems) {
    const exists = await prisma.inventoryItem.findUnique({ where: { companyId_sku: { companyId: geoplanet.id, sku: ei.sku } } });
    if (!exists) {
      const created = await prisma.inventoryItem.create({
        data: {
          companyId: geoplanet.id,
          sku: ei.sku,
          barcode: ei.sku,
          name: ei.name,
          description: 'Configurable demo item for GeoPlanet office & field operations.',
          categoryId: catMap[ei.cat]?.id,
          unitId: unitMap[ei.unit]?.id,
          itemType: ei.type,
          purchasePrice: ei.price,
          gstRate: 18,
          reorderLevel: ei.reorder,
          minStock: 2,
          maxStock: 50,
          preferredSupplierId: ei.sup,
          defaultLocationId: ei.loc,
        },
      });
      await prisma.stockBalance.create({
        data: {
          companyId: geoplanet.id,
          itemId: created.id,
          locationId: ei.loc,
          availableQty: ei.qty,
        },
      });
      if (ei.qty > 0) {
        await prisma.stockMovement.create({
          data: {
            companyId: geoplanet.id,
            itemId: created.id,
            locationId: ei.loc,
            movementType: 'STOCK_IN',
            quantity: ei.qty,
            unitCost: ei.price,
            balanceAfter: ei.qty,
            referenceType: 'DEMO_OPENING',
            referenceNumber: ei.sku,
            remarks: 'Configurable demo stock balance',
          },
        });
      }
    }
  }

  // Seed Sample Purchase Orders & GRNs across last 3 months if none exist
  const existingGrnCount = await prisma.goodsReceipt.count({ where: { companyId: geoplanet.id } });
  const adminUser = await prisma.user.findFirst({ where: { companyId: geoplanet.id, role: 'ADMIN' } });
  const empUser = await prisma.user.findFirst({ where: { companyId: geoplanet.id, role: 'EMPLOYEE' }, include: { employee: true } });
  const adminEmp = adminUser ? await prisma.employee.findFirst({ where: { userId: adminUser.id } }) : null;

  if (existingGrnCount === 0 && adminUser && supGeo && supIT) {
    const allItems = await prisma.inventoryItem.findMany({ where: { companyId: geoplanet.id } });
    const itemPaper = allItems.find((i) => i.sku === 'GEO-STN-001');
    const itemGps = allItems.find((i) => i.sku === 'GEO-FLD-001');
    const itemToner = allItems.find((i) => i.sku === 'GEO-PRT-002');
    const itemBattery = allItems.find((i) => i.sku === 'GEO-UAV-001');
    const now = new Date();

    const demoPurchases = [
      { poNo: 'PO-0001', grnNo: 'GRN-0001', sup: supIT, loc: mainStore, item: itemPaper, qty: 20, price: 295, daysAgo: 62, deliv: 'Vikram Logistics', inv: 'INV-2026-101' },
      { poNo: 'PO-0002', grnNo: 'GRN-0002', sup: supGeo, loc: uavLab, item: itemBattery, qty: 3, price: 14500, daysAgo: 34, deliv: 'BlueDart Express', inv: 'INV-2026-204' },
      { poNo: 'PO-0003', grnNo: 'GRN-0003', sup: supIT, loc: mainStore, item: itemToner, qty: 4, price: 3200, daysAgo: 10, deliv: 'Ramesh Courier', inv: 'INV-2026-312' },
    ];

    for (const dp of demoPurchases) {
      if (!dp.item) continue;
      const dt = new Date(now.getTime() - dp.daysAgo * 24 * 60 * 60 * 1000);
      const base = dp.qty * dp.price;
      const gst = Number((base * 0.18).toFixed(2));
      const total = Number((base + gst).toFixed(2));

      const po = await prisma.purchaseOrder.create({
        data: {
          companyId: geoplanet.id,
          poNo: dp.poNo,
          supplierId: dp.sup.id,
          locationId: dp.loc.id,
          orderDate: dt,
          status: 'RECEIVED',
          requestedByName: 'Ashok Sharma',
          orderedById: adminUser.id,
          approvedById: adminUser.id,
          subtotal: base,
          gstTotal: gst,
          totalAmount: total,
          lines: {
            create: [{ itemId: dp.item.id, orderedQty: dp.qty, receivedQty: dp.qty, unitPrice: dp.price, gstRate: 18, gstAmount: gst, lineTotal: total }],
          },
        },
        include: { lines: true },
      });

      await prisma.goodsReceipt.create({
        data: {
          companyId: geoplanet.id,
          grnNo: dp.grnNo,
          poId: po.id,
          supplierId: dp.sup.id,
          locationId: dp.loc.id,
          receiptDate: dt,
          invoiceNumber: dp.inv,
          requestedByName: 'Nikhil Vyas',
          purchasedByName: 'Ashok Sharma',
          deliveredBy: dp.deliv,
          receivedById: adminUser.id,
          verifiedById: adminUser.id,
          totalAcceptedAmount: total,
          lines: {
            create: [{ poLineId: po.lines[0].id, itemId: dp.item.id, orderedQty: dp.qty, receivedQty: dp.qty, acceptedQty: dp.qty, rejectedQty: 0, unitPrice: dp.price, gstRate: 18, gstAmount: gst, finalAmount: total }],
          },
        },
      });
    }

    // Open PO awaiting delivery
    if (itemGps) {
      await prisma.purchaseOrder.create({
        data: {
          companyId: geoplanet.id,
          poNo: 'PO-0004',
          supplierId: supGeo.id,
          locationId: fieldStore.id,
          status: 'ORDERED',
          requestedByName: 'Field Operations Lead',
          orderedById: adminUser.id,
          subtotal: 37000,
          gstTotal: 6660,
          totalAmount: 43660,
          remarks: 'Awaiting supplier dispatch',
          lines: {
            create: [{ itemId: itemGps.id, orderedQty: 2, unitPrice: 18500, gstRate: 18, gstAmount: 6660, lineTotal: 43660 }],
          },
        },
      });
    }
  }

  // Seed Sample Material Requests, Issues (with Upcoming & Overdue Returns) & Return Record
  const existingIssuesCount = await prisma.itemIssue.count({ where: { companyId: geoplanet.id } });
  if (existingIssuesCount === 0 && empUser?.employee && adminUser) {
    const allItems = await prisma.inventoryItem.findMany({ where: { companyId: geoplanet.id } });
    const itemPaper = allItems.find((i) => i.sku === 'GEO-STN-001');
    const itemGps = allItems.find((i) => i.sku === 'GEO-FLD-001');
    const itemMeter = allItems.find((i) => i.sku === 'GEO-GIS-002');
    const itemVest = allItems.find((i) => i.sku === 'GEO-SAFE-001');
    const itemMouse = allItems.find((i) => i.sku === 'GEO-IT-001');
    const projHary = await prisma.project.findFirst({ where: { companyId: geoplanet.id, code: 'GEO-HARY' } });
    const now = new Date();
    const threeDaysAgo = new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000);
    const threeDaysLater = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);

    // Pending & Approved Material Requests
    if (itemPaper && itemVest) {
      await prisma.materialRequest.create({
        data: {
          companyId: geoplanet.id,
          requestNo: 'REQ-0001',
          requestedById: empUser.id,
          employeeId: empUser.employee.id,
          departmentId: geoDepts.GIS.id,
          projectId: projHary?.id,
          priority: 'HIGH',
          purpose: 'Haryalo Rajasthan field plantation survey batch',
          status: 'PENDING_APPROVAL',
          items: {
            create: [
              { itemId: itemPaper.id, requestedQty: 3 },
              { itemId: itemVest.id, requestedQty: 2 },
            ],
          },
        },
      });
    }

    // Issue 1: Overdue returnable (GPS Unit) + Consumable (Paper) to Nikhil Vyas
    if (itemGps && itemPaper) {
      const iss1 = await prisma.itemIssue.create({
        data: {
          companyId: geoplanet.id,
          issueNo: 'ISS-0001',
          employeeId: empUser.employee.id,
          departmentId: geoDepts.GIS.id,
          projectId: projHary?.id,
          locationId: mainStore.id,
          issuedById: adminUser.id,
          approvedById: adminUser.id,
          issueDate: new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000),
          expectedReturnDate: threeDaysAgo,
          employeeAcknowledged: true,
          acknowledgedAt: new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000),
          remarks: 'Issued for Haryalo Rajasthan geo-tagging survey',
          lines: {
            create: [
              { itemId: itemPaper.id, itemType: 'CONSUMABLE', requestedQty: 5, issuedQty: 5, status: 'ISSUED' },
              { itemId: itemGps.id, itemType: 'RETURNABLE', serialNumber: 'GPS-JP-104', requestedQty: 1, issuedQty: 1, status: 'OVERDUE', expectedReturnDate: threeDaysAgo },
            ],
          },
        },
      });
      await prisma.stockBalance.updateMany({ where: { itemId: itemGps.id, locationId: mainStore.id }, data: { availableQty: { decrement: 1 }, issuedQty: { increment: 1 } } });
      await prisma.stockBalance.updateMany({ where: { itemId: itemPaper.id, locationId: mainStore.id }, data: { availableQty: { decrement: 5 } } });
      await prisma.stockMovement.createMany({
        data: [
          { companyId: geoplanet.id, itemId: itemPaper.id, locationId: mainStore.id, movementType: 'ISSUE_CONSUMABLE', quantity: 5, unitCost: 295, balanceAfter: 35, referenceType: 'ITEM_ISSUE', referenceId: iss1.id, referenceNumber: 'ISS-0001', performedById: adminUser.id, employeeId: empUser.employee.id, departmentId: geoDepts.GIS.id, projectId: projHary?.id, remarks: 'Issued for survey batch' },
          { companyId: geoplanet.id, itemId: itemGps.id, locationId: mainStore.id, movementType: 'ISSUE_RETURNABLE', quantity: 1, unitCost: 18500, balanceAfter: 5, referenceType: 'ITEM_ISSUE', referenceId: iss1.id, referenceNumber: 'ISS-0001', performedById: adminUser.id, employeeId: empUser.employee.id, departmentId: geoDepts.GIS.id, projectId: projHary?.id, remarks: 'GPS custody issued' },
        ],
      });
    }

    // Issue 2: Upcoming Return (Laser Distance Meter) + Returned/Partial (Safety Vests)
    if (itemMeter && itemVest && adminEmp) {
      const iss2 = await prisma.itemIssue.create({
        data: {
          companyId: geoplanet.id,
          issueNo: 'ISS-0002',
          employeeId: empUser.employee.id,
          departmentId: geoDepts.FLD.id,
          projectId: projHary?.id,
          locationId: fieldStore.id,
          issuedById: adminUser.id,
          issueDate: new Date(now.getTime() - 4 * 24 * 60 * 60 * 1000),
          expectedReturnDate: threeDaysLater,
          employeeAcknowledged: false,
          lines: {
            create: [
              { itemId: itemMeter.id, itemType: 'RETURNABLE', serialNumber: 'LDM-208', requestedQty: 1, issuedQty: 1, status: 'RETURN_DUE_SOON', expectedReturnDate: threeDaysLater },
              { itemId: itemVest.id, itemType: 'RETURNABLE', requestedQty: 2, issuedQty: 2, returnedQty: 1, status: 'PARTIALLY_RETURNED', expectedReturnDate: threeDaysLater },
            ],
          },
        },
        include: { lines: true },
      });
      const vestLine = iss2.lines.find((l) => l.itemId === itemVest.id);
      if (vestLine) {
        await prisma.itemReturn.create({
          data: {
            companyId: geoplanet.id,
            returnNo: 'RET-0001',
            issueId: iss2.id,
            issueLineId: vestLine.id,
            employeeId: empUser.employee.id,
            itemId: itemVest.id,
            locationId: fieldStore.id,
            returnQty: 1,
            acceptedQty: 1,
            condition: 'GOOD',
            receivedById: adminUser.id,
            remarks: 'Partial return of 1 safety vest in good condition',
          },
        });
      }
      if (itemMouse) {
        await prisma.itemIssue.create({
          data: {
            companyId: geoplanet.id,
            issueNo: 'ISS-0003',
            employeeId: adminEmp.id,
            departmentId: geoDepts.SWE.id,
            locationId: mainStore.id,
            issuedById: adminUser.id,
            employeeAcknowledged: true,
            lines: {
              create: [{ itemId: itemMouse.id, itemType: 'RETURNABLE', requestedQty: 1, issuedQty: 1, status: 'ISSUED', expectedReturnDate: threeDaysLater }],
            },
          },
        });
      }
    }
  }

  // 16. Additional Office Categories, Assets, Maintenance & Damage, Notifications & Activity Logs
  const extraOfficeCats = [
    { code: 'ELECTRONICS', name: 'Electronics' },
    { code: 'FURNITURE', name: 'Furniture' },
    { code: 'STATIONERY', name: 'Stationery' },
    { code: 'IT-EQUIP', name: 'IT Equipment' },
    { code: 'MAINT-ITEM', name: 'Maintenance Items' },
  ];
  for (const c of extraOfficeCats) {
    catMap[c.code] = await prisma.itemCategory.upsert({
      where: { companyId_code: { companyId: geoplanet.id, code: c.code } },
      update: { name: c.name },
      create: { companyId: geoplanet.id, code: c.code, name: c.name, description: `Office ${c.name} category` },
    });
  }

  const officeAssets = [
    { sku: 'OFF-FURN-001', name: 'Ergonomic Mesh Office Chair', cat: 'FURNITURE', unit: 'PCS', type: 'RETURNABLE', price: 7800, qty: 16, damaged: 1, reorder: 4 },
    { sku: 'OFF-IT-002', name: 'Dell 24-inch IPS Monitor', cat: 'IT-EQUIP', unit: 'PCS', type: 'RETURNABLE', price: 13500, qty: 9, damaged: 1, reorder: 3 },
    { sku: 'OFF-ELC-001', name: 'APC 1100VA Line-Interactive UPS', cat: 'ELECTRONICS', unit: 'PCS', type: 'RETURNABLE', price: 6200, qty: 7, damaged: 0, reorder: 2 },
    { sku: 'OFF-MNT-001', name: 'Bosch Cordless Drill & Maintenance Kit', cat: 'MAINT-ITEM', unit: 'SET', type: 'RETURNABLE', price: 4850, qty: 2, damaged: 0, reorder: 2 },
  ];

  for (const oa of officeAssets) {
    const exists = await prisma.inventoryItem.findUnique({ where: { companyId_sku: { companyId: geoplanet.id, sku: oa.sku } } });
    if (!exists) {
      const created = await prisma.inventoryItem.create({
        data: {
          companyId: geoplanet.id,
          sku: oa.sku,
          barcode: oa.sku,
          name: oa.name,
          description: 'Internal office asset & maintenance inventory.',
          categoryId: catMap[oa.cat]?.id,
          unitId: unitMap[oa.unit]?.id,
          itemType: oa.type,
          purchasePrice: oa.price,
          gstRate: 18,
          reorderLevel: oa.reorder,
          minStock: 2,
          maxStock: 40,
          preferredSupplierId: supIT?.id || starterSupplier?.id,
          defaultLocationId: mainStore.id,
        },
      });
      await prisma.stockBalance.create({
        data: {
          companyId: geoplanet.id,
          itemId: created.id,
          locationId: mainStore.id,
          availableQty: oa.qty,
          damagedQty: oa.damaged,
        },
      });
      await prisma.stockMovement.create({
        data: {
          companyId: geoplanet.id,
          itemId: created.id,
          locationId: mainStore.id,
          movementType: 'STOCK_IN',
          quantity: oa.qty,
          unitCost: oa.price,
          balanceAfter: oa.qty,
          referenceType: 'INITIAL_SEED',
          referenceNumber: oa.sku,
          remarks: 'Initial office asset stock',
        },
      });
    }
  }

  // Maintenance & Damage Tickets
  const existingMaint = await prisma.maintenanceRecord.count({ where: { companyId: geoplanet.id } });
  if (existingMaint === 0) {
    const chair = await prisma.inventoryItem.findUnique({ where: { companyId_sku: { companyId: geoplanet.id, sku: 'OFF-FURN-001' } } });
    const monitor = await prisma.inventoryItem.findUnique({ where: { companyId_sku: { companyId: geoplanet.id, sku: 'OFF-IT-002' } } });
    const gps = await prisma.inventoryItem.findUnique({ where: { companyId_sku: { companyId: geoplanet.id, sku: 'GEO-FLD-001' } } });

    const maintSeed = [
      { ticketNo: 'MNT-0001', item: chair, loc: mainStore, qty: 1, desc: 'Hydraulic gas lift cylinder replacement required', status: 'IN_REPAIR', est: 1200, act: 950, vendor: 'Jaipur Office Furniture Care' },
      { ticketNo: 'MNT-0002', item: monitor, loc: mainStore, qty: 1, desc: 'HDMI port loose / flickering display on workstation #4', status: 'REPORTED', est: 2400, act: 0, vendor: 'PinkCity IT & Peripherals' },
      { ticketNo: 'MNT-0003', item: gps, loc: fieldStore, qty: 1, desc: 'Antenna calibration & waterproof seal servicing', status: 'REPAIRED', est: 1800, act: 1650, vendor: 'Aravalli GeoSurvey Instruments' },
    ];
    for (const ms of maintSeed) {
      if (!ms.item) continue;
      await prisma.maintenanceRecord.create({
        data: {
          companyId: geoplanet.id,
          ticketNo: ms.ticketNo,
          itemId: ms.item.id,
          locationId: ms.loc.id,
          quantity: ms.qty,
          issueDescription: ms.desc,
          repairStatus: ms.status,
          estimatedCost: ms.est,
          actualCost: ms.act,
          vendorName: ms.vendor,
          reportedById: adminUser?.id || null,
          completedAt: ms.status === 'REPAIRED' ? new Date() : null,
        },
      });
    }
  }

  // Inventory Notifications (Low stock, Pending returns, Maintenance, Purchase updates)
  if (adminUser) {
    const invNotifCount = await prisma.notification.count({
      where: { userId: adminUser.id, title: { in: ['Low Stock Alert', 'Pending Asset Return', 'Maintenance Reminder', 'Purchase Order Received'] } },
    });
    if (invNotifCount === 0) {
      await prisma.notification.createMany({
        data: [
          { userId: adminUser.id, title: 'Low Stock Alert', message: 'HP LaserJet Toner Cartridge (88A) is below reorder level (2 left).', type: 'SYSTEM', link: '/admin/stock' },
          { userId: adminUser.id, title: 'Pending Asset Return', message: 'Handheld GPS Survey Unit (ISS-0001) return is overdue.', type: 'SYSTEM', link: '/admin/returns' },
          { userId: adminUser.id, title: 'Maintenance Reminder', message: 'MNT-0002: Dell 24-inch IPS Monitor reported for display port repair.', type: 'SYSTEM', link: '/admin/maintenance' },
          { userId: adminUser.id, title: 'Purchase Order Received', message: 'GRN-0003 received for HP LaserJet Toner Cartridge (₹15,104).', type: 'SYSTEM', link: '/admin/purchases' },
        ],
      });
    }
  }

  // 17. Seed Additional Office Staff (Basic Directory) + Laptops, Desktops, Printers, Keyboards & Allocations with Purposes
  const staffPasswordHash = await bcrypt.hash('Employee@123', 10);
  const extraStaff = [
    { code: 'GEO-0003', email: 'priya.nair@geoplanet.demo', firstName: 'Priya', lastName: 'Nair', desig: 'GIS Analyst', dept: geoDepts.GIS.id },
    { code: 'GEO-0004', email: 'rahul.verma@geoplanet.demo', firstName: 'Rahul', lastName: 'Verma', desig: 'Senior Software Engineer', dept: geoDepts.SWE.id },
    { code: 'GEO-0005', email: 'sneha.patel@geoplanet.demo', firstName: 'Sneha', lastName: 'Patel', desig: 'Field Coordinator', dept: geoDepts.FLD.id },
  ];
  const staffMap = {};
  for (const st of extraStaff) {
    const u = await prisma.user.upsert({
      where: { email: st.email },
      update: { companyId: geoplanet.id },
      create: { email: st.email, passwordHash: staffPasswordHash, role: 'EMPLOYEE', systemRole: 'EMPLOYEE', companyId: geoplanet.id },
    });
    staffMap[st.code] = await prisma.employee.upsert({
      where: { email: st.email },
      update: { departmentId: st.dept, companyId: geoplanet.id },
      create: {
        companyId: geoplanet.id,
        employeeCode: st.code,
        userId: u.id,
        departmentId: st.dept,
        firstName: st.firstName,
        lastName: st.lastName,
        email: st.email,
        designation: st.desig,
        workLocation: 'Jaipur HQ',
        status: 'ACTIVE',
      },
    });
  }

  const itHardware = [
    { sku: 'IT-LPT-LEN-01', name: 'Lenovo ThinkPad E14 Laptop', brand: 'Lenovo', model: 'ThinkPad E14 Gen 5', serial: 'PF4LEN001', cat: 'IT-EQUIP', unit: 'PCS', type: 'RETURNABLE', price: 62500, qty: 7, issued: 3, reorder: 2 },
    { sku: 'IT-DSK-DEL-01', name: 'Dell OptiPlex 7010 Desktop', brand: 'Dell', model: 'OptiPlex 7010', serial: 'DL7010-991', cat: 'IT-EQUIP', unit: 'PCS', type: 'RETURNABLE', price: 48000, qty: 5, issued: 0, reorder: 2 },
    { sku: 'IT-PRT-HP-01', name: 'HP LaserJet Pro MFP Printer', brand: 'HP', model: 'MFP M226dw', serial: 'HP-MFP-302', cat: 'IT-EQUIP', unit: 'PCS', type: 'RETURNABLE', price: 24500, qty: 3, issued: 0, reorder: 1 },
    { sku: 'IT-KBM-LOG-01', name: 'Logitech MK270 Wireless Keyboard & Mouse', brand: 'Logitech', model: 'MK270 Combo', serial: null, cat: 'IT-CONS', unit: 'SET', type: 'RETURNABLE', price: 1450, qty: 12, issued: 0, reorder: 4 },
  ];
  for (const hw of itHardware) {
    const exists = await prisma.inventoryItem.findUnique({ where: { companyId_sku: { companyId: geoplanet.id, sku: hw.sku } } });
    if (!exists) {
      const created = await prisma.inventoryItem.create({
        data: {
          companyId: geoplanet.id,
          sku: hw.sku,
          barcode: hw.sku,
          name: hw.name,
          brand: hw.brand,
          model: hw.model,
          serialNumber: hw.serial,
          purchaseDate: new Date('2026-09-15T00:00:00.000Z'),
          warrantyExpiry: new Date('2028-09-15T00:00:00.000Z'),
          categoryId: catMap[hw.cat]?.id,
          unitId: unitMap[hw.unit]?.id,
          itemType: hw.type,
          purchasePrice: hw.price,
          gstRate: 18,
          reorderLevel: hw.reorder,
          minStock: 1,
          maxStock: 25,
          preferredSupplierId: supIT?.id || starterSupplier?.id,
          defaultLocationId: mainStore.id,
        },
      });
      await prisma.stockBalance.create({
        data: { companyId: geoplanet.id, itemId: created.id, locationId: mainStore.id, availableQty: hw.qty, issuedQty: hw.issued },
      });
      await prisma.stockMovement.create({
        data: {
          companyId: geoplanet.id,
          itemId: created.id,
          locationId: mainStore.id,
          movementType: 'STOCK_IN',
          quantity: hw.qty + hw.issued,
          unitCost: hw.price,
          previousStock: 0,
          balanceAfter: hw.qty + hw.issued,
          referenceType: 'INITIAL_SEED',
          referenceNumber: hw.sku,
          remarks: `Initial office stock (${hw.brand} ${hw.model})`,
        },
      });
    }
  }

  // Seed Laptop Allocations with distinct Purposes (Development Work, Work From Home, Client Project)
  const laptopItem = await prisma.inventoryItem.findUnique({ where: { companyId_sku: { companyId: geoplanet.id, sku: 'IT-LPT-LEN-01' } } });
  const existingLaptopIss = await prisma.itemIssue.findFirst({ where: { companyId: geoplanet.id, issueNo: 'ISS-0004' } });
  if (laptopItem && !existingLaptopIss && adminUser && staffMap['GEO-0004']) {
    const due30 = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    await prisma.itemIssue.create({
      data: {
        companyId: geoplanet.id,
        issueNo: 'ISS-0004',
        employeeId: staffMap['GEO-0004'].id,
        departmentId: geoDepts.SWE.id,
        locationId: mainStore.id,
        issuedById: adminUser.id,
        purpose: 'Development Work',
        expectedReturnDate: due30,
        employeeAcknowledged: true,
        remarks: 'Primary engineering workstation',
        lines: {
          create: [{ itemId: laptopItem.id, itemType: 'RETURNABLE', serialNumber: 'PF4LEN-DEV-01', requestedQty: 1, issuedQty: 1, status: 'ISSUED', expectedReturnDate: due30 }],
        },
      },
    });
    if (staffMap['GEO-0003']) {
      await prisma.itemIssue.create({
        data: {
          companyId: geoplanet.id,
          issueNo: 'ISS-0005',
          employeeId: staffMap['GEO-0003'].id,
          departmentId: geoDepts.GIS.id,
          locationId: mainStore.id,
          issuedById: adminUser.id,
          purpose: 'Client Project',
          expectedReturnDate: due30,
          employeeAcknowledged: true,
          remarks: 'GIS spatial analytics client delivery',
          lines: {
            create: [{ itemId: laptopItem.id, itemType: 'RETURNABLE', serialNumber: 'PF4LEN-GIS-02', requestedQty: 1, issuedQty: 1, status: 'ISSUED', expectedReturnDate: due30 }],
          },
        },
      });
    }
    if (staffMap['GEO-0005']) {
      await prisma.itemIssue.create({
        data: {
          companyId: geoplanet.id,
          issueNo: 'ISS-0006',
          employeeId: staffMap['GEO-0005'].id,
          departmentId: geoDepts.FLD.id,
          locationId: mainStore.id,
          issuedById: adminUser.id,
          purpose: 'Work From Home',
          expectedReturnDate: due30,
          employeeAcknowledged: true,
          remarks: 'Remote field coordination laptop',
          lines: {
            create: [{ itemId: laptopItem.id, itemType: 'RETURNABLE', serialNumber: 'PF4LEN-FLD-03', requestedQty: 1, issuedQty: 1, status: 'ISSUED', expectedReturnDate: due30 }],
          },
        },
      });
    }
  }

  // 18. Comprehensive Interconnected Demo Dataset (18 Staff, Stock Transfers/Counts/Adjustments, Clearances, Handovers, Purchase Returns & Audit Logs)
  const moreStaff = [
    { code: 'GEO-0006', email: 'amit.joshi@geoplanet.demo', firstName: 'Amit', lastName: 'Joshi', phone: '+91-98290-11006', desig: 'GIS Developer', dept: geoDepts.GIS.id, status: 'ACTIVE' },
    { code: 'GEO-0007', email: 'kavita.mehta@geoplanet.demo', firstName: 'Kavita', lastName: 'Mehta', phone: '+91-98290-11007', desig: 'AI/ML Engineer', dept: geoDepts.AIML.id, status: 'ACTIVE' },
    { code: 'GEO-0008', email: 'rohit.rathore@geoplanet.demo', firstName: 'Rohit', lastName: 'Rathore', phone: '+91-98290-11008', desig: 'Remote Sensing Analyst', dept: geoDepts.RS.id, status: 'ACTIVE' },
    { code: 'GEO-0009', email: 'pooja.singh@geoplanet.demo', firstName: 'Pooja', lastName: 'Singh', phone: '+91-98290-11009', desig: 'UI/UX Designer', dept: geoDepts.UIUX.id, status: 'ACTIVE' },
    { code: 'GEO-0010', email: 'vikram.chouhan@geoplanet.demo', firstName: 'Vikram', lastName: 'Chouhan', phone: '+91-98290-11010', desig: 'Project Manager', dept: geoDepts.PM.id, status: 'ACTIVE' },
    { code: 'GEO-0011', email: 'anjali.gupta@geoplanet.demo', firstName: 'Anjali', lastName: 'Gupta', phone: '+91-98290-11011', desig: 'QA Engineer', dept: geoDepts.QA.id, status: 'ACTIVE' },
    { code: 'GEO-0012', email: 'deepak.agarwal@geoplanet.demo', firstName: 'Deepak', lastName: 'Agarwal', phone: '+91-98290-11012', desig: 'Backend Developer', dept: geoDepts.SWE.id, status: 'ACTIVE' },
    { code: 'GEO-0013', email: 'meera.kulkarni@geoplanet.demo', firstName: 'Meera', lastName: 'Kulkarni', phone: '+91-98290-11013', desig: 'HR Executive', dept: geoDepts.HRA.id, status: 'ACTIVE' },
    { code: 'GEO-0014', email: 'arjun.shekhawat@geoplanet.demo', firstName: 'Arjun', lastName: 'Shekhawat', phone: '+91-98290-11014', desig: 'Survey Executive', dept: geoDepts.FLD.id, status: 'ACTIVE' },
    { code: 'GEO-0015', email: 'neha.bhatia@geoplanet.demo', firstName: 'Neha', lastName: 'Bhatia', phone: '+91-98290-11015', desig: 'Frontend Developer', dept: geoDepts.SWE.id, status: 'ACTIVE' },
    { code: 'GEO-0016', email: 'sanjay.tiwari@geoplanet.demo', firstName: 'Sanjay', lastName: 'Tiwari', phone: '+91-98290-11016', desig: 'Field Manager', dept: geoDepts.FLD.id, status: 'ACTIVE' },
    { code: 'GEO-0017', email: 'karan.malhotra@geoplanet.demo', firstName: 'Karan', lastName: 'Malhotra', phone: '+91-98290-11017', desig: 'Associate Software Engineer', dept: geoDepts.SWE.id, status: 'INACTIVE' },
  ];

  for (const st of moreStaff) {
    const u = await prisma.user.upsert({
      where: { email: st.email },
      update: { companyId: geoplanet.id, isActive: st.status === 'ACTIVE' },
      create: { email: st.email, passwordHash: staffPasswordHash, role: 'EMPLOYEE', systemRole: 'EMPLOYEE', companyId: geoplanet.id, isActive: st.status === 'ACTIVE' },
    });
    staffMap[st.code] = await prisma.employee.upsert({
      where: { email: st.email },
      update: { departmentId: st.dept, companyId: geoplanet.id, phone: st.phone, status: st.status },
      create: {
        companyId: geoplanet.id,
        employeeCode: st.code,
        userId: u.id,
        departmentId: st.dept,
        firstName: st.firstName,
        lastName: st.lastName,
        email: st.email,
        phone: st.phone,
        designation: st.desig,
        workLocation: 'Jaipur HQ',
        status: st.status,
      },
    });
  }

  // Extra Store Location (IT Store & Stationery Store)
  const itStore = await prisma.storeLocation.upsert({
    where: { companyId_code: { companyId: geoplanet.id, code: 'IT-STORE' } },
    update: {},
    create: { companyId: geoplanet.id, code: 'IT-STORE', name: 'IT Store', type: 'SECONDARY_STORE', address: 'IT Server & Hardware Bay, Jaipur' },
  });

  // Interconnected Stock Transfers, Adjustments & Physical Counts (idempotent)
  const monitorItem = await prisma.inventoryItem.findUnique({ where: { companyId_sku: { companyId: geoplanet.id, sku: 'OFF-IT-002' } } });
  const kbItem = await prisma.inventoryItem.findUnique({ where: { companyId_sku: { companyId: geoplanet.id, sku: 'IT-KBM-LOG-01' } } });
  const chairItem = await prisma.inventoryItem.findUnique({ where: { companyId_sku: { companyId: geoplanet.id, sku: 'OFF-FURN-001' } } });
  const paperItem = await prisma.inventoryItem.findUnique({ where: { companyId_sku: { companyId: geoplanet.id, sku: 'GEO-STN-001' } } });
  const penItem = await prisma.inventoryItem.findUnique({ where: { companyId_sku: { companyId: geoplanet.id, sku: 'GEO-STN-002' } } });

  if (adminUser && monitorItem && kbItem && chairItem && paperItem) {
    const trfExists = await prisma.stockTransfer.findUnique({ where: { companyId_transferNo: { companyId: geoplanet.id, transferNo: 'TRF-0001' } } });
    if (!trfExists) {
      await prisma.stockTransfer.create({
        data: { companyId: geoplanet.id, transferNo: 'TRF-0001', fromLocationId: mainStore.id, toLocationId: itStore.id, itemId: kbItem.id, quantity: 4, transferredById: adminUser.id, remarks: 'Moved 4 keyboard-mouse sets to IT Store for onboarding' },
      });
      await prisma.stockBalance.updateMany({ where: { itemId: kbItem.id, locationId: mainStore.id }, data: { availableQty: { decrement: 4 } } });
      await prisma.stockBalance.upsert({
        where: { itemId_locationId: { itemId: kbItem.id, locationId: itStore.id } },
        update: { availableQty: { increment: 4 } },
        create: { companyId: geoplanet.id, itemId: kbItem.id, locationId: itStore.id, availableQty: 4 },
      });
      await prisma.stockMovement.createMany({
        data: [
          { companyId: geoplanet.id, itemId: kbItem.id, locationId: mainStore.id, movementType: 'TRANSFER_OUT', quantity: 4, previousStock: 12, balanceAfter: 8, referenceType: 'STOCK_TRANSFER', referenceNumber: 'TRF-0001', performedById: adminUser.id, remarks: 'Transferred to IT Store' },
          { companyId: geoplanet.id, itemId: kbItem.id, locationId: itStore.id, movementType: 'TRANSFER_IN', quantity: 4, previousStock: 0, balanceAfter: 4, referenceType: 'STOCK_TRANSFER', referenceNumber: 'TRF-0001', performedById: adminUser.id, remarks: 'Received from Main Office Store' },
        ],
      });
    }

    const adjExists = await prisma.stockAdjustment.findUnique({ where: { companyId_adjustmentNo: { companyId: geoplanet.id, adjustmentNo: 'ADJ-0001' } } });
    if (!adjExists) {
      await prisma.stockAdjustment.create({
        data: { companyId: geoplanet.id, adjustmentNo: 'ADJ-0001', locationId: mainStore.id, itemId: paperItem.id, adjustmentType: 'ADD', quantity: 5, reason: 'Found 5 unopened reams during shelf audit', authorizedById: adminUser.id },
      });
      await prisma.stockBalance.updateMany({ where: { itemId: paperItem.id, locationId: mainStore.id }, data: { availableQty: { increment: 5 } } });
      await prisma.stockMovement.create({
        data: { companyId: geoplanet.id, itemId: paperItem.id, locationId: mainStore.id, movementType: 'ADJUSTMENT_ADD', quantity: 5, previousStock: 35, balanceAfter: 40, referenceType: 'STOCK_ADJUSTMENT', referenceNumber: 'ADJ-0001', performedById: adminUser.id, remarks: 'Shelf audit reconciliation (+5)' },
      });
    }

    const cntExists = await prisma.stockCount.findUnique({ where: { companyId_countNo: { companyId: geoplanet.id, countNo: 'CNT-0001' } } });
    if (!cntExists) {
      await prisma.stockCount.create({
        data: { companyId: geoplanet.id, countNo: 'CNT-0001', locationId: mainStore.id, itemId: monitorItem.id, systemQty: 9, countedQty: 9, varianceQty: 0, countedById: adminUser.id, remarks: 'Monthly IT physical verification matched' },
      });
    }

    // Additional Allocations (multiple items to multiple employees)
    const iss7Exists = await prisma.itemIssue.findUnique({ where: { companyId_issueNo: { companyId: geoplanet.id, issueNo: 'ISS-0007' } } });
    if (!iss7Exists && staffMap['GEO-0006'] && staffMap['GEO-0007'] && staffMap['GEO-0010']) {
      const due15 = new Date(Date.now() + 15 * 24 * 60 * 60 * 1000);
      const iss7 = await prisma.itemIssue.create({
        data: {
          companyId: geoplanet.id,
          issueNo: 'ISS-0007',
          employeeId: staffMap['GEO-0006'].id,
          departmentId: geoDepts.GIS.id,
          locationId: mainStore.id,
          issuedById: adminUser.id,
          purpose: 'Development Work',
          expectedReturnDate: due15,
          employeeAcknowledged: true,
          remarks: 'Dual monitor + ergonomic chair setup',
          lines: {
            create: [
              { itemId: monitorItem.id, itemType: 'RETURNABLE', serialNumber: 'MON-DEL-401', requestedQty: 1, issuedQty: 1, status: 'ISSUED', expectedReturnDate: due15 },
              { itemId: chairItem.id, itemType: 'RETURNABLE', serialNumber: 'CHR-ERG-112', requestedQty: 1, issuedQty: 1, status: 'ISSUED', expectedReturnDate: due15 },
            ],
          },
        },
        include: { lines: true },
      });
      await prisma.stockBalance.updateMany({ where: { itemId: monitorItem.id, locationId: mainStore.id }, data: { availableQty: { decrement: 1 }, issuedQty: { increment: 1 } } });
      await prisma.stockBalance.updateMany({ where: { itemId: chairItem.id, locationId: mainStore.id }, data: { availableQty: { decrement: 1 }, issuedQty: { increment: 1 } } });

      // Handover 1 monitor from Amit (GEO-0006) to Kavita (GEO-0007)
      const monLine = iss7.lines.find((l) => l.itemId === monitorItem.id);
      if (monLine) {
        await prisma.itemHandover.create({
          data: { companyId: geoplanet.id, handoverNo: 'HND-0001', issueLineId: monLine.id, itemId: monitorItem.id, fromEmployeeId: staffMap['GEO-0006'].id, toEmployeeId: staffMap['GEO-0007'].id, quantity: 1, approvedById: adminUser.id, remarks: 'Reassigned monitor to AI/ML desk' },
        });
      }

      // Stationary + Keyboard issue to Project Manager Vikram (GEO-0010)
      if (penItem) {
        await prisma.itemIssue.create({
          data: {
            companyId: geoplanet.id,
            issueNo: 'ISS-0008',
            employeeId: staffMap['GEO-0010'].id,
            departmentId: geoDepts.PM.id,
            locationId: mainStore.id,
            issuedById: adminUser.id,
            purpose: 'Office Work',
            expectedReturnDate: due15,
            employeeAcknowledged: true,
            lines: {
              create: [
                { itemId: kbItem.id, itemType: 'RETURNABLE', serialNumber: 'KBM-LOG-08', requestedQty: 1, issuedQty: 1, status: 'ISSUED', expectedReturnDate: due15 },
                { itemId: penItem.id, itemType: 'CONSUMABLE', requestedQty: 2, issuedQty: 2, status: 'ISSUED' },
              ],
            },
          },
        });
        await prisma.stockBalance.updateMany({ where: { itemId: kbItem.id, locationId: mainStore.id }, data: { availableQty: { decrement: 1 }, issuedQty: { increment: 1 } } });
        await prisma.stockBalance.updateMany({ where: { itemId: penItem.id, locationId: mainStore.id }, data: { availableQty: { decrement: 2 } } });
      }
    }

    // Pending & Approved Material Requests
    const req2Exists = await prisma.materialRequest.findUnique({ where: { companyId_requestNo: { companyId: geoplanet.id, requestNo: 'REQ-0002' } } });
    if (!req2Exists && staffMap['GEO-0011'] && staffMap['GEO-0012']) {
      await prisma.materialRequest.create({
        data: {
          companyId: geoplanet.id,
          requestNo: 'REQ-0002',
          requestedById: staffMap['GEO-0011'].userId,
          employeeId: staffMap['GEO-0011'].id,
          departmentId: geoDepts.QA.id,
          priority: 'NORMAL',
          purpose: 'QA workstation peripheral upgrade',
          status: 'APPROVED',
          reviewedById: adminUser.id,
          reviewedAt: new Date(),
          reviewComment: 'Approved for store issue',
          items: { create: [{ itemId: kbItem.id, requestedQty: 1, approvedQty: 1 }] },
        },
      });
    }

    // Purchase with Pending Payment + Supplier Purchase Return
    const prtExists = await prisma.purchaseReturn.findUnique({ where: { companyId_returnNo: { companyId: geoplanet.id, returnNo: 'PRT-0001' } } });
    if (!prtExists && supIT) {
      await prisma.purchaseReturn.create({
        data: { companyId: geoplanet.id, returnNo: 'PRT-0001', supplierId: supIT.id, locationId: mainStore.id, itemId: kbItem.id, quantity: 1, unitPrice: 1450, totalAmount: 1450, reason: 'Defective wireless receiver on arrival', processedById: adminUser.id },
      });
      await prisma.goodsReceipt.updateMany({
        where: { companyId: geoplanet.id, grnNo: 'GRN-0002' },
        data: { paymentStatus: 'PENDING', paidAmount: 0, paymentMethod: 'Bank Transfer' },
      });
    }

    // Employee Exit Clearances (1 Cleared, 1 Hold)
    const clrCount = await prisma.employeeClearance.count({ where: { companyId: geoplanet.id } });
    if (clrCount === 0 && staffMap['GEO-0017']) {
      await prisma.employeeClearance.createMany({
        data: [
          { companyId: geoplanet.id, employeeId: staffMap['GEO-0017'].id, status: 'CLEARED', unreturnedCount: 0, overdueCount: 0, damagedCount: 0, lostCount: 0, verifiedById: adminUser.id, verifiedAt: new Date(), remarks: 'All IT assets returned in good condition' },
        ],
      });
    }

    // Audit Activity Logs
    const logCount = await prisma.activityLog.count({ where: { companyId: geoplanet.id } });
    if (logCount < 6) {
      await prisma.activityLog.createMany({
        data: [
          { companyId: geoplanet.id, userId: adminUser.id, actorName: 'Ashok Sharma', action: 'PURCHASE_RECEIPT', entityType: 'GoodsReceipt', details: 'Received GRN-0003 from PinkCity IT & Peripherals (₹15,104)' },
          { companyId: geoplanet.id, userId: adminUser.id, actorName: 'Ashok Sharma', action: 'ISSUE_ITEM', entityType: 'ItemIssue', details: 'Issued Lenovo ThinkPad E14 Laptop to Rahul Verma (Development Work)' },
          { companyId: geoplanet.id, userId: adminUser.id, actorName: 'Ashok Sharma', action: 'STOCK_TRANSFER', entityType: 'StockTransfer', details: 'Transferred 4 Logitech MK270 sets from Main Office Store to IT Store (TRF-0001)' },
          { companyId: geoplanet.id, userId: adminUser.id, actorName: 'Ashok Sharma', action: 'MAINTENANCE', entityType: 'MaintenanceRecord', details: 'Logged MNT-0002 for Dell 24-inch IPS Monitor display port repair' },
        ],
      });
    }

    // Ensure Pending Material Requests, Overdue/Upcoming Returns, and Multi-Dept Consumption exist on Dashboard
    const req8 = await prisma.materialRequest.findUnique({ where: { companyId_requestNo: { companyId: geoplanet.id, requestNo: 'REQ-0008' } } });
    if (!req8 && staffMap['GEO-0005'] && kbItem) {
      await prisma.materialRequest.create({
        data: {
          companyId: geoplanet.id,
          requestNo: 'REQ-0008',
          requestedById: staffMap['GEO-0005'].userId,
          employeeId: staffMap['GEO-0005'].id,
          departmentId: geoDepts.GIS.id,
          priority: 'HIGH',
          purpose: 'Field Survey — Rajasthan Plantation Geo-Tagging Kit',
          status: 'PENDING_APPROVAL',
          items: { create: [{ itemId: kbItem.id, requestedQty: 2 }] },
        },
      });
    }
    const req9 = await prisma.materialRequest.findUnique({ where: { companyId_requestNo: { companyId: geoplanet.id, requestNo: 'REQ-0009' } } });
    if (!req9 && staffMap['GEO-0008'] && penItem) {
      await prisma.materialRequest.create({
        data: {
          companyId: geoplanet.id,
          requestNo: 'REQ-0009',
          requestedById: staffMap['GEO-0008'].userId,
          employeeId: staffMap['GEO-0008'].id,
          departmentId: geoDepts.FLD.id,
          priority: 'NORMAL',
          purpose: 'Monthly stationery & field logbooks for survey team',
          status: 'SUBMITTED',
          items: { create: [{ itemId: penItem.id, requestedQty: 5 }] },
        },
      });
    }

    const iss11 = await prisma.itemIssue.findUnique({ where: { companyId_issueNo: { companyId: geoplanet.id, issueNo: 'ISS-0011' } } });
    if (!iss11 && staffMap['GEO-0006'] && monitorItem) {
      const overdueDate = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000);
      const dueSoonDate = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);
      const createdIss11 = await prisma.itemIssue.create({
        data: {
          companyId: geoplanet.id,
          issueNo: 'ISS-0011',
          employeeId: staffMap['GEO-0006'].id,
          departmentId: geoDepts.GIS.id,
          locationId: mainStore.id,
          issuedById: adminUser.id,
          purpose: 'Field Work',
          expectedReturnDate: overdueDate,
          employeeAcknowledged: true,
          lines: {
            create: [
              { itemId: monitorItem.id, itemType: 'RETURNABLE', serialNumber: 'MON-DEL-409', requestedQty: 1, issuedQty: 1, status: 'OVERDUE', expectedReturnDate: overdueDate },
            ],
          },
        },
      });
      const createdIss12 = await prisma.itemIssue.create({
        data: {
          companyId: geoplanet.id,
          issueNo: 'ISS-0012',
          employeeId: staffMap['GEO-0007'].id,
          departmentId: geoDepts.FLD.id,
          locationId: mainStore.id,
          issuedById: adminUser.id,
          purpose: 'Client Project',
          expectedReturnDate: dueSoonDate,
          employeeAcknowledged: true,
          lines: {
            create: [
              { itemId: chairItem ? chairItem.id : monitorItem.id, itemType: 'RETURNABLE', serialNumber: 'FLD-KIT-10', requestedQty: 1, issuedQty: 1, status: 'RETURN_DUE_SOON', expectedReturnDate: dueSoonDate },
            ],
          },
        },
      });
      const existingDeptMovs = await prisma.stockMovement.count({ where: { companyId: geoplanet.id, referenceNumber: 'ISS-0011' } });
      if (existingDeptMovs === 0) {
        await prisma.stockMovement.createMany({
          data: [
            { companyId: geoplanet.id, itemId: monitorItem.id, locationId: mainStore.id, movementType: 'ISSUE_RETURNABLE', quantity: 6, unitCost: 13500, balanceAfter: 8, referenceType: 'ITEM_ISSUE', referenceId: createdIss11.id, referenceNumber: 'ISS-0011', performedById: adminUser.id, employeeId: staffMap['GEO-0006'].id, departmentId: geoDepts.GIS.id, remarks: 'GIS lab workstations' },
            { companyId: geoplanet.id, itemId: penItem ? penItem.id : monitorItem.id, locationId: mainStore.id, movementType: 'ISSUE_CONSUMABLE', quantity: 10, unitCost: 180, balanceAfter: 20, referenceType: 'ITEM_ISSUE', referenceId: createdIss12.id, referenceNumber: 'ISS-0012', performedById: adminUser.id, employeeId: staffMap['GEO-0007'].id, departmentId: geoDepts.FLD.id, remarks: 'Field Operations survey packs' },
            { companyId: geoplanet.id, itemId: penItem ? penItem.id : monitorItem.id, locationId: mainStore.id, movementType: 'ISSUE_CONSUMABLE', quantity: 8, unitCost: 180, balanceAfter: 18, referenceType: 'ITEM_ISSUE', referenceId: createdIss12.id, referenceNumber: 'ISS-0012', performedById: adminUser.id, employeeId: staffMap['GEO-0008'].id, departmentId: geoDepts.RS.id, remarks: 'Remote Sensing team supplies' },
            { companyId: geoplanet.id, itemId: kbItem ? kbItem.id : monitorItem.id, locationId: mainStore.id, movementType: 'ISSUE_RETURNABLE', quantity: 4, unitCost: 1450, balanceAfter: 6, referenceType: 'ITEM_ISSUE', referenceId: createdIss11.id, referenceNumber: 'ISS-0011', performedById: adminUser.id, employeeId: staffMap['GEO-0009'].id, departmentId: geoDepts.SWE.id, remarks: 'Software Engineering peripherals' },
          ],
        });
      }
    }

    const mov11Count = await prisma.stockMovement.count({ where: { companyId: geoplanet.id, referenceNumber: 'ISS-0011' } });
    if (mov11Count === 0 && monitorItem && staffMap['GEO-0006'] && staffMap['GEO-0007'] && staffMap['GEO-0008'] && staffMap['GEO-0009']) {
      await prisma.stockMovement.createMany({
        data: [
          { companyId: geoplanet.id, itemId: monitorItem.id, locationId: mainStore.id, movementType: 'ISSUE_RETURNABLE', quantity: 6, unitCost: 13500, balanceAfter: 8, referenceType: 'ITEM_ISSUE', referenceNumber: 'ISS-0011', performedById: adminUser.id, employeeId: staffMap['GEO-0006'].id, departmentId: geoDepts.GIS.id, remarks: 'GIS lab workstations' },
          { companyId: geoplanet.id, itemId: penItem ? penItem.id : monitorItem.id, locationId: mainStore.id, movementType: 'ISSUE_CONSUMABLE', quantity: 10, unitCost: 180, balanceAfter: 20, referenceType: 'ITEM_ISSUE', referenceNumber: 'ISS-0012', performedById: adminUser.id, employeeId: staffMap['GEO-0007'].id, departmentId: geoDepts.FLD.id, remarks: 'Field Operations survey packs' },
          { companyId: geoplanet.id, itemId: penItem ? penItem.id : monitorItem.id, locationId: mainStore.id, movementType: 'ISSUE_CONSUMABLE', quantity: 8, unitCost: 180, balanceAfter: 18, referenceType: 'ITEM_ISSUE', referenceNumber: 'ISS-0012', performedById: adminUser.id, employeeId: staffMap['GEO-0008'].id, departmentId: geoDepts.RS.id, remarks: 'Remote Sensing team supplies' },
          { companyId: geoplanet.id, itemId: kbItem ? kbItem.id : monitorItem.id, locationId: mainStore.id, movementType: 'ISSUE_RETURNABLE', quantity: 4, unitCost: 1450, balanceAfter: 6, referenceType: 'ITEM_ISSUE', referenceNumber: 'ISS-0011', performedById: adminUser.id, employeeId: staffMap['GEO-0009'].id, departmentId: geoDepts.SWE.id, remarks: 'Software Engineering peripherals' },
        ],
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
