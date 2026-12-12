import { Router } from 'express';
import * as reportController from '../controllers/report.controller.js';
import { authenticate, authorize } from '../middlewares/auth.middleware.js';
import { resolveCompanyContext } from '../middlewares/company.middleware.js';

const router = Router();
router.use(authenticate, resolveCompanyContext, authorize('ADMIN'));

/**
 * @swagger
 * /reports/preview:
 *   get:
 *     summary: Preview tabular report data (employees, attendance, leaves, payroll)
 *     tags: [Reports]
 *     responses:
 *       200: { description: Report rows }
 */
router.get('/preview', reportController.preview);
router.get('/export', reportController.exportCsv);

export default router;
