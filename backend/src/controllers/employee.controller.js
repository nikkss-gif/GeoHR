import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import * as employeeService from '../services/employee.service.js';

export const list = asyncHandler(async (req, res) => {
  const { search = '', departmentId = '', status = '', employmentType = '', page = '1', limit = '10' } = req.query;
  const result = await employeeService.listEmployees({
    companyId: req.companyId,
    search,
    departmentId,
    status,
    employmentType,
    page: Math.max(1, Number.parseInt(page, 10) || 1),
    limit: Math.min(100, Math.max(1, Number.parseInt(limit, 10) || 10)),
  });
  res.json({ success: true, data: result });
});

export const getOne = asyncHandler(async (req, res) => {
  if (req.user.role !== 'ADMIN' && req.user.employee?.id !== req.params.id) {
    throw new ApiError(403, 'You can only view your own employee profile.');
  }
  const employee = await employeeService.getEmployeeById(req.params.id);
  res.json({ success: true, data: employee });
});

export const create = asyncHandler(async (req, res) => {
  const employee = await employeeService.createEmployee(req.body, req.user, req.companyId);
  res.status(201).json({ success: true, data: employee });
});

export const update = asyncHandler(async (req, res) => {
  const employee = await employeeService.updateEmployee(req.params.id, req.body, req.user);
  res.json({ success: true, data: employee });
});

export const remove = asyncHandler(async (req, res) => {
  const mode = req.query.mode === 'delete' ? 'delete' : 'deactivate';
  const result = await employeeService.deactivateOrDeleteEmployee(req.params.id, mode, req.user);
  res.json({ success: true, ...result });
});

export const updateMe = asyncHandler(async (req, res) => {
  const updated = await employeeService.updateMyProfile(req.user.id, req.body);
  res.json({ success: true, data: updated });
});

export const uploadMyAvatar = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, 'Please select an image file.');
  }
  if (!req.user.employee) {
    throw new ApiError(400, 'Employee profile required.');
  }
  const avatarUrl = `/uploads/avatars/${req.file.filename}`;
  const updated = await employeeService.updateAvatar(req.user.employee.id, avatarUrl);
  res.json({ success: true, data: updated });
});

export const designations = asyncHandler(async (req, res) => {
  const data = await employeeService.getDesignationsSummary(req.companyId);
  res.json({ success: true, data });
});
