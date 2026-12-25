import { Router } from 'express';
import { listHubs, listItemTypes } from '../controllers/catalogController.js';
import { createRequest } from '../controllers/requestController.js';
import { generateTrackingQr, lookupTracking } from '../controllers/trackController.js';
import { validate } from '../middleware/validate.js';
import { qrLimiter, submitLimiter, trackLimiter } from '../middleware/rateLimiters.js';
import {
  createRequestSchema,
  qrRequestSchema,
  trackLookupSchema,
} from '../validators/requestSchemas.js';

const router = Router();

router.get('/item-types', listItemTypes);
router.get('/hubs', listHubs);
router.post('/requests', submitLimiter, validate(createRequestSchema), createRequest);
router.post('/track/lookup', trackLimiter, validate(trackLookupSchema), lookupTracking);
router.post('/track/qr', qrLimiter, validate(qrRequestSchema), generateTrackingQr);

export default router;

