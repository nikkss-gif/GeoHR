import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import * as attendanceService from '../services/attendance.service.js';

export const checkIn = asyncHandler(async (req, res) => {
  const record = await attendanceService.checkIn(req.user, req.body);
  res.status(201).json({ success: true, data: record });
});

export const checkOut = asyncHandler(async (req, res) => {
  const record = await attendanceService.checkOut(req.user, req.body);
  res.json({ success: true, data: record });
});

export const myAttendance = asyncHandler(async (req, res) => {
  if (!req.user.employee) {
    throw new ApiError(400, 'Employee profile required.');
  }
  const data = await attendanceService.getMyAttendance(req.user.employee.id, req.query);
  res.json({ success: true, data });
});

export const list = asyncHandler(async (req, res) => {
  const { date = '', month = '', year = '', employeeId = '', departmentId = '', status = '', search = '', page = '1', limit = '20' } =
    req.query;
  const data = await attendanceService.listAttendance({
    companyId: req.companyId,
    date,
    month,
    year,
    employeeId,
    departmentId,
    status,
    search,
    page: Math.max(1, Number.parseInt(page, 10) || 1),
    limit: Math.min(100, Math.max(1, Number.parseInt(limit, 10) || 20)),
  });
  res.json({ success: true, data });
});

export const monthlyReport = asyncHandler(async (req, res) => {
  const data = await attendanceService.getMonthlyAttendanceReport({ ...req.query, companyId: req.companyId });
  res.json({ success: true, data });
});

export const upsert = asyncHandler(async (req, res) => {
  const record = await attendanceService.upsertAttendanceRecord(req.body, req.user);
  res.json({ success: true, data: record });
});
