import bcrypt from 'bcryptjs';
import { getPrisma } from '../config/prisma.js';
import { ApiError } from '../utils/apiError.js';
import { env } from '../config/env.js';

/** POST /api/auth/login — Authenticate admin user & create PostgreSQL session. */
export async function login(req, res, next) {
  const prisma = getPrisma();
  if (!prisma) {
    next(new ApiError(503, 'DB_UNAVAILABLE', 'Database is not configured.'));
    return;
  }

  const { email, password } = req.validated.body;
  const user = await prisma.user.findUnique({ where: { email } });

  // Generic error message prevents revealing whether an email exists.
  if (!user || !user.isActive || user.role !== 'ADMIN') {
    next(new ApiError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.'));
    return;
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    next(new ApiError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.'));
    return;
  }

  // Regenerate session ID on login to prevent session fixation attacks.
  req.session.regenerate((regenErr) => {
    if (regenErr) {
      next(regenErr);
      return;
    }

    req.session.userId = user.id;
    req.session.role = user.role;

    req.session.save((saveErr) => {
      if (saveErr) {
        next(saveErr);
        return;
      }

      res.setHeader('Cache-Control', 'private, no-store');
      res.json({
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
      });
    });
  });
}

/** POST /api/auth/logout — Destroy PostgreSQL session and clear cookie. */
export function logout(req, res, next) {
  const clearCookieOptions = {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.NODE_ENV === 'production',
    path: '/',
  };

  if (!req.session) {
    res.clearCookie('ecotrack.sid', clearCookieOptions);
    res.json({ ok: true });
    return;
  }

  req.session.destroy((err) => {
    if (err) {
      next(err);
      return;
    }
    res.clearCookie('ecotrack.sid', clearCookieOptions);
    res.json({ ok: true });
  });
}

/** GET /api/auth/me — Return current authenticated admin user. */
export function getCurrentUser(req, res) {
  res.setHeader('Cache-Control', 'private, no-store');
  res.json({ user: req.user });
}

