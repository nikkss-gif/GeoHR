import { z } from 'zod';

const optionalStr = z.string().trim().optional().nullable().or(z.literal(''));

export const createEmployeeSchema = z.object({
  firstName: z.string().trim().min(1, 'First name is required').max(80),
  lastName: z.string().trim().min(1, 'Last name is required').max(80),
  email: z.string().trim().email('Valid work email is required').toLowerCase(),
  password: z.string().min(6, 'Initial password must be at least 6 characters').optional(),
  role: z.enum(['ADMIN', 'EMPLOYEE']).default('EMPLOYEE'),
  departmentId: optionalStr,
  managerId: optionalStr,
  designation: z.string().trim().min(1, 'Designation is required').max(120),
  employmentType: z.enum(['FULL_TIME', 'PART_TIME', 'CONTRACT', 'INTERN']).default('FULL_TIME'),
  status: z.enum(['ACTIVE', 'ON_LEAVE', 'INACTIVE', 'TERMINATED']).default('ACTIVE'),
  joiningDate: z.string().min(1, 'Joining date is required'),
  phone: optionalStr,
  personalEmail: z.string().trim().email().optional().nullable().or(z.literal('')),
  dateOfBirth: optionalStr,
  gender: optionalStr,
  maritalStatus: optionalStr,
  workLocation: optionalStr,
  address: optionalStr,
  city: optionalStr,
  state: optionalStr,
  country: optionalStr,
  postalCode: optionalStr,
  emergencyContactName: optionalStr,
  emergencyContactPhone: optionalStr,
  emergencyContactRelation: optionalStr,
  basicSalary: z.coerce.number().min(0).optional(),
});

export const updateEmployeeSchema = createEmployeeSchema.partial().omit({ password: true });

export const updateMyProfileSchema = z.object({
  phone: optionalStr,
  personalEmail: z.string().trim().email('Invalid personal email').optional().nullable().or(z.literal('')),
  dateOfBirth: optionalStr,
  gender: optionalStr,
  maritalStatus: optionalStr,
  address: optionalStr,
  city: optionalStr,
  state: optionalStr,
  country: optionalStr,
  postalCode: optionalStr,
  emergencyContactName: optionalStr,
  emergencyContactPhone: optionalStr,
  emergencyContactRelation: optionalStr,
});
