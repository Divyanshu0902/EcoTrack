/**
 * Structured operational error used across controllers and services.
 * The global error handler turns ApiError into a safe, consistent JSON envelope.
 */
export class ApiError extends Error {
  /**
   * @param {number} statusCode - HTTP status code (e.g. 400, 401, 404, 409)
   * @param {string} code - Machine-readable error code (e.g. VALIDATION_ERROR)
   * @param {string} message - Safe human-readable message for clients
   * @param {Array<{ field?: string, message: string }>} [details] - Optional field errors
   */
  constructor(statusCode, code, message, details = undefined) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}
