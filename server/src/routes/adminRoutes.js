import { Router } from 'express';
import {
  getRequest,
  getSummary,
  listRequests,
  updateStatus,
} from '../controllers/adminController.js';
import { csrfGuard } from '../middleware/csrfGuard.js';
import { requireAdmin } from '../middleware/requireAdmin.js';
import { validate } from '../middleware/validate.js';
import {
  listAdminRequestsSchema,
  requestIdParamSchema,
  updateStatusSchema,
} from '../validators/adminSchemas.js';

const router = Router();

// Every admin route requires an authenticated active ADMIN session + CSRF guard on mutations.
router.use(requireAdmin);
router.use(csrfGuard);

router.get('/summary', getSummary);
router.get('/requests', validate(listAdminRequestsSchema, 'query'), listRequests);
router.get('/requests/:id', validate(requestIdParamSchema, 'params'), getRequest);
router.patch(
  '/requests/:id/status',
  validate(requestIdParamSchema, 'params'),
  validate(updateStatusSchema, 'body'),
  updateStatus
);

export default router;

