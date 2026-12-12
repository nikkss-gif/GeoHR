import { Router } from 'express';
import * as dashboardController from '../controllers/dashboard.controller.js';
import { authenticate, authorize } from '../middlewares/auth.middleware.js';
import { resolveCompanyContext } from '../middlewares/company.middleware.js';

const router = Router();
router.use(authenticate, resolveCompanyContext);

/**
 * @swagger
 * /dashboard/admin:
 *   get:
 *     summary: Get HR/Admin dashboard metrics and analytics
 *     tags: [Dashboard]
 *     responses:
 *       200: { description: Admin analytics payload }
 */
router.get('/admin', authorize('ADMIN'), dashboardController.getAdminDashboard);

router.get('/employee', dashboardController.getEmployeeDashboard);
router.get('/activities', authorize('ADMIN'), dashboardController.getActivityLogs);

export default router;
