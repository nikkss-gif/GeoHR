import { Router } from 'express';
import * as orgController from '../controllers/organization.controller.js';
import { authenticate, authorize } from '../middlewares/auth.middleware.js';
import { resolveCompanyContext } from '../middlewares/company.middleware.js';

const router = Router();
router.use(authenticate, resolveCompanyContext);

// Companies
router.get('/companies', orgController.listCompanies);
router.get('/companies/active', orgController.getActiveCompany);
router.put('/companies/:id', authorize('ADMIN'), orgController.updateCompany);

// RBAC Permissions Matrix
router.get('/roles/permissions', authorize('ADMIN'), orgController.getPermissionsMatrix);
router.put('/roles/permissions', authorize('ADMIN'), orgController.updatePermissionEntry);

// Org Chart
router.get('/org-chart', orgController.getOrgChart);

// Projects
router.get('/projects', orgController.listProjects);
router.post('/projects', authorize('ADMIN'), orgController.createProject);
router.put('/projects/:id', authorize('ADMIN'), orgController.updateProject);
router.post('/projects/:id/members', authorize('ADMIN'), orgController.assignProjectMembers);
router.delete('/projects/:id', authorize('ADMIN'), orgController.deleteProject);

export default router;
