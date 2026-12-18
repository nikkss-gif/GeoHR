import { asyncHandler } from '../utils/asyncHandler.js';
import * as orgService from '../services/organization.service.js';

export const listCompanies = asyncHandler(async (req, res) => {
  const data = await orgService.listCompanies();
  res.json({ success: true, data });
});

export const getActiveCompany = asyncHandler(async (req, res) => {
  res.json({ success: true, data: req.company });
});

export const updateCompany = asyncHandler(async (req, res) => {
  const updated = await orgService.updateCompany(req.params.id, req.body);
  res.json({ success: true, data: updated });
});

export const getPermissionsMatrix = asyncHandler(async (req, res) => {
  const data = await orgService.getPermissionsMatrix();
  res.json({ success: true, data });
});

export const updatePermissionEntry = asyncHandler(async (req, res) => {
  const updated = await orgService.updatePermissionEntry(req.body);
  res.json({ success: true, data: updated });
});

export const getOrgChart = asyncHandler(async (req, res) => {
  const data = await orgService.getOrgChart(req.companyId);
  res.json({ success: true, data });
});

export const listProjects = asyncHandler(async (req, res) => {
  const data = await orgService.listProjects(req.companyId);
  res.json({ success: true, data });
});

export const createProject = asyncHandler(async (req, res) => {
  const created = await orgService.createProject(req.companyId, req.body);
  res.status(201).json({ success: true, data: created });
});

export const updateProject = asyncHandler(async (req, res) => {
  const updated = await orgService.updateProject(req.params.id, req.body);
  res.json({ success: true, data: updated });
});

export const assignProjectMembers = asyncHandler(async (req, res) => {
  const updated = await orgService.assignProjectMembers(req.params.id, req.body.employeeIds || [], req.body.role);
  res.json({ success: true, data: updated });
});

export const deleteProject = asyncHandler(async (req, res) => {
  await orgService.deleteProject(req.params.id);
  res.json({ success: true, message: 'Project deleted.' });
});

