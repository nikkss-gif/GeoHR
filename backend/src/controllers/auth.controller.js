import { asyncHandler } from '../utils/asyncHandler.js';
import * as authService from '../services/auth.service.js';

export const login = asyncHandler(async (req, res) => {
  const result = await authService.loginUser(req.body, req.ip);
  res.json({ success: true, data: result });
});

export const logout = asyncHandler(async (req, res) => {
  res.json({ success: true, message: 'Signed out successfully.' });
});

export const me = asyncHandler(async (req, res) => {
  const user = await authService.getCurrentUser(req.user.id);
  res.json({ success: true, data: user });
});

export const changePassword = asyncHandler(async (req, res) => {
  const result = await authService.changePassword(req.user.id, req.body);
  res.json({ success: true, ...result });
});

export const updateNotificationPrefs = asyncHandler(async (req, res) => {
  const prefs = await authService.updateNotificationPreferences(req.user.id, req.body);
  res.json({ success: true, data: prefs });
});
