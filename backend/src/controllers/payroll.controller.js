import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import * as payrollService from '../services/payroll.service.js';
import * as settingsService from '../services/settings.service.js';
import { generatePayslipPdf } from '../services/pdf.service.js';

export const listSalaryStructures = asyncHandler(async (req, res) => {
  const data = await payrollService.listSalaryStructures({
    companyId: req.companyId,
    search: req.query.search || '',
  });
  res.json({ success: true, data });
});

export const upsertSalaryStructure = asyncHandler(async (req, res) => {
  const data = await payrollService.upsertSalaryStructure(req.body, req.user);
  res.json({ success: true, data });
});

export const generate = asyncHandler(async (req, res) => {
  const data = await payrollService.generateMonthlyPayroll(req.body, req.user, req.companyId);
  res.status(201).json({ success: true, data });
});

export const list = asyncHandler(async (req, res) => {
  const { month = '', year = '', status = '', search = '', page = '1', limit = '20' } = req.query;
  const employeeId = req.user.role === 'ADMIN' ? req.query.employeeId || '' : req.user.employee?.id || '';
  const data = await payrollService.listPayrollRecords({
    companyId: req.user.role === 'ADMIN' ? req.companyId : null,
    month,
    year,
    status,
    employeeId,
    search: req.user.role === 'ADMIN' ? search : '',
    page: Math.max(1, Number.parseInt(page, 10) || 1),
    limit: Math.min(100, Math.max(1, Number.parseInt(limit, 10) || 20)),
  });
  res.json({ success: true, data });
});

export const updateStatus = asyncHandler(async (req, res) => {
  const updated = await payrollService.updatePayrollStatus(req.params.id, req.body, req.user);
  res.json({ success: true, data: updated });
});

export const myPayroll = asyncHandler(async (req, res) => {
  if (!req.user.employee) {
    throw new ApiError(400, 'Employee profile required.');
  }
  const data = await payrollService.getMyPayrollOverview(req.user.employee.id);
  res.json({ success: true, data });
});

export const downloadPayslip = asyncHandler(async (req, res) => {
  const record = await payrollService.getPayrollById(req.params.id);
  if (req.user.role !== 'ADMIN' && record.employeeId !== req.user.employee?.id) {
    throw new ApiError(403, 'You can only download your own payslips.');
  }

  const company = await settingsService.getCompanySettings();
  const pdfBuffer = await generatePayslipPdf(record, company);

  const fileName = `Payslip-${record.employee.employeeCode}-${record.year}-${String(record.month).padStart(2, '0')}.pdf`;
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
  res.send(pdfBuffer);
});
