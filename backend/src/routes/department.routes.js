import { Router } from 'express';
import * as departmentController from '../controllers/department.controller.js';
import { authenticate, authorize } from '../middlewares/auth.middleware.js';
import { resolveCompanyContext } from '../middlewares/company.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import {
  assignDepartmentEmployeesSchema,
  createDepartmentSchema,
  updateDepartmentSchema,
} from '../validators/department.validator.js';

const router = Router();
router.use(authenticate, resolveCompanyContext);

/**
 * @swagger
 * /departments:
 *   get:
 *     summary: List all departments with headcount statistics
 *     tags: [Departments]
 *     responses:
 *       200: { description: Department list }
 */
router.get('/', departmentController.list);
router.post('/', authorize('ADMIN'), validate(createDepartmentSchema), departmentController.create);
router.put('/:id', authorize('ADMIN'), validate(updateDepartmentSchema), departmentController.update);
router.delete('/:id', authorize('ADMIN'), departmentController.remove);
router.post(
  '/:id/assign',
  authorize('ADMIN'),
  validate(assignDepartmentEmployeesSchema),
  departmentController.assignEmployees
);

export default router;
