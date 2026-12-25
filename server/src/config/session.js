import pg from 'pg';
import session from 'express-session';
import connectPgSimple from 'connect-pg-simple';
import { env } from './env.js';

const PgSessionStore = connectPgSimple(session);

/** @type {pg.Pool | null} */
let sessionPool = null;

/**
 * Returns a shared node-postgres Pool for `connect-pg-simple` using Neon's pooled DATABASE_URL.
 *
 * @returns {pg.Pool | null}
 */
export function getSessionPool() {
  if (!env.DATABASE_URL) return null;
  if (!sessionPool) {
    sessionPool = new pg.Pool({
      connectionString: env.DATABASE_URL,
      max: 5,
    });
  }
  return sessionPool;
}

/**
 * Closes the session pool gracefully during shutdown or test teardown.
 */
export async function closeSessionPool() {
  if (sessionPool) {
    await sessionPool.end();
    sessionPool = null;
  }
}

/**
 * Builds express-session middleware backed by Neon PostgreSQL (`user_sessions`).
 * Prisma Migrate remains the sole owner of `user_sessions` (`createTableIfMissing: false`).
 *
 * @returns {import('express').RequestHandler}
 */
export function createSessionMiddleware() {
  const pool = getSessionPool();
  const isProd = env.NODE_ENV === 'production';

  // Production fails closed in env.js if SESSION_SECRET < 32 chars.
  const secret = env.SESSION_SECRET || 'dev-only-ephemeral-session-secret-change-in-env';

  return session({
    name: 'ecotrack.sid',
    secret,
    resave: false,
    saveUninitialized: false,
    rolling: false,
    store: pool
      ? new PgSessionStore({
          pool,
          tableName: 'user_sessions',
          createTableIfMissing: false,
          pruneSessionInterval: env.NODE_ENV === 'test' ? false : 15 * 60,
        })
      : undefined,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: isProd,
      maxAge: 24 * 60 * 60 * 1000,
    },
  });
}
