import { Router } from 'express';
import * as attendanceController from '../controllers/attendance.controller.js';
import { authenticate, authorize } from '../middlewares/auth.middleware.js';
import { resolveCompanyContext } from '../middlewares/company.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import {
  checkInSchema,
  checkOutSchema,
  upsertAttendanceSchema,
} from '../validators/attendance.validator.js';

const router = Router();
router.use(authenticate, resolveCompanyContext);

/**
 * @swagger
 * /attendance/check-in:
 *   post:
 *     summary: Record employee check-in for today
 *     tags: [Attendance]
 *     responses:
 *       201: { description: Checked in }
 */
router.post('/check-in', validate(checkInSchema), attendanceController.checkIn);
router.post('/check-out', validate(checkOutSchema), attendanceController.checkOut);
router.get('/me', attendanceController.myAttendance);

router.get('/', authorize('ADMIN'), attendanceController.list);
router.get('/monthly-report', authorize('ADMIN'), attendanceController.monthlyReport);
router.post('/record', authorize('ADMIN'), validate(upsertAttendanceSchema), attendanceController.upsert);

export default router;
