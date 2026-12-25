import { PrismaClient } from '@prisma/client';
import { env } from './env.js';

/**
 * Lazily created singleton Prisma Client.
 * Returning null when DATABASE_URL is unset allows the Milestone 1 dev server
 * to boot cleanly before Neon credentials are configured.
 *
 * @type {PrismaClient | null}
 */
let prismaInstance = null;

/**
 * Ensures Prisma receives PgBouncer-compatible flags when connecting to Neon's
 * `-pooler` endpoint, even if the raw URL copied from the console omits them.
 *
 * @param {string} rawUrl
 * @returns {string}
 */
function normalizeRuntimeDatabaseUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.hostname.includes('-pooler')) {
      if (!parsed.searchParams.has('pgbouncer')) {
        parsed.searchParams.set('pgbouncer', 'true');
      }
      if (!parsed.searchParams.has('pool_timeout')) {
        parsed.searchParams.set('pool_timeout', '20');
      }
    }
    return parsed.toString();
  } catch {
    return rawUrl;
  }
}

/**
 * @returns {PrismaClient | null}
 */
export function getPrisma() {
  if (!env.DATABASE_URL) {
    return null;
  }

  if (!prismaInstance) {
    prismaInstance = new PrismaClient({
      datasources: {
        db: { url: normalizeRuntimeDatabaseUrl(env.DATABASE_URL) },
      },
      log: env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
    });
  }

  return prismaInstance;
}

/**
 * Gracefully close the database connection pool on process shutdown.
 */
export async function disconnectPrisma() {
  if (prismaInstance) {
    await prismaInstance.$disconnect();
    prismaInstance = null;
  }
}
