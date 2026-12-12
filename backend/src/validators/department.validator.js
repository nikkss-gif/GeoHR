import { z } from 'zod';

export const createDepartmentSchema = z.object({
  name: z.string().trim().min(2, 'Department name must be at least 2 characters').max(80),
  code: z
    .string()
    .trim()
    .min(2, 'Department code must be 2–10 characters')
    .max(10)
    .toUpperCase(),
  description: z.string().trim().max(500).optional().nullable().or(z.literal('')),
  location: z.string().trim().max(120).optional().nullable().or(z.literal('')),
  budget: z.coerce.number().min(0).optional().nullable(),
  headEmployeeId: z.string().trim().optional().nullable().or(z.literal('')),
});

export const updateDepartmentSchema = createDepartmentSchema.partial();

export const assignDepartmentEmployeesSchema = z.object({
  employeeIds: z.array(z.string().min(1)).min(1, 'Select at least one employee'),
});
