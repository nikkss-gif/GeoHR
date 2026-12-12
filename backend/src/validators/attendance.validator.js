import { z } from 'zod';

export const checkInSchema = z.object({
  location: z.string().trim().max(120).optional(),
  notes: z.string().trim().max(300).optional(),
});

export const checkOutSchema = z.object({
  notes: z.string().trim().max(300).optional(),
});

export const upsertAttendanceSchema = z.object({
  employeeId: z.string().min(1, 'Employee is required'),
  date: z.string().min(1, 'Date is required'),
  checkIn: z.string().optional().nullable().or(z.literal('')),
  checkOut: z.string().optional().nullable().or(z.literal('')),
  status: z.enum(['PRESENT', 'ABSENT', 'HALF_DAY', 'LATE', 'ON_LEAVE', 'HOLIDAY']),
  notes: z.string().trim().max(300).optional().nullable(),
  location: z.string().trim().max(120).optional().nullable(),
});
