import { Router } from 'express';
import { getCurrentUser, login, logout } from '../controllers/authController.js';
import { csrfGuard } from '../middleware/csrfGuard.js';
import { loginLimiter } from '../middleware/rateLimiters.js';
import { requireAdmin } from '../middleware/requireAdmin.js';
import { validate } from '../middleware/validate.js';
import { loginSchema } from '../validators/authSchemas.js';

const router = Router();

router.post('/login', loginLimiter, csrfGuard, validate(loginSchema), login);
router.post('/logout', csrfGuard, logout);
router.get('/me', requireAdmin, getCurrentUser);

export default router;

