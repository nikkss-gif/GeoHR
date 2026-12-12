import { Router } from 'express';
import * as settingsController from '../controllers/settings.controller.js';
import { authenticate, authorize } from '../middlewares/auth.middleware.js';
import { resolveCompanyContext } from '../middlewares/company.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import { createHolidaySchema, updateCompanySettingsSchema } from '../validators/other.validator.js';

const router = Router();
router.use(authenticate, resolveCompanyContext);

/**
 * @swagger
 * /settings/company:
 *   get:
 *     summary: Get company profile & system preferences
 *     tags: [Settings]
 *     responses:
 *       200: { description: Company settings }
 */
router.get('/company', settingsController.getCompany);
router.put(
  '/company',
  authorize('ADMIN'),
  validate(updateCompanySettingsSchema),
  settingsController.updateCompany
);

router.get('/holidays', settingsController.listHolidays);
router.post('/holidays', authorize('ADMIN'), validate(createHolidaySchema), settingsController.createHoliday);
router.delete('/holidays/:id', authorize('ADMIN'), settingsController.deleteHoliday);

export default router;
