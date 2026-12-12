import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import * as notificationService from '../services/notification.service.js';

export const list = asyncHandler(async (req, res) => {
  const unreadOnly = req.query.unreadOnly === 'true';
  const data = await notificationService.listUserNotifications(req.user.id, { unreadOnly });
  res.json({ success: true, data });
});

export const markRead = asyncHandler(async (req, res) => {
  const updated = await notificationService.markNotificationRead(req.user.id, req.params.id);
  if (!updated) {
    throw new ApiError(404, 'Notification not found.');
  }
  res.json({ success: true, data: updated });
});

export const markAllRead = asyncHandler(async (req, res) => {
  await notificationService.markAllNotificationsRead(req.user.id);
  res.json({ success: true, message: 'All notifications marked as read.' });
});

export const broadcast = asyncHandler(async (req, res) => {
  await notificationService.broadcastAnnouncement(req.body);
  res.status(201).json({ success: true, message: 'Announcement sent to all active employees.' });
});
