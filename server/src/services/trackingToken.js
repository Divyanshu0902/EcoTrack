import crypto from 'node:crypto';

const REF_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

/**
 * Generates a high-entropy 192-bit URL-safe tracking token and its SHA-256 hex digest.
 * Only `tokenHash` is stored in PostgreSQL; `rawToken` is returned once to the requester.
 *
 * @returns {{ rawToken: string, tokenHash: string }}
 */
export function generateTrackingToken() {
  const rawToken = crypto.randomBytes(24).toString('base64url');
  return { rawToken, tokenHash: hashTrackingToken(rawToken) };
}

/**
 * Computes the SHA-256 hex digest for a raw tracking token.
 *
 * @param {string} rawToken
 * @returns {string} 64-char lowercase hex SHA-256 hash
 */
export function hashTrackingToken(rawToken) {
  return crypto.createHash('sha256').update(String(rawToken)).digest('hex');
}

/**
 * Generates a short human-readable reference code (e.g. "ECO-26-7K9P").
 * STRICTLY for display, phone support, and authenticated admin search —
 * NEVER used to authorize public tracking access.
 *
 * @returns {string}
 */
export function generateReferenceCode() {
  const year = String(new Date().getUTCFullYear()).slice(-2);
  const bytes = crypto.randomBytes(4);
  let suffix = '';
  for (let i = 0; i < 4; i += 1) {
    suffix += REF_ALPHABET[bytes[i] % REF_ALPHABET.length];
  }
  return `ECO-${year}-${suffix}`;
}

