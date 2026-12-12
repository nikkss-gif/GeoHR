import { Router } from 'express';
import * as employeeController from '../controllers/employee.controller.js';
import { authenticate, authorize } from '../middlewares/auth.middleware.js';
import { resolveCompanyContext } from '../middlewares/company.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import { uploadAvatar } from '../config/upload.js';
import {
  createEmployeeSchema,
  updateEmployeeSchema,
  updateMyProfileSchema,
} from '../validators/employee.validator.js';

const router = Router();

router.use(authenticate, resolveCompanyContext);

/**
 * @swagger
 * /employees:
 *   get:
 *     summary: List employees with search and filters (Admin)
 *     tags: [Employees]
 *     responses:
 *       200: { description: Paginated employee directory }
 */
router.get('/', authorize('ADMIN'), employeeController.list);
router.get('/designations', authorize('ADMIN'), employeeController.designations);

router.put('/me/profile', validate(updateMyProfileSchema), employeeController.updateMe);
router.post('/me/avatar', uploadAvatar.single('avatar'), employeeController.uploadMyAvatar);

router.get('/:id', employeeController.getOne);
router.post('/', authorize('ADMIN'), validate(createEmployeeSchema), employeeController.create);
router.put('/:id', authorize('ADMIN'), validate(updateEmployeeSchema), employeeController.update);
router.delete('/:id', authorize('ADMIN'), employeeController.remove);

export default router;
