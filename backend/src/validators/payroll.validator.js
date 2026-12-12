import { z } from 'zod';

export const upsertSalaryStructureSchema = z.object({
  employeeId: z.string().min(1, 'Employee is required'),
  basicSalary: z.coerce.number().min(0, 'Basic salary must be non-negative'),
  hra: z.coerce.number().min(0).default(0),
  transportAllowance: z.coerce.number().min(0).default(0),
  medicalAllowance: z.coerce.number().min(0).default(0),
  specialAllowance: z.coerce.number().min(0).default(0),
  bonus: z.coerce.number().min(0).default(0),
  pfDeduction: z.coerce.number().min(0).default(0),
  taxDeduction: z.coerce.number().min(0).default(0),
  professionalTax: z.coerce.number().min(0).default(0),
  otherDeductions: z.coerce.number().min(0).default(0),
  currency: z.string().trim().min(3).max(5).default('INR'),
  effectiveFrom: z.string().optional(),
  bankName: z.string().trim().max(120).optional().nullable(),
  bankAccountNumber: z.string().trim().max(60).optional().nullable(),
  taxId: z.string().trim().max(60).optional().nullable(),
});

export const generatePayrollSchema = z.object({
  month: z.coerce.number().int().min(1).max(12),
  year: z.coerce.number().int().min(2020).max(2100),
  employeeId: z.string().optional(),
  status: z.enum(['DRAFT', 'PROCESSED', 'PAID']).optional().default('PROCESSED'),
});

export const updatePayrollStatusSchema = z.object({
  status: z.enum(['DRAFT', 'PROCESSED', 'PAID']),
  paymentRef: z.string().trim().max(120).optional().nullable(),
  notes: z.string().trim().max(400).optional().nullable(),
});
