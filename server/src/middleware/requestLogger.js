/**
 * Lightweight HTTP request logger.
 * Intentionally logs ONLY method, path (without query strings), status, and duration
 * so tokens, cookies, emails, or request bodies never appear in logs.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
export function requestLogger(req, res, next) {
  const startedAt = Date.now();

  res.on('finish', () => {
    const durationMs = Date.now() - startedAt;
    // Strip query string in case a caller ever appends unexpected parameters.
    const cleanPath = req.originalUrl.split('?')[0];
    console.log(`[http] ${req.method} ${cleanPath} ${res.statusCode} ${durationMs}ms`);
  });

  next();
}
