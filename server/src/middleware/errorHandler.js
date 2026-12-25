import { env } from '../config/env.js';
import { ApiError } from '../utils/apiError.js';

/**
 * Catch-all 404 middleware for unknown API routes.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} _res
 * @param {import('express').NextFunction} next
 */
export function notFoundHandler(req, _res, next) {
  next(new ApiError(404, 'ROUTE_NOT_FOUND', `Route not found: ${req.method} ${req.path}`));
}

/**
 * Centralized JSON error handler.
 * Never exposes stack traces or internal database details in production.
 *
 * @param {Error} err
 * @param {import('express').Request} _req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} _next
 */
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
  if (err instanceof ApiError) {
    const payload = {
      error: {
        code: err.code,
        message: err.message,
      },
    };
    if (err.details) {
      payload.error.details = err.details;
    }
    res.status(err.statusCode).json(payload);
    return;
  }

  // Handle malformed JSON request bodies gracefully.
  if (err?.type === 'entity.parse.failed') {
    res.status(400).json({
      error: {
        code: 'INVALID_JSON',
        message: 'Request body must be valid JSON.',
      },
    });
    return;
  }

  // Log internally without leaking internals to the HTTP client.
  console.error('[error]', env.NODE_ENV === 'production' ? err?.message : err);

  res.status(500).json({
    error: {
      code: 'INTERNAL_ERROR',
      message: 'An unexpected server error occurred.',
    },
  });
}
