import { getPrisma } from '../config/prisma.js';
import { ApiError } from '../utils/apiError.js';

/**
 * Authorization guard for `/api/admin/*` endpoints.
 * Re-checks the User row in PostgreSQL so deactivated admins lose access immediately.
 */
export async function requireAdmin(req, _res, next) {
  const userId = req.session?.userId;
  if (!userId) {
    next(new ApiError(401, 'UNAUTHENTICATED', 'Administrator sign-in is required.'));
    return;
  }

  const prisma = getPrisma();
  if (!prisma) {
    next(new ApiError(503, 'DB_UNAVAILABLE', 'Database is not configured.'));
    return;
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true, name: true, role: true, isActive: true },
  });

  if (!user || !user.isActive) {
    req.session.destroy(() => {});
    next(new ApiError(401, 'UNAUTHENTICATED', 'Session is no longer valid.'));
    return;
  }

  if (user.role !== 'ADMIN') {
    next(new ApiError(403, 'FORBIDDEN', 'Administrator role is required.'));
    return;
  }

  req.user = user;
  next();
}
