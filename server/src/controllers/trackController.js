import { ApiError } from '../utils/apiError.js';
import { generateQrPngBuffer } from '../services/qrService.js';
import {
  buildTrackingUrl,
  lookupPublicTracking,
  verifyTrackingTokenExists,
} from '../services/requestService.js';

/** POST /api/track/lookup — Zero-PII public lookup using high-entropy token. */
export async function lookupTracking(req, res) {
  const record = await lookupPublicTracking(req.validated.body.token);
  res.setHeader('Cache-Control', 'private, no-store');
  res.json({ data: record });
}

/** POST /api/track/qr — Generate in-memory PNG QR code encoding private tracking URL. */
export async function generateTrackingQr(req, res) {
  const { token, size } = req.validated.body;
  const exists = await verifyTrackingTokenExists(token);
  if (!exists) {
    throw new ApiError(404, 'TRACKING_NOT_FOUND', 'No e-waste request matched this tracking token.');
  }

  const png = await generateQrPngBuffer(buildTrackingUrl(token), size);
  res.setHeader('Content-Type', 'image/png');
  res.setHeader('Cache-Control', 'private, no-store');
  res.status(200).send(png);
}

