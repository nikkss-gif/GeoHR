import { asyncHandler } from '../utils/asyncHandler.js';
import * as settingsService from '../services/settings.service.js';

export const getCompany = asyncHandler(async (req, res) => {
  const settings = await settingsService.getCompanySettings();
  res.json({ success: true, data: settings });
});

export const updateCompany = asyncHandler(async (req, res) => {
  const updated = await settingsService.updateCompanySettings(req.body, req.user);
  res.json({ success: true, data: updated });
});

export const listHolidays = asyncHandler(async (req, res) => {
  const holidays = await settingsService.listHolidays(req.query.year || null, req.companyId);
  res.json({ success: true, data: holidays });
});

export const createHoliday = asyncHandler(async (req, res) => {
  const holiday = await settingsService.createHoliday(req.body, req.user, req.companyId);
  res.status(201).json({ success: true, data: holiday });
});

export const deleteHoliday = asyncHandler(async (req, res) => {
  await settingsService.deleteHoliday(req.params.id);
  res.json({ success: true, message: 'Holiday deleted.' });
});
