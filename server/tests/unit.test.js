import { describe, expect, it } from 'vitest';
import express from 'express';
import { rateLimit } from 'express-rate-limit';
import request from 'supertest';
import {
  generateReferenceCode,
  generateTrackingToken,
  hashTrackingToken,
} from '../src/services/trackingToken.js';
import {
  getAllowedNextStatuses,
  validateStatusTransition,
} from '../src/services/stateMachine.js';
import { generateQrPngBuffer } from '../src/services/qrService.js';

describe('trackingToken service', () => {
  it('generates a 192-bit URL-safe token and deterministic 64-char SHA-256 hash', () => {
    const a = generateTrackingToken();
    const b = generateTrackingToken();

    expect(a.rawToken).toMatch(/^[A-Za-z0-9_-]{32}$/);
    expect(a.tokenHash).toMatch(/^[a-f0-9]{64}$/);
    expect(hashTrackingToken(a.rawToken)).toBe(a.tokenHash);
    expect(a.rawToken).not.toBe(b.rawToken);
    expect(a.tokenHash).not.toBe(b.tokenHash);
  });

  it('generates readable non-sequential reference codes', () => {
    const code = generateReferenceCode();
    expect(code).toMatch(/^ECO-\d{2}-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}$/);
  });
});

describe('stateMachine service', () => {
  it('allows DROP_OFF walk-in SUBMITTED -> COLLECTED', () => {
    const res = validateStatusTransition(
      { intakeMethod: 'DROP_OFF', status: 'SUBMITTED', isDemo: false },
      { toStatus: 'COLLECTED', hubOrFacility: 'Test Hub' }
    );
    expect(res.verificationLevel).toBe('OPERATOR_LOGGED');
    expect(res.hubOrFacility).toBe('Test Hub');
  });

  it('rejects PICKUP SUBMITTED -> COLLECTED (must schedule first)', () => {
    expect(() =>
      validateStatusTransition(
        { intakeMethod: 'PICKUP', status: 'SUBMITTED', isDemo: false },
        { toStatus: 'COLLECTED' }
      )
    ).toThrow(/Cannot move a PICKUP request from SUBMITTED to COLLECTED/);
  });

  it('blocks transitions out of terminal states', () => {
    for (const term of ['RECYCLED', 'REUSED', 'CANCELLED', 'REJECTED']) {
      expect(getAllowedNextStatuses('DROP_OFF', term)).toEqual([]);
      expect(getAllowedNextStatuses('PICKUP', term)).toEqual([]);
    }
  });

  it('requires reasonCode and internalNote for CANCELLED and REJECTED', () => {
    expect(() =>
      validateStatusTransition(
        { intakeMethod: 'PICKUP', status: 'SUBMITTED', isDemo: false },
        { toStatus: 'CANCELLED' }
      )
    ).toThrow(/reasonCode is required/);

    expect(() =>
      validateStatusTransition(
        { intakeMethod: 'PICKUP', status: 'SUBMITTED', isDemo: false },
        { toStatus: 'REJECTED', reasonCode: 'UNSAFE_CONDITION', internalNote: 'no' }
      )
    ).toThrow(/internal note/i);

    const ok = validateStatusTransition(
      { intakeMethod: 'PICKUP', status: 'SUBMITTED', isDemo: false },
      {
        toStatus: 'REJECTED',
        reasonCode: 'UNSAFE_CONDITION',
        internalNote: 'Swollen lithium battery noted in photos.',
      }
    );
    expect(ok.publicNote).toBe('Flagged for unsafe condition; seek specialized guidance.');
  });

  it('forces DEMO_SIMULATED on demo requests even if FACILITY_CONFIRMED is sent', () => {
    const res = validateStatusTransition(
      { intakeMethod: 'DROP_OFF', status: 'AT_FACILITY', isDemo: true },
      {
        toStatus: 'RECYCLED',
        verificationLevel: 'FACILITY_CONFIRMED',
        hubOrFacility: 'Demo Facility',
        evidenceRef: 'REF-1',
      }
    );
    expect(res.verificationLevel).toBe('DEMO_SIMULATED');
  });

  it('requires hubOrFacility and evidenceRef for non-demo FACILITY_CONFIRMED', () => {
    expect(() =>
      validateStatusTransition(
        { intakeMethod: 'DROP_OFF', status: 'AT_FACILITY', isDemo: false },
        { toStatus: 'RECYCLED', verificationLevel: 'FACILITY_CONFIRMED' }
      )
    ).toThrow(/requires both hubOrFacility and evidenceRef/);

    const ok = validateStatusTransition(
      { intakeMethod: 'DROP_OFF', status: 'AT_FACILITY', isDemo: false },
      {
        toStatus: 'RECYCLED',
        verificationLevel: 'FACILITY_CONFIRMED',
        hubOrFacility: 'Verified Partner Plant',
        evidenceRef: 'MANIFEST-2026-009',
      }
    );
    expect(ok.verificationLevel).toBe('FACILITY_CONFIRMED');
  });

  it('rejects SELF_REPORTED on admin transitions and DEMO_SIMULATED on real rows', () => {
    expect(() =>
      validateStatusTransition(
        { intakeMethod: 'DROP_OFF', status: 'SUBMITTED', isDemo: false },
        { toStatus: 'SCHEDULED', verificationLevel: 'SELF_REPORTED' }
      )
    ).toThrow(/SELF_REPORTED/);

    expect(() =>
      validateStatusTransition(
        { intakeMethod: 'DROP_OFF', status: 'SUBMITTED', isDemo: false },
        { toStatus: 'SCHEDULED', verificationLevel: 'DEMO_SIMULATED' }
      )
    ).toThrow(/DEMO_SIMULATED/);
  });
});

describe('qrService', () => {
  it('generates a valid PNG buffer', async () => {
    const buf = await generateQrPngBuffer('https://example.com/track#sampletoken', 256);
    expect(Buffer.isBuffer(buf)).toBe(true);
    // PNG magic bytes: 89 50 4E 47
    expect(buf.subarray(0, 4)).toEqual(Buffer.from([0x89, 0x50, 0x4e, 0x47]));
  });
});

describe('rate-limit envelope contract', () => {
  it('returns 429 RATE_LIMITED once threshold is exceeded', async () => {
    const app = express();
    app.use(
      rateLimit({
        windowMs: 60_000,
        max: 2,
        handler: (_req, res) =>
          res.status(429).json({ error: { code: 'RATE_LIMITED', message: 'Limited' } }),
      })
    );
    app.get('/ping', (_req, res) => res.json({ ok: true }));

    expect((await request(app).get('/ping')).status).toBe(200);
    expect((await request(app).get('/ping')).status).toBe(200);
    const blocked = await request(app).get('/ping');
    expect(blocked.status).toBe(429);
    expect(blocked.body.error.code).toBe('RATE_LIMITED');
  });
});
