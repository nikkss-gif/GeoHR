import { Router } from 'express';
import * as documentController from '../controllers/document.controller.js';
import { authenticate, authorize } from '../middlewares/auth.middleware.js';
import { uploadDocument } from '../config/upload.js';

const router = Router();
router.use(authenticate);

/**
 * @swagger
 * /documents:
 *   get:
 *     summary: List documents (Admin sees all, Employee sees personal & company-wide)
 *     tags: [Documents]
 *     responses:
 *       200: { description: Document list }
 */
router.get('/', documentController.list);
router.post('/', authorize('ADMIN'), uploadDocument.single('file'), documentController.upload);
router.get('/:id/download', documentController.download);
router.delete('/:id', authorize('ADMIN'), documentController.remove);

export default router;
