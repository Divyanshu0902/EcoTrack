import { allowedOrigins } from '../config/env.js';
import { ApiError } from '../utils/apiError.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * CSRF defense for cookie-authenticated endpoints.
 * Requires `X-Requested-With: EcoTrack` and verifies `Origin` when present.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} _res
 * @param {import('express').NextFunction} next
 */
export function csrfGuard(req, _res, next) {
  if (SAFE_METHODS.has(req.method)) {
    next();
    return;
  }

  const requestedWith = req.get('x-requested-with');
  if (requestedWith !== 'EcoTrack') {
    next(
      new ApiError(
        403,
        'CSRF_HEADER_REQUIRED',
        'Missing required security header for state-changing request.'
      )
    );
    return;
  }

  const origin = req.get('origin');
  if (origin && !allowedOrigins.includes(origin.replace(/\/$/, ''))) {
    next(new ApiError(403, 'CSRF_ORIGIN_BLOCKED', 'Request origin is not allowed.'));
    return;
  }

  next();
}
