import 'dotenv/config';
import { z } from 'zod';

const postgresUrlSchema = z
  .string()
  .refine(
    (val) => val === '' || /^postgres(ql)?:\/\//i.test(val),
    'Must start with postgres:// or postgresql://'
  );

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  FRONTEND_URL: z.string().optional().default(''),
  DATABASE_URL: postgresUrlSchema.optional().default(''),
  DIRECT_URL: postgresUrlSchema.optional().default(''),
  SESSION_SECRET: z.string().optional().default(''),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  // Zod 4 standalone error formatter (replaces error.flatten()).
  console.error('Invalid environment configuration:', z.flattenError(parsed.error).fieldErrors);
  process.exit(1);
}

const env = parsed.data;

const rawOrigins =
  env.FRONTEND_URL || (env.NODE_ENV === 'production' ? '' : 'http://localhost:5173');

const allowedOrigins = rawOrigins
  .split(',')
  .map((origin) => origin.trim().replace(/\/$/, ''))
  .filter(Boolean);

// Validate every configured origin is a valid http(s) origin URL.
const originErrors = [];
for (const origin of allowedOrigins) {
  try {
    const u = new URL(origin);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') {
      originErrors.push(origin);
    }
  } catch {
    originErrors.push(origin);
  }
}

if (originErrors.length > 0) {
  console.error(`Invalid FRONTEND_URL origin(s): ${originErrors.join(', ')}`);
  process.exit(1);
}

// Fail closed in production so missing secrets or localhost defaults never slip through.
if (env.NODE_ENV === 'production') {
  const missing = [];
  if (!env.DATABASE_URL) missing.push('DATABASE_URL');
  if (!env.DIRECT_URL) missing.push('DIRECT_URL');
  if (allowedOrigins.length === 0) missing.push('FRONTEND_URL');
  if (env.SESSION_SECRET.length < 32) {
    missing.push('SESSION_SECRET (must be at least 32 characters)');
  }
  if (missing.length > 0) {
    console.error(`Missing required production environment variables: ${missing.join(', ')}`);
    process.exit(1);
  }
  if (!/[?&]sslmode=verify-full\b/i.test(env.DATABASE_URL)) {
    console.warn(
      '[env] Warning: production DATABASE_URL should include sslmode=verify-full to enforce strict TLS verification.'
    );
  }
  if (!/[?&]sslmode=verify-full\b/i.test(env.DIRECT_URL)) {
    console.warn(
      '[env] Warning: production DIRECT_URL should include sslmode=verify-full to enforce strict TLS verification.'
    );
  }
} else if (!env.DATABASE_URL) {
  console.warn(
    '[env] DATABASE_URL is not configured yet. /api/health will report db: "not_configured" until Neon is connected.'
  );
}

/**
 * Validated environment settings shared across server modules.
 */
export { env, allowedOrigins };
