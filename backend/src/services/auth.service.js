import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { prisma } from '../config/prisma.js';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { logActivity } from './activity.service.js';

function signToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      role: user.role,
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

export async function loginUser({ email, password }, ipAddress = null) {
  const user = await prisma.user.findUnique({
    where: { email },
    include: {
      employee: {
        include: {
          department: { select: { id: true, name: true, code: true } },
        },
      },
    },
  });

  if (!user) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  if (!user.isActive) {
    throw new ApiError(403, 'Your account has been deactivated. Contact HR.');
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
  });

  const actorName = user.employee
    ? `${user.employee.firstName} ${user.employee.lastName}`
    : user.email;

  await logActivity({
    userId: user.id,
    actorName,
    action: 'LOGIN',
    entityType: 'AUTH',
    entityId: user.id,
    details: `${actorName} signed in (${user.role})`,
    ipAddress,
  });

  const token = signToken(user);

  return {
    token,
    user: {
      id: user.id,
      email: user.email,
      role: user.role,
      systemRole: user.systemRole,
      companyId: user.companyId,
      isActive: user.isActive,
      notificationPrefs: user.notificationPrefs,
      employee: user.employee,
    },
  };
}

export async function getCurrentUser(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      role: true,
      systemRole: true,
      companyId: true,
      isActive: true,
      lastLoginAt: true,
      notificationPrefs: true,
      employee: {
        include: {
          department: { select: { id: true, name: true, code: true } },
          manager: {
            select: { id: true, firstName: true, lastName: true, designation: true, employeeCode: true },
          },
        },
      },
    },
  });

  if (!user) {
    throw new ApiError(404, 'User not found.');
  }
  return user;
}

export async function changePassword(userId, { currentPassword, newPassword }) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  const valid = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!valid) {
    throw new ApiError(400, 'Current password is incorrect.');
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);
  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash },
  });

  await logActivity({
    userId,
    actorName: user.email,
    action: 'PASSWORD_CHANGED',
    entityType: 'AUTH',
    entityId: userId,
    details: 'User updated account password',
  });

  return { message: 'Password updated successfully.' };
}

export async function updateNotificationPreferences(userId, prefs) {
  const existing = await prisma.user.findUnique({
    where: { id: userId },
    select: { notificationPrefs: true },
  });
  const merged = {
    emailNotifications: true,
    leaveUpdates: true,
    attendanceReminders: true,
    payrollAlerts: true,
    hrAnnouncements: true,
    ...(existing?.notificationPrefs || {}),
    ...prefs,
  };

  const updated = await prisma.user.update({
    where: { id: userId },
    data: { notificationPrefs: merged },
    select: { id: true, notificationPrefs: true },
  });

  return updated.notificationPrefs;
}
