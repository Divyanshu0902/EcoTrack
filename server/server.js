import { env } from './src/config/env.js';
import { disconnectPrisma } from './src/config/prisma.js';
import { closeSessionPool } from './src/config/session.js';
import app from './src/app.js';

const server = app.listen(env.PORT, () => {
  console.log(`EcoTrack API listening on http://localhost:${env.PORT} (${env.NODE_ENV})`);
});

/**
 * Gracefully stop accepting requests and close DB connections on shutdown signals.
 *
 * @param {string} signal
 */
async function shutdown(signal) {
  console.log(`[server] Received ${signal}. Shutting down gracefully...`);

  // Force exit after 10s if keep-alive sockets prevent server.close() from completing.
  const forceExitTimer = setTimeout(() => {
    console.error('[server] Forced shutdown after timeout.');
    process.exit(1);
  }, 10_000);
  forceExitTimer.unref();

  server.close(async () => {
    await Promise.allSettled([disconnectPrisma(), closeSessionPool()]);
    clearTimeout(forceExitTimer);
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
