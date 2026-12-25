import { rateLimit } from 'express-rate-limit';
import { env } from '../config/env.js';

const isTest = env.NODE_ENV === 'test';

const makeLimiter = (windowMs, max, message) =>
  rateLimit({
    windowMs,
    max: isTest ? 1000 : max,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_req, res) => {
      res.status(429).json({
        error: {
          code: 'RATE_LIMITED',
          message,
        },
      });
    },
  });

export const loginLimiter = makeLimiter(
  15 * 60 * 1000,
  10,
  'Too many login attempts. Please wait 15 minutes and try again.'
);

export const submitLimiter = makeLimiter(
  15 * 60 * 1000,
  15,
  'Too many disposal requests from this IP. Please try again later.'
);

export const trackLimiter = makeLimiter(
  15 * 60 * 1000,
  60,
  'Too many tracking lookup attempts. Please wait and try again.'
);

export const qrLimiter = makeLimiter(
  60 * 1000,
  40,
  'Too many QR code requests. Please try again shortly.'
);
