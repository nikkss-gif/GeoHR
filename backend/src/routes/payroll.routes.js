import { Router } from 'express';
import * as payrollController from '../controllers/payroll.controller.js';
import { authenticate, authorize } from '../middlewares/auth.middleware.js';
import { resolveCompanyContext } from '../middlewares/company.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import {
  generatePayrollSchema,
  updatePayrollStatusSchema,
  upsertSalaryStructureSchema,
} from '../validators/payroll.validator.js';

const router = Router();
router.use(authenticate, resolveCompanyContext);

/**
 * @swagger
 * /payroll:
 *   get:
 *     summary: List payroll records (Admin sees all, Employee sees own)
 *     tags: [Payroll]
 *     responses:
 *       200: { description: Payroll list }
 */
router.get('/salary-structures', authorize('ADMIN'), payrollController.listSalaryStructures);
router.put(
  '/salary-structures',
  authorize('ADMIN'),
  validate(upsertSalaryStructureSchema),
  payrollController.upsertSalaryStructure
);

router.get('/me', payrollController.myPayroll);
router.get('/', payrollController.list);
router.post('/generate', authorize('ADMIN'), validate(generatePayrollSchema), payrollController.generate);
router.patch('/:id/status', authorize('ADMIN'), validate(updatePayrollStatusSchema), payrollController.updateStatus);
router.get('/:id/payslip', payrollController.downloadPayslip);

export default router;
