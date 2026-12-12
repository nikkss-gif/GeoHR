import { z } from 'zod';

export const createLeaveSchema = z.object({
  leaveTypeId: z.string().min(1, 'Leave type is required'),
  startDate: z.string().min(1, 'Start date is required'),
  endDate: z.string().min(1, 'End date is required'),
  isHalfDay: z.boolean().optional().default(false),
  reason: z.string().trim().min(5, 'Please provide a brief reason (min 5 characters)').max(600),
});

export const reviewLeaveSchema = z.object({
  status: z.enum(['APPROVED', 'REJECTED']),
  reviewComment: z.string().trim().max(400).optional().nullable(),
});

export const createLeaveTypeSchema = z.object({
  name: z.string().trim().min(2).max(60),
  code: z.string().trim().min(2).max(12).toUpperCase(),
  description: z.string().trim().max(300).optional().nullable(),
  defaultDaysPerYear: z.coerce.number().int().min(0).max(365),
  isPaid: z.boolean().default(true),
  carryForward: z.boolean().default(false),
  color: z.string().trim().regex(/^#[0-9A-Fa-f]{6}$/, 'Color must be a hex code').default('#2563EB'),
  isActive: z.boolean().default(true),
});

export const updateLeaveTypeSchema = createLeaveTypeSchema.partial();
