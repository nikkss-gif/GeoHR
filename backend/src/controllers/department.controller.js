import { asyncHandler } from '../utils/asyncHandler.js';
import * as departmentService from '../services/department.service.js';

export const list = asyncHandler(async (req, res) => {
  const data = await departmentService.listDepartments(req.companyId);
  res.json({ success: true, data });
});

export const create = asyncHandler(async (req, res) => {
  const dept = await departmentService.createDepartment(req.body, req.user, req.companyId);
  res.status(201).json({ success: true, data: dept });
});

export const update = asyncHandler(async (req, res) => {
  const dept = await departmentService.updateDepartment(req.params.id, req.body, req.user);
  res.json({ success: true, data: dept });
});

export const remove = asyncHandler(async (req, res) => {
  const result = await departmentService.deleteDepartment(req.params.id, req.user);
  res.json({ success: true, ...result });
});

export const assignEmployees = asyncHandler(async (req, res) => {
  const result = await departmentService.assignEmployeesToDepartment(
    req.params.id,
    req.body.employeeIds,
    req.user
  );
  res.json({ success: true, ...result });
});
