import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import * as leaveService from '../services/leave.service.js';

export const listLeaveTypes = asyncHandler(async (req, res) => {
  const includeInactive = req.user.role === 'ADMIN' && req.query.all === 'true';
  const data = await leaveService.listLeaveTypes(includeInactive);
  res.json({ success: true, data });
});

export const createLeaveType = asyncHandler(async (req, res) => {
  const created = await leaveService.createLeaveType(req.body);
  res.status(201).json({ success: true, data: created });
});

export const updateLeaveType = asyncHandler(async (req, res) => {
  const updated = await leaveService.updateLeaveType(req.params.id, req.body);
  res.json({ success: true, data: updated });
});

export const myBalances = asyncHandler(async (req, res) => {
  if (!req.user.employee) {
    throw new ApiError(400, 'Employee profile required.');
  }
  const year = req.query.year ? Number.parseInt(req.query.year, 10) : new Date().getUTCFullYear();
  const data = await leaveService.getEmployeeLeaveBalances(req.user.employee.id, year);
  res.json({ success: true, data });
});

export const apply = asyncHandler(async (req, res) => {
  const leave = await leaveService.applyLeave(req.user, req.body);
  res.status(201).json({ success: true, data: leave });
});

export const list = asyncHandler(async (req, res) => {
  const { status = '', leaveTypeId = '', search = '', page = '1', limit = '15' } = req.query;
  const employeeId = req.user.role === 'ADMIN' ? req.query.employeeId || '' : req.user.employee?.id || '';
  const data = await leaveService.listLeaves({
    companyId: req.user.role === 'ADMIN' ? req.companyId : null,
    status,
    leaveTypeId,
    employeeId,
    search: req.user.role === 'ADMIN' ? search : '',
    page: Math.max(1, Number.parseInt(page, 10) || 1),
    limit: Math.min(100, Math.max(1, Number.parseInt(limit, 10) || 15)),
  });
  res.json({ success: true, data });
});

export const review = asyncHandler(async (req, res) => {
  const updated = await leaveService.reviewLeave(req.params.id, req.body, req.user);
  res.json({ success: true, data: updated });
});

export const cancel = asyncHandler(async (req, res) => {
  const updated = await leaveService.cancelMyLeave(req.params.id, req.user);
  res.json({ success: true, data: updated });
});

export const calendar = asyncHandler(async (req, res) => {
  const data = await leaveService.getLeaveCalendar({ ...req.query, companyId: req.companyId });
  res.json({ success: true, data });
});
