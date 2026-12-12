import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import { prisma } from '../src/config/prisma.js';

let adminToken = '';
let employeeToken = '';
let createdDeptId = '';
let createdEmpId = '';
let createdLeaveId = '';
let createdPayrollId = '';
let createdDocId = '';
let createdAttendanceId = '';

describe('VeloceHR Enterprise API Integration & RBAC Tests', () => {
  beforeAll(async () => {
    await prisma.$connect();
    const demoEmp = await prisma.employee.findUnique({ where: { email: 'employee@velocehr.com' } });
    if (demoEmp) {
      const now = new Date();
      const todayUtc = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
      await prisma.attendance.deleteMany({
        where: { employeeId: demoEmp.id, date: todayUtc },
      });
    }
  });

  afterAll(async () => {
    // Cleanup test artifacts so seeded data stays clean
    if (createdDocId) {
      await prisma.document.deleteMany({ where: { id: createdDocId } });
    }
    if (createdAttendanceId) {
      await prisma.attendance.deleteMany({ where: { id: createdAttendanceId } });
    }
    if (createdLeaveId) {
      await prisma.leave.deleteMany({ where: { id: createdLeaveId } });
    }
    if (createdPayrollId) {
      await prisma.payroll.deleteMany({ where: { id: createdPayrollId } });
    }
    if (createdEmpId) {
      const emp = await prisma.employee.findUnique({ where: { id: createdEmpId } });
      if (emp) {
        await prisma.user.deleteMany({ where: { id: emp.userId } });
      }
    }
    if (createdDeptId) {
      await prisma.department.deleteMany({ where: { id: createdDeptId } });
    }
    await prisma.$disconnect();
  });

  it('GET /health returns service health', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.service).toBe('velocehr-api');
  });

  it('GET /api-docs serves Swagger UI HTML', async () => {
    const res = await request(app).get('/api-docs/');
    expect(res.status).toBe(200);
    expect(res.text).toContain('Swagger UI');
  });

  it('POST /api/v1/auth/login rejects invalid credentials and accepts Admin + Employee', async () => {
    const bad = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'admin@velocehr.com', password: 'WrongPassword' });
    expect(bad.status).toBe(401);

    const adminRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'admin@velocehr.com', password: 'Admin@123' });
    expect(adminRes.status).toBe(200);
    expect(adminRes.body.data.token).toBeTruthy();
    expect(adminRes.body.data.user.role).toBe('ADMIN');
    adminToken = adminRes.body.data.token;

    const empRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'employee@velocehr.com', password: 'Employee@123' });
    expect(empRes.status).toBe(200);
    expect(empRes.body.data.user.role).toBe('EMPLOYEE');
    employeeToken = empRes.body.data.token;
  });

  it('Enforces strict RBAC separation between Employee and HR Admin', async () => {
    const unauth = await request(app).get('/api/v1/dashboard/admin');
    expect(unauth.status).toBe(401);

    const empAdminDash = await request(app)
      .get('/api/v1/dashboard/admin')
      .set('Authorization', `Bearer ${employeeToken}`);
    expect(empAdminDash.status).toBe(403);

    const empList = await request(app)
      .get('/api/v1/employees')
      .set('Authorization', `Bearer ${employeeToken}`);
    expect(empList.status).toBe(403);

    const empReport = await request(app)
      .get('/api/v1/reports/preview?type=employees')
      .set('Authorization', `Bearer ${employeeToken}`);
    expect(empReport.status).toBe(403);
  });

  it('Returns live Admin & Employee dashboard analytics', async () => {
    const adminDash = await request(app)
      .get('/api/v1/dashboard/admin')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminDash.status).toBe(200);
    expect(adminDash.body.data.metrics.totalEmployees).toBeGreaterThanOrEqual(1);

    const empDash = await request(app)
      .get('/api/v1/dashboard/employee')
      .set('Authorization', `Bearer ${employeeToken}`);
    expect(empDash.status).toBe(200);
    expect(empDash.body.data.leaveBalances.length).toBeGreaterThan(0);
  });

  it('Creates a Department and Employee with sequential EMP-XXXX ID', async () => {
    const deptRes = await request(app)
      .post('/api/v1/departments')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'QA Automation Lab',
        code: 'QALAB',
        description: 'Automated testing department',
        location: 'Remote',
      });
    expect(deptRes.status).toBe(201);
    createdDeptId = deptRes.body.data.id;

    const empRes = await request(app)
      .post('/api/v1/employees')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        firstName: 'Test',
        lastName: 'Engineer',
        email: `test.engineer.${Date.now()}@velocehr.com`,
        departmentId: createdDeptId,
        designation: 'QA Architect',
        joiningDate: '2026-12-01',
        basicSalary: 6000,
      });
    expect(empRes.status).toBe(201);
    expect(empRes.body.data.employeeCode).toMatch(/^EMP-\d{4}$/);
    createdEmpId = empRes.body.data.id;
  });

  it('Supports Employee Check-In, Check-Out, and HR Attendance reporting', async () => {
    const checkIn = await request(app)
      .post('/api/v1/attendance/check-in')
      .set('Authorization', `Bearer ${employeeToken}`)
      .send({ location: 'San Francisco HQ' });
    expect([200, 201]).toContain(checkIn.status);
    createdAttendanceId = checkIn.body.data?.id || '';

    const checkOut = await request(app)
      .post('/api/v1/attendance/check-out')
      .set('Authorization', `Bearer ${employeeToken}`)
      .send({});
    expect(checkOut.status).toBe(200);

    const report = await request(app)
      .get('/api/v1/attendance/monthly-report')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(report.status).toBe(200);
    expect(Array.isArray(report.body.data)).toBe(true);
  });

  it('Supports Leave application by Employee and Approval by HR Admin', async () => {
    const typesRes = await request(app)
      .get('/api/v1/leaves/types')
      .set('Authorization', `Bearer ${employeeToken}`);
    expect(typesRes.status).toBe(200);
    const annualType = typesRes.body.data.find((t) => t.code === 'ANNUAL');

    const applyRes = await request(app)
      .post('/api/v1/leaves')
      .set('Authorization', `Bearer ${employeeToken}`)
      .send({
        leaveTypeId: annualType.id,
        startDate: '2027-02-10',
        endDate: '2027-02-11',
        reason: 'Integration test leave request',
      });
    expect(applyRes.status).toBe(201);
    createdLeaveId = applyRes.body.data.id;

    const reviewRes = await request(app)
      .patch(`/api/v1/leaves/${createdLeaveId}/review`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'APPROVED', reviewComment: 'Approved in test suite' });
    expect(reviewRes.status).toBe(200);
    expect(reviewRes.body.data.status).toBe('APPROVED');
  });

  it('Generates monthly payroll and serves valid PDF Payslip', async () => {
    const genRes = await request(app)
      .post('/api/v1/payroll/generate')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        month: 3,
        year: 2027,
        employeeId: createdEmpId,
        status: 'PAID',
      });
    expect(genRes.status).toBe(201);
    expect(genRes.body.data.length).toBe(1);
    createdPayrollId = genRes.body.data[0].id;

    const pdfRes = await request(app)
      .get(`/api/v1/payroll/${createdPayrollId}/payslip`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(pdfRes.status).toBe(200);
    expect(pdfRes.headers['content-type']).toContain('application/pdf');
    expect(pdfRes.body.slice(0, 4).toString()).toBe('%PDF');
  });

  it('Exports CSV report and reads/updates Company Settings', async () => {
    const csvRes = await request(app)
      .get('/api/v1/reports/export?type=employees')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(csvRes.status).toBe(200);
    expect(csvRes.headers['content-type']).toContain('text/csv');
    expect(csvRes.text).toContain('Employee Code');

    const settingsRes = await request(app)
      .get('/api/v1/settings/company')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(settingsRes.status).toBe(200);
    expect(settingsRes.body.data.companyName).toBeTruthy();
  });

  it('Uploads and downloads an HR document securely', async () => {
    const uploadRes = await request(app)
      .post('/api/v1/documents')
      .set('Authorization', `Bearer ${adminToken}`)
      .field('title', 'Test Policy Document')
      .field('category', 'POLICY')
      .field('isCompanyWide', 'true')
      .attach('file', Buffer.from('VeloceHR Test Policy Content'), 'test-policy.txt');

    expect(uploadRes.status).toBe(201);
    createdDocId = uploadRes.body.data.id;

    const dlRes = await request(app)
      .get(`/api/v1/documents/${createdDocId}/download`)
      .set('Authorization', `Bearer ${employeeToken}`);
    expect(dlRes.status).toBe(200);
    expect(dlRes.text).toContain('VeloceHR Test Policy Content');
  });

  it('Single-company GeoPlanet Solution isolation, GeoHR projects & RBAC Matrix', async () => {
    const compRes = await request(app)
      .get('/api/v1/org/companies')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(compRes.status).toBe(200);
    const companies = compRes.body.data || [];
    expect(companies.length).toBe(1);
    const geoplanet = companies[0];
    expect(geoplanet.slug).toBe('geoplanet');
    expect(geoplanet.currency).toBe('INR');

    // GeoPlanet projects from geoplanetsolution.com
    const geoProj = await request(app)
      .get('/api/v1/org/projects')
      .set('Authorization', `Bearer ${adminToken}`)
      .set('X-Company-Id', geoplanet.id);
    expect(geoProj.status).toBe(200);
    expect((geoProj.body.data || []).some((p) => p.name === 'Haryalo Rajasthan')).toBe(true);
    expect((geoProj.body.data || []).some((p) => p.name === 'GeoTree Reforestation & Carbon Offsets')).toBe(true);

    // RBAC permissions matrix & designations master
    const permRes = await request(app)
      .get('/api/v1/org/roles/permissions')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(permRes.status).toBe(200);
    expect((permRes.body.data || []).length).toBeGreaterThan(0);

    const desigRes = await request(app)
      .get('/api/v1/org/designations')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(desigRes.status).toBe(200);
    expect((desigRes.body.data || []).some((d) => d.title === 'GIS Developer')).toBe(true);

    const jobsRes = await request(app)
      .get('/api/v1/org/recruitment/jobs')
      .set('Authorization', `Bearer ${adminToken}`)
      .set('X-Company-Id', geoplanet.id);
    expect(jobsRes.status).toBe(200);
  });
});
