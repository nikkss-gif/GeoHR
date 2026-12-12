import { Router } from 'express';
import * as notificationController from '../controllers/notification.controller.js';
import { authenticate, authorize } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import { announcementSchema } from '../validators/other.validator.js';

const router = Router();
router.use(authenticate);

/**
 * @swagger
 * /notifications:
 *   get:
 *     summary: List notifications for the signed-in user
 *     tags: [Notifications]
 *     responses:
 *       200: { description: Notifications and unread count }
 */
router.get('/', notificationController.list);
router.patch('/read-all', notificationController.markAllRead);
router.patch('/:id/read', notificationController.markRead);
router.post('/announce', authorize('ADMIN'), validate(announcementSchema), notificationController.broadcast);

export default router;
