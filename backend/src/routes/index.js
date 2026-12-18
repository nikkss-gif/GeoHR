import { Router } from 'express';
import authRoutes from './auth.routes.js';
import dashboardRoutes from './dashboard.routes.js';
import employeeRoutes from './employee.routes.js';
import departmentRoutes from './department.routes.js';
import notificationRoutes from './notification.routes.js';
import reportRoutes from './report.routes.js';
import settingsRoutes from './settings.routes.js';
import organizationRoutes from './organization.routes.js';
import inventoryRoutes from './inventory.routes.js';

const router = Router();

router.use('/auth', authRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/employees', employeeRoutes);
router.use('/departments', departmentRoutes);
router.use('/notifications', notificationRoutes);
router.use('/reports', reportRoutes);
router.use('/settings', settingsRoutes);
router.use('/org', organizationRoutes);
router.use('/inventory', inventoryRoutes);

export default router;
