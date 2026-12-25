import { z } from 'zod';
import { ApiError } from '../utils/apiError.js';

/**
 * Express middleware validating `body`, `query`, or `params` with a Zod 4 schema.
 * Stores the parsed output on `req.validated[source]`.
 *
 * @param {import('zod').ZodTypeAny} schema
 * @param {'body'|'query'|'params'} [source='body']
 */
export function validate(schema, source = 'body') {
  return (req, _res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const flattened = z.flattenError(result.error);
      const details = [];

      for (const [field, messages] of Object.entries(flattened.fieldErrors)) {
        for (const message of messages || []) {
          details.push({ field, message });
        }
      }
      for (const message of flattened.formErrors) {
        details.push({ message });
      }

      next(new ApiError(400, 'VALIDATION_ERROR', 'Invalid request data.', details));
      return;
    }

    if (!req.validated) req.validated = {};
    req.validated[source] = result.data;
    next();
  };
}
