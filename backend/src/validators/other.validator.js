import { z } from 'zod';

export const createHolidaySchema = z.object({
  name: z.string().trim().min(2).max(120),
  date: z.string().min(1, 'Date is required'),
  type: z.enum(['PUBLIC', 'COMPANY', 'OPTIONAL']).default('PUBLIC'),
  description: z.string().trim().max(300).optional().nullable(),
  isRecurring: z.boolean().optional().default(false),
});

export const updateCompanySettingsSchema = z.object({
  companyName: z.string().trim().min(2).max(120).optional(),
  legalName: z.string().trim().min(2).max(150).optional(),
  tagline: z.string().trim().max(200).optional().nullable(),
  website: z.string().trim().max(200).optional().nullable(),
  supportEmail: z.string().trim().email().optional().nullable().or(z.literal('')),
  phone: z.string().trim().max(40).optional().nullable(),
  address: z.string().trim().max(300).optional().nullable(),
  timezone: z.string().trim().max(60).optional(),
  currency: z.string().trim().min(3).max(5).optional(),
  workStartTime: z.string().regex(/^\d{2}:\d{2}$/, 'Use HH:MM format').optional(),
  workEndTime: z.string().regex(/^\d{2}:\d{2}$/, 'Use HH:MM format').optional(),
  lateGraceMinutes: z.coerce.number().int().min(0).max(180).optional(),
  workingDaysPerWeek: z.coerce.number().int().min(1).max(7).optional(),
  defaultAnnualLeaves: z.coerce.number().int().min(0).max(90).optional(),
});

export const announcementSchema = z.object({
  title: z.string().trim().min(3).max(120),
  message: z.string().trim().min(5).max(800),
  link: z.string().trim().max(200).optional().nullable(),
});
