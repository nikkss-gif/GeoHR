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

// Designations Master
router.get('/designations', orgController.listDesignations);
router.post('/designations', authorize('ADMIN'), orgController.createDesignation);
router.put('/designations/:id', authorize('ADMIN'), orgController.updateDesignation);
router.delete('/designations/:id', authorize('ADMIN'), orgController.deleteDesignation);

// Advisory Board (separate from employees)
router.get('/advisors', authorize('ADMIN'), orgController.listAdvisors);
router.post('/advisors', authorize('ADMIN'), orgController.createAdvisor);
router.patch('/advisors/:id/verify', authorize('ADMIN'), orgController.verifyAdvisor);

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

// Recruitment
router.get('/recruitment/jobs', authorize('ADMIN'), orgController.listJobs);
router.post('/recruitment/jobs', authorize('ADMIN'), orgController.createJob);
router.put('/recruitment/jobs/:id', authorize('ADMIN'), orgController.updateJob);
router.post('/recruitment/jobs/:id/candidates', authorize('ADMIN'), orgController.addCandidate);
router.patch('/recruitment/candidates/:id', authorize('ADMIN'), orgController.updateCandidate);

export default router;
