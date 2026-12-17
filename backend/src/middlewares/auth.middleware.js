import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { prisma } from '../config/prisma.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const authenticate = asyncHandler(async (req, res, next) => {
  const authHeader = req.headers.authorization;
  let token = null;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.slice(7).trim();
  }

  if (!token) {
    throw new ApiError(401, 'Authentication required. Please sign in.');
  }

  let decoded;
  try {
    decoded = jwt.verify(token, env.jwtSecret);
  } catch {
    throw new ApiError(401, 'Invalid or expired session token. Please sign in again.');
  }

  const user = await prisma.user.findUnique({
    where: { id: decoded.sub },
    select: {
      id: true,
      email: true,
      role: true,
      systemRole: true,
      companyId: true,
      isActive: true,
      notificationPrefs: true,
      employee: {
        select: {
          id: true,
          employeeCode: true,
          firstName: true,
          lastName: true,
          designation: true,
          departmentId: true,
          avatarUrl: true,
          status: true,
        },
      },
    },
  });

  if (!user || !user.isActive) {
    throw new ApiError(401, 'Account is inactive or no longer exists.');
  }

  req.user = user;
  next();
});

export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(new ApiError(401, 'Authentication required.'));
    }
    if (!roles.includes(req.user.role)) {
      return next(new ApiError(403, 'You do not have permission to perform this action.'));
    }
    next();
  };
};

export const authorizeSystemRoles = (...allowedSystemRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(new ApiError(401, 'Authentication required.'));
    }
    if (req.user.role === 'ADMIN' || ['SUPER_ADMIN', 'COMPANY_ADMIN'].includes(req.user.systemRole)) {
      return next();
    }
    if (allowedSystemRoles.includes(req.user.systemRole)) {
      return next();
    }
    return next(new ApiError(403, 'Insufficient role permissions for this inventory operation.'));
  };
};
