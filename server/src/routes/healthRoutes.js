import { Router } from 'express';
import { getPrisma } from '../config/prisma.js';

const router = Router();

/**
 * GET /api/health
 * Reports API status and PostgreSQL connectivity without leaking sensitive info.
 */
router.get('/', async (_req, res) => {
  const prisma = getPrisma();

  if (!prisma) {
    res.status(200).json({
      status: 'degraded',
      service: 'ecotrack-server',
      db: 'not_configured',
      timestamp: new Date().toISOString(),
    });
    return;
  }

  try {
    await prisma.$queryRaw`SELECT 1`;
    res.status(200).json({
      status: 'ok',
      service: 'ecotrack-server',
      db: 'connected',
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.error('[health] Database check failed:', err?.message);
    res.status(503).json({
      status: 'degraded',
      service: 'ecotrack-server',
      db: 'disconnected',
      timestamp: new Date().toISOString(),
    });
  }
});

export default router;
