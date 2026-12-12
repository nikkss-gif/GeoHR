import { asyncHandler } from '../utils/asyncHandler.js';
import * as dashboardService from '../services/dashboard.service.js';

export const getAdminDashboard = asyncHandler(async (req, res) => {
  const data = await dashboardService.getAdminDashboardData(req.companyId);
  res.json({ success: true, data });
});

export const getEmployeeDashboard = asyncHandler(async (req, res) => {
  const data = await dashboardService.getEmployeeDashboardData(req.user.id);
  res.json({ success: true, data });
});

export const getActivityLogs = asyncHandler(async (req, res) => {
  const { search = '', entityType = '', action = '', page = '1', limit = '20' } = req.query;
  const data = await dashboardService.listActivityLogs({
    companyId: req.companyId,
    search,
    entityType,
    action,
    page: Math.max(1, Number.parseInt(page, 10) || 1),
    limit: Math.min(100, Math.max(1, Number.parseInt(limit, 10) || 20)),
  });
  res.json({ success: true, data });
});
