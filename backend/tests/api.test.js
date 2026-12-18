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

describe('GeoPlanet Inventory API Integration & RBAC Tests', () => {
  beforeAll(async () => {
    await prisma.$connect();
    const demoEmp = await prisma.employee.findUnique({ where: { email: 'employee@geoplanet.local' } });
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
    expect(res.body.service).toBe('geoplanet-inventory-api');
  });

  it('GET /api-docs serves Swagger UI HTML', async () => {
    const res = await request(app).get('/api-docs/');
    expect(res.status).toBe(200);
    expect(res.text).toContain('Swagger UI');
  });

  it('POST /api/v1/auth/login rejects invalid credentials and accepts Admin + Employee', async () => {
    const bad = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'admin@geoplanet.local', password: 'WrongPassword' });
    expect(bad.status).toBe(401);

    const adminRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'admin@geoplanet.local', password: 'Admin@123' });
    expect(adminRes.status).toBe(200);
    expect(adminRes.body.data.token).toBeTruthy();
    expect(adminRes.body.data.user.role).toBe('ADMIN');
    adminToken = adminRes.body.data.token;

    const empRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'employee@geoplanet.local', password: 'Employee@123' });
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
        email: `test.engineer.${Date.now()}@geoplanet.local`,
        departmentId: createdDeptId,
        designation: 'QA Architect',
        joiningDate: '2026-12-01',
        basicSalary: 6000,
      });
    expect(empRes.status).toBe(201);
    expect(empRes.body.data.employeeCode).toMatch(/^EMP-\d{4}$/);
    createdEmpId = empRes.body.data.id;
  });

  it('Removed HRMS endpoints (/attendance, /leaves, /payroll, /documents) return 404', async () => {
    const [att, lv, pay, doc] = await Promise.all([
      request(app).get('/api/v1/attendance/me').set('Authorization', `Bearer ${employeeToken}`),
      request(app).get('/api/v1/leaves/types').set('Authorization', `Bearer ${employeeToken}`),
      request(app).get('/api/v1/payroll/me').set('Authorization', `Bearer ${employeeToken}`),
      request(app).get('/api/v1/documents').set('Authorization', `Bearer ${employeeToken}`),
    ]);
    expect(att.status).toBe(404);
    expect(lv.status).toBe(404);
    expect(pay.status).toBe(404);
    expect(doc.status).toBe(404);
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


  });

  it('GeoPlanet Inventory: Full Item, Request, Issue, Custody, Return, PO, GRN, Ledger & RBAC Workflow', async () => {
    // 1. RBAC: Employee cannot access admin inventory dashboard, stock-in, or procurement
    const empDashBlocked = await request(app)
      .get('/api/v1/inventory/dashboard')
      .set('Authorization', `Bearer ${employeeToken}`);
    expect(empDashBlocked.status).toBe(403);

    const empStockBlocked = await request(app)
      .post('/api/v1/inventory/stock/in')
      .set('Authorization', `Bearer ${employeeToken}`)
      .send({});
    expect(empStockBlocked.status).toBe(403);

    // 2. Get Store Location, Suppliers, Employee ID
    const [locsRes, supsRes, meRes] = await Promise.all([
      request(app).get('/api/v1/inventory/locations').set('Authorization', `Bearer ${adminToken}`),
      request(app).get('/api/v1/inventory/suppliers').set('Authorization', `Bearer ${adminToken}`),
      request(app).get('/api/v1/auth/me').set('Authorization', `Bearer ${employeeToken}`),
    ]);
    expect(locsRes.status).toBe(200);
    const mainStore = locsRes.body.data[0];
    const supplier = supsRes.body.data[0];
    const empId = meRes.body.data?.employee?.id || createdEmpId;

    // 3. Admin creates Consumable & Returnable items with opening stock
    const suffix = Date.now();
    const consRes = await request(app)
      .post('/api/v1/inventory/items')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        sku: `TEST-CON-${suffix}`,
        name: 'Test Printer Ink',
        itemType: 'CONSUMABLE',
        purchasePrice: 500,
        defaultLocationId: mainStore.id,
        openingStock: 10,
      });
    expect(consRes.status).toBe(201);
    const consItem = consRes.body.data;

    const retRes = await request(app)
      .post('/api/v1/inventory/items')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        sku: `TEST-RET-${suffix}`,
        name: 'Test Laser Rangefinder',
        itemType: 'RETURNABLE',
        purchasePrice: 5000,
        defaultLocationId: mainStore.id,
        openingStock: 5,
      });
    expect(retRes.status).toBe(201);
    const retItem = retRes.body.data;

    // 4. Employee submits Material Request
    const reqRes = await request(app)
      .post('/api/v1/inventory/requests')
      .set('Authorization', `Bearer ${employeeToken}`)
      .send({
        purpose: 'Field Survey Deployment',
        items: [
          { itemId: consItem.id, requestedQty: 2 },
          { itemId: retItem.id, requestedQty: 2 },
        ],
      });
    expect(reqRes.status).toBe(201);
    const matReq = reqRes.body.data;

    // 5. Manager approves request (must NOT deduct stock yet)
    const appRes = await request(app)
      .patch(`/api/v1/inventory/requests/${matReq.id}/review`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'APPROVED', reviewComment: 'Approved for field survey' });
    expect(appRes.status).toBe(200);

    // 6. Storekeeper issues materials (Consumable deducts, Returnable moves to custody)
    const due = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const issRes = await request(app)
      .post('/api/v1/inventory/issues')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        requestId: matReq.id,
        employeeId: empId,
        locationId: mainStore.id,
        expectedReturnDate: due,
        lines: [
          { itemId: consItem.id, issuedQty: 2 },
          { itemId: retItem.id, issuedQty: 2 },
        ],
      });
    expect(issRes.status).toBe(201);
    const retLine = issRes.body.data.lines.find((l) => l.itemId === retItem.id);

    // 7. Employee sees issued item in their material profile
    const profRes = await request(app)
      .get('/api/v1/inventory/employees/me/material-profile')
      .set('Authorization', `Bearer ${employeeToken}`);
    expect(profRes.status).toBe(200);
    expect(profRes.body.data.returnableHeld.some((l) => l.itemId === retItem.id)).toBe(true);

    // 8. Partial/Split Return: 1 accepted usable, 1 damaged (only accepted restores availableQty)
    const returnRes = await request(app)
      .post('/api/v1/inventory/returns')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        issueLineId: retLine.id,
        locationId: mainStore.id,
        returnQty: 2,
        acceptedQty: 1,
        damagedQty: 1,
        missingQty: 0,
        rejectedQty: 0,
      });
    expect(returnRes.status).toBe(201);

    // Verify stock balances: Consumable=8, Returnable available=4 (5 - 2 + 1), damaged=1
    const balRes = await request(app)
      .get('/api/v1/inventory/stock/balances')
      .set('Authorization', `Bearer ${adminToken}`);
    const retBal = balRes.body.data.find((b) => b.itemId === retItem.id && b.locationId === mainStore.id);
    expect(Number(retBal.availableQty)).toBe(4);
    expect(Number(retBal.damagedQty)).toBe(1);

    // 9. Purchase Order -> Goods Receipt (only acceptedQty adds stock)
    const poRes = await request(app)
      .post('/api/v1/inventory/procurement/orders')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        supplierId: supplier.id,
        locationId: mainStore.id,
        lines: [{ itemId: consItem.id, orderedQty: 5, unitPrice: 500, gstRate: 18 }],
      });
    expect(poRes.status).toBe(201);

    const grnRes = await request(app)
      .post('/api/v1/inventory/procurement/receipts')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        poId: poRes.body.data.id,
        supplierId: supplier.id,
        locationId: mainStore.id,
        deliveredBy: 'Ramesh Courier',
        purchasedByName: 'Ashok Sharma',
        invoiceNumber: `INV-${suffix}`,
        lines: [
          {
            poLineId: poRes.body.data.lines[0].id,
            itemId: consItem.id,
            orderedQty: 5,
            receivedQty: 5,
            acceptedQty: 4,
            rejectedQty: 1,
            unitPrice: 500,
            gstRate: 18,
          },
        ],
      });
    expect(grnRes.status).toBe(201);

    // Verify Consumable availableQty is 8 + 4 = 12 (rejected 1 NOT added)
    const balAfterGrn = await request(app)
      .get('/api/v1/inventory/stock/balances')
      .set('Authorization', `Bearer ${adminToken}`);
    const consBal = balAfterGrn.body.data.find((b) => b.itemId === consItem.id && b.locationId === mainStore.id);
    expect(Number(consBal.availableQty)).toBe(12);

    // 10. Dashboard, Ledger, Expenditure & Reports
    const [dashRes, expRes, repRes] = await Promise.all([
      request(app).get('/api/v1/inventory/dashboard').set('Authorization', `Bearer ${adminToken}`),
      request(app).get('/api/v1/inventory/procurement/expenditure').set('Authorization', `Bearer ${adminToken}`),
      request(app).get('/api/v1/inventory/reports?type=stock_ledger').set('Authorization', `Bearer ${adminToken}`),
    ]);
    expect(dashRes.status).toBe(200);
    expect(expRes.status).toBe(200);
    expect(repRes.status).toBe(200);
    expect(repRes.body.data.length).toBeGreaterThan(0);
  });
});
