import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { allowedOrigins } from './config/env.js';
import { createSessionMiddleware } from './config/session.js';
import { requestLogger } from './middleware/requestLogger.js';
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js';
import { ApiError } from './utils/apiError.js';
import healthRoutes from './routes/healthRoutes.js';
import publicRoutes from './routes/publicRoutes.js';
import authRoutes from './routes/authRoutes.js';
import adminRoutes from './routes/adminRoutes.js';

/**
 * Creates and configures the Express application.
 * Exported separately from server.js so Supertest can test routes without binding a port.
 */
export function createApp() {
  const app = express();

  // Trust Render's reverse proxy so secure cookies and client IPs work accurately.
  app.set('trust proxy', 1);

  // Security headers (X-Content-Type-Options, X-Frame-Options, Referrer-Policy, etc.)
  app.use(
    helmet({
      referrerPolicy: { policy: 'no-referrer' },
    })
  );

  // Strict CORS allowlist (in prod, Cloudflare Pages Function proxy makes requests same-origin).
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(new ApiError(403, 'CORS_FORBIDDEN', 'Origin not allowed by CORS policy.'));
      },
      credentials: true,
    })
  );

  // Parse JSON payloads with a conservative size cap.
  app.use(express.json({ limit: '100kb' }));

  // Minimal safe request logging.
  app.use(requestLogger);

  // Public health check (kept before session middleware so Render pings don't touch sessions).
  app.use('/api/health', healthRoutes);

  // Public catalog, submission & token-based tracking APIs.
  app.use('/api', publicRoutes);

  // Session middleware backed by Neon PostgreSQL (`user_sessions` via connect-pg-simple).
  const sessionMiddleware = createSessionMiddleware();
  app.use('/api/auth', sessionMiddleware, authRoutes);
  app.use('/api/admin', sessionMiddleware, adminRoutes);

  // 404 & centralized error handling (must be registered last).
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

const app = createApp();
export default app;
