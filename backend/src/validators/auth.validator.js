import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().trim().email('Please provide a valid email address').toLowerCase(),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z
    .string()
    .min(8, 'New password must be at least 8 characters')
    .regex(/[A-Z]/, 'New password must contain an uppercase letter')
    .regex(/[0-9]/, 'New password must contain a number'),
});

export const updateNotificationPrefsSchema = z.object({
  emailNotifications: z.boolean().optional(),
  leaveUpdates: z.boolean().optional(),
  attendanceReminders: z.boolean().optional(),
  payrollAlerts: z.boolean().optional(),
  hrAnnouncements: z.boolean().optional(),
});
