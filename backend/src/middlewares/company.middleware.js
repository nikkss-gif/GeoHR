import { prisma } from '../config/prisma.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const resolveCompanyContext = asyncHandler(async (req, res, next) => {
  let company = await prisma.company.findFirst({
    where: { slug: 'geoplanet' },
  });
  if (!company) {
    company = await prisma.company.findFirst({
      where: { isDefault: true },
    });
  }
  if (!company) {
    company = await prisma.company.findFirst({ orderBy: { createdAt: 'asc' } });
  }

  req.company = company || null;
  req.companyId = company?.id || null;
  next();
});
