import { asyncHandler } from '../utils/asyncHandler.js';
import * as reportService from '../services/report.service.js';

export const preview = asyncHandler(async (req, res) => {
  const { type = 'employees', month, year, departmentId = '' } = req.query;
  const rows = await reportService.getReportData({ companyId: req.companyId, type, month, year, departmentId });
  res.json({ success: true, data: rows });
});

export const exportCsv = asyncHandler(async (req, res) => {
  const { type = 'employees', month, year, departmentId = '' } = req.query;
  const csv = await reportService.exportReportCsv({ companyId: req.companyId, type, month, year, departmentId });
  const filename = `geoplanet-inventory-${type}-report-${new Date().toISOString().split('T')[0]}.csv`;
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.send(csv);
});
