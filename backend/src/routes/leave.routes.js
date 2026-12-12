import { Router } from 'express';
import * as leaveController from '../controllers/leave.controller.js';
import { authenticate, authorize } from '../middlewares/auth.middleware.js';
import { resolveCompanyContext } from '../middlewares/company.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import {
  createLeaveSchema,
  createLeaveTypeSchema,
  reviewLeaveSchema,
  updateLeaveTypeSchema,
} from '../validators/leave.validator.js';

const router = Router();
router.use(authenticate, resolveCompanyContext);

/**
 * @swagger
 * /leaves:
 *   get:
 *     summary: List leave applications (all for Admin, own for Employee)
 *     tags: [Leaves]
 *     responses:
 *       200: { description: Paginated leave requests }
 */
router.get('/types', leaveController.listLeaveTypes);
router.post('/types', authorize('ADMIN'), validate(createLeaveTypeSchema), leaveController.createLeaveType);
router.put('/types/:id', authorize('ADMIN'), validate(updateLeaveTypeSchema), leaveController.updateLeaveType);

router.get('/my-balances', leaveController.myBalances);
router.get('/calendar', leaveController.calendar);
router.get('/', leaveController.list);
router.post('/', validate(createLeaveSchema), leaveController.apply);
router.patch('/:id/review', authorize('ADMIN'), validate(reviewLeaveSchema), leaveController.review);
router.patch('/:id/cancel', leaveController.cancel);

export default router;
