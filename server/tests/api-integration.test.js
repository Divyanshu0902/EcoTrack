import fs from 'node:fs';
import path from 'node:path';
import session from 'express-session';
import connectPgSimple from 'connect-pg-simple';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import app from '../src/app.js';
import { disconnectPrisma, getPrisma } from '../src/config/prisma.js';
import { closeSessionPool, getSessionPool } from '../src/config/session.js';
import { hashTrackingToken } from '../src/services/trackingToken.js';

// Safety guard: refuse to execute tests unless local Neon metadata targets ecotrack-dev.
function assertDevBranch() {
  const envLocalPath = path.resolve(process.cwd(), '..', '.env.local');
  const txt = fs.readFileSync(envLocalPath, 'utf8');
  if (!/NEON_BRANCH="?ecotrack-dev"?/.test(txt) || !/br-aged-dew-birfa3gq/.test(txt)) {
    throw new Error('Refusing to run DB integration tests: not targeting ecotrack-dev.');
  }
}

const CSRF_HEADER = { 'X-Requested-With': 'EcoTrack' };
const createdReferenceCodes = [];
const createdSessionIds = [];

describe('Milestone 2 Live Integration Tests (ecotrack-dev)', () => {
  let prisma;
  let laptopTypeId;
  let batteryTypeId;
  let demoHubId;

  beforeAll(async () => {
    assertDevBranch();
    prisma = getPrisma();
    expect(prisma).toBeTruthy();

    const laptop = await prisma.itemType.findUniqueOrThrow({ where: { slug: 'laptops-notebooks' } });
    const battery = await prisma.itemType.findUniqueOrThrow({ where: { slug: 'loose-batteries' } });
    const hub = await prisma.dropOffHub.findUniqueOrThrow({ where: { slug: 'demo-campus-hub' } });
    laptopTypeId = laptop.id;
    batteryTypeId = battery.id;
    demoHubId = hub.id;
  });

  afterAll(async () => {
    if (prisma && createdReferenceCodes.length > 0) {
      await prisma.eWasteRequest.deleteMany({
        where: { referenceCode: { in: createdReferenceCodes } },
      });
    }
    if (prisma && createdSessionIds.length > 0) {
      await prisma.userSession.deleteMany({
        where: { sid: { in: createdSessionIds } },
      });
    }
    await Promise.allSettled([disconnectPrisma(), closeSessionPool()]);
  });

  it('verifies live connect-pg-simple PostgreSQL session lifecycle (set, get, touch, expire, prune, destroy)', async () => {
    const PgStore = connectPgSimple(session);
    const pool = getSessionPool();
    const store = new PgStore({
      pool,
      tableName: 'user_sessions',
      createTableIfMissing: false,
      pruneSessionInterval: false,
    });

    const call = (fn, ...args) =>
      new Promise((resolve, reject) => {
        fn.call(store, ...args, (err, val) => (err ? reject(err) : resolve(val)));
      });

    const activeSid = `vitest-active-${Date.now()}`;
    const expiredSid = `vitest-expired-${Date.now()}`;
    createdSessionIds.push(activeSid, expiredSid);

    // Create & retrieve active session
    await call(store.set, activeSid, {
      cookie: { expires: new Date(Date.now() + 60_000).toISOString(), maxAge: 60_000 },
      userId: 1,
      role: 'ADMIN',
    });
    const activeGot = await call(store.get, activeSid);
    expect(activeGot?.userId).toBe(1);
    expect(activeGot?.role).toBe('ADMIN');

    // Touch extends expiry in PostgreSQL
    const beforeRow = await prisma.userSession.findUniqueOrThrow({ where: { sid: activeSid } });
    await call(store.touch, activeSid, {
      cookie: { expires: new Date(Date.now() + 300_000).toISOString(), maxAge: 300_000 },
    });
    const afterRow = await prisma.userSession.findUniqueOrThrow({ where: { sid: activeSid } });
    expect(afterRow.expire.getTime()).toBeGreaterThan(beforeRow.expire.getTime());

    // Expired session is hidden on get() and deleted by pruneSessions()
    await call(store.set, expiredSid, {
      cookie: { expires: new Date(Date.now() - 60_000).toISOString(), maxAge: -60_000 },
      userId: 1,
    });
    expect(await call(store.get, expiredSid)).toBeUndefined();
    await call(store.pruneSessions);
    expect(await prisma.userSession.findUnique({ where: { sid: expiredSid } })).toBeNull();
    expect(await prisma.userSession.findUnique({ where: { sid: activeSid } })).not.toBeNull();

    // Destroy deletes active row
    await call(store.destroy, activeSid);
    expect(await call(store.get, activeSid)).toBeUndefined();
    expect(await prisma.userSession.findUnique({ where: { sid: activeSid } })).toBeNull();
  });

  it('serves public catalog and DEMO hubs', async () => {
    const typesRes = await request(app).get('/api/item-types');
    expect(typesRes.status).toBe(200);
    expect(typesRes.body.data.length).toBe(8);
    expect(typesRes.body.data.every((t) => t.reviewStatus === 'DRAFT_PLACEHOLDER')).toBe(true);

    const hubsRes = await request(app).get('/api/hubs');
    expect(hubsRes.status).toBe(200);
    expect(hubsRes.body.data.length).toBe(2);
    expect(hubsRes.body.data.every((h) => h.isDemo === true)).toBe(true);
  });

  it('rejects invalid submissions (quantity=0, pickup without contact, high hazard without ack)', async () => {
    const zeroQty = await request(app).post('/api/requests').send({
      itemTypeId: laptopTypeId,
      condition: 'NON_WORKING',
      quantity: 0,
      sourceType: 'INDIVIDUAL',
      intakeMethod: 'DROP_OFF',
      hubId: demoHubId,
      submitterName: 'Test Zero',
    });
    expect(zeroQty.status).toBe(400);
    expect(zeroQty.body.error.code).toBe('VALIDATION_ERROR');

    const badPickup = await request(app).post('/api/requests').send({
      itemTypeId: laptopTypeId,
      condition: 'NON_WORKING',
      quantity: 1,
      sourceType: 'INDIVIDUAL',
      intakeMethod: 'PICKUP',
      submitterName: 'Test No Contact',
    });
    expect(badPickup.status).toBe(400);
    expect(badPickup.body.error.code).toBe('VALIDATION_ERROR');

    const noHazardAck = await request(app).post('/api/requests').send({
      itemTypeId: batteryTypeId,
      condition: 'DAMAGED',
      quantity: 1,
      sourceType: 'INDIVIDUAL',
      intakeMethod: 'DROP_OFF',
      hubId: demoHubId,
      hazardAcknowledged: false,
      submitterName: 'Test Unacked Hazard',
    });
    expect(noHazardAck.status).toBe(400);
    expect(noHazardAck.body.error.code).toBe('HAZARD_ACK_REQUIRED');
  });

  it('runs the full lifecycle: submit -> hash-only DB -> zero-PII track -> QR -> admin login -> status update -> verify -> logout', async () => {
    // 1. Submit DROP_OFF request (against DEMO hub => isDemo=true, DEMO_SIMULATED)
    const submitRes = await request(app).post('/api/requests').send({
      itemTypeId: laptopTypeId,
      customLabel: 'Integration Test Laptop',
      condition: 'REPAIRABLE',
      quantity: 2,
      sourceType: 'INDIVIDUAL',
      intakeMethod: 'DROP_OFF',
      hubId: demoHubId,
      submitterName: 'Private Citizen Name',
      submitterEmail: 'private-citizen@example.invalid',
      contactPhone: '+91 9876543210',
      submitterNotes: 'Do not expose publicly',
    });

    expect(submitRes.status).toBe(201);
    const { referenceCode, trackingToken, trackingUrl } = submitRes.body.data;
    createdReferenceCodes.push(referenceCode);
    expect(trackingToken).toMatch(/^[A-Za-z0-9_-]{32}$/);
    expect(trackingUrl).toContain(`/track#${trackingToken}`);

    // Prove RAW token is NOT stored in PostgreSQL
    const dbRow = await prisma.eWasteRequest.findUniqueOrThrow({ where: { referenceCode } });
    expect(dbRow.trackingTokenHash).toBe(hashTrackingToken(trackingToken));
    expect(dbRow.trackingTokenHash).not.toBe(trackingToken);

    // 2. Public tracking must reject short referenceCode and nonexistent tokens
    const byRefCode = await request(app)
      .post('/api/track/lookup')
      .send({ token: referenceCode });
    expect(byRefCode.status).toBe(400);

    const missing = await request(app)
      .post('/api/track/lookup')
      .send({ token: 'A'.repeat(32) });
    expect(missing.status).toBe(404);

    // 3. Valid token returns public DTO with ZERO PII
    const trackRes = await request(app)
      .post('/api/track/lookup')
      .send({ token: trackingToken });
    expect(trackRes.status).toBe(200);
    expect(trackRes.headers['cache-control']).toBe('private, no-store');
    const pub = trackRes.body.data;
    expect(pub.referenceCode).toBe(referenceCode);
    expect(pub.status).toBe('SUBMITTED');
    expect(pub.verificationLevel).toBe('DEMO_SIMULATED');
    expect(pub.custodyEvents).toHaveLength(1);

    for (const forbidden of [
      'id',
      'trackingTokenHash',
      'submitterName',
      'submitterEmail',
      'contactPhone',
      'pickupArea',
      'submitterNotes',
    ]) {
      expect(pub[forbidden]).toBeUndefined();
    }
    expect(pub.custodyEvents[0].internalNote).toBeUndefined();
    expect(pub.custodyEvents[0].actorUserId).toBeUndefined();
    expect(JSON.stringify(pub)).not.toContain('Private Citizen Name');
    expect(JSON.stringify(pub)).not.toContain('private-citizen@example.invalid');
    expect(JSON.stringify(pub)).not.toContain('9876543210');

    // 4. Dynamic QR PNG endpoint
    const qrRes = await request(app)
      .post('/api/track/qr')
      .send({ token: trackingToken, size: 256 })
      .buffer(true)
      .parse((res, cb) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => cb(null, Buffer.concat(chunks)));
      });
    expect(qrRes.status).toBe(200);
    expect(qrRes.headers['content-type']).toContain('image/png');
    expect(qrRes.headers['cache-control']).toBe('private, no-store');
    expect(qrRes.body.subarray(0, 4)).toEqual(Buffer.from([0x89, 0x50, 0x4e, 0x47]));

    // 5. Protected admin endpoints reject unauthenticated callers
    expect((await request(app).get('/api/auth/me')).status).toBe(401);
    expect((await request(app).get('/api/admin/requests')).status).toBe(401);

    // 6. CSRF header required on login
    const noCsrf = await request(app)
      .post('/api/auth/login')
      .send({ email: process.env.SEED_ADMIN_EMAIL, password: process.env.SEED_ADMIN_PASSWORD });
    expect(noCsrf.status).toBe(403);
    expect(noCsrf.body.error.code).toBe('CSRF_HEADER_REQUIRED');

    // 7. Wrong password returns generic 401
    const badLogin = await request(app)
      .post('/api/auth/login')
      .set(CSRF_HEADER)
      .send({ email: process.env.SEED_ADMIN_EMAIL, password: 'wrong-password-123' });
    expect(badLogin.status).toBe(401);
    expect(badLogin.body.error.code).toBe('INVALID_CREDENTIALS');

    // 8. Valid admin login via cookie agent (logout always runs in finally!)
    const agent = request.agent(app);
    const loginRes = await agent
      .post('/api/auth/login')
      .set(CSRF_HEADER)
      .send({ email: process.env.SEED_ADMIN_EMAIL, password: process.env.SEED_ADMIN_PASSWORD });
    expect(loginRes.status).toBe(200);
    expect(loginRes.headers['set-cookie']?.[0]).toContain('HttpOnly');

    try {
      const meRes = await agent.get('/api/auth/me');
      expect(meRes.status).toBe(200);
      expect(meRes.body.user.role).toBe('ADMIN');

      // 9. Admin list & detail include PII + allowedNextStatuses
      const listRes = await agent.get(`/api/admin/requests?q=${encodeURIComponent(referenceCode)}`);
      expect(listRes.status).toBe(200);
      expect(listRes.body.data.some((r) => r.referenceCode === referenceCode)).toBe(true);

      const detailRes = await agent.get(`/api/admin/requests/${dbRow.id}`);
      expect(detailRes.status).toBe(200);
      expect(detailRes.body.data.submitterName).toBe('Private Citizen Name');
      expect(detailRes.body.data.allowedNextStatuses).toContain('COLLECTED');

      // 10. Illegal direct jump SUBMITTED -> RECYCLED fails with 409
      const badJump = await agent
        .patch(`/api/admin/requests/${dbRow.id}/status`)
        .set(CSRF_HEADER)
        .send({ toStatus: 'RECYCLED' });
      expect(badJump.status).toBe(409);
      expect(badJump.body.error.code).toBe('INVALID_STATUS_TRANSITION');

      // 11. Valid transition SUBMITTED -> COLLECTED (missing CSRF fails with 403 first)
      const missingMutCsrf = await agent
        .patch(`/api/admin/requests/${dbRow.id}/status`)
        .send({ toStatus: 'COLLECTED' });
      expect(missingMutCsrf.status).toBe(403);

      const collectRes = await agent
        .patch(`/api/admin/requests/${dbRow.id}/status`)
        .set(CSRF_HEADER)
        .send({
          toStatus: 'COLLECTED',
          hubOrFacility: 'DEMO — Campus Collection Desk',
          internalNote: 'Admin-only internal handoff note.',
        });
      expect(collectRes.status).toBe(200);
      expect(collectRes.body.data.request.status).toBe('COLLECTED');
      expect(collectRes.body.data.request.verificationLevel).toBe('DEMO_SIMULATED');

      // 12. Verify public tracking reflects updated status WITHOUT leaking internal note or actor
      const updatedTrack = await request(app)
        .post('/api/track/lookup')
        .send({ token: trackingToken });
      expect(updatedTrack.status).toBe(200);
      expect(updatedTrack.body.data.status).toBe('COLLECTED');
      expect(updatedTrack.body.data.custodyEvents).toHaveLength(2);
      expect(JSON.stringify(updatedTrack.body.data)).not.toContain('Admin-only internal handoff note.');

      // 13. Admin summary returns 200 with accurate real DB counts
      const summaryRes = await agent.get('/api/admin/summary');
      expect(summaryRes.status).toBe(200);
      const summary = summaryRes.body.data;
      expect(summary.totalRequests).toBeGreaterThanOrEqual(3);
      expect(summary.realRequests).toBe(summary.totalRequests - summary.demoRequests);
      expect(summary.highHazardCount).toBeGreaterThanOrEqual(1);
      expect(summary.byStatus.COLLECTED).toBeGreaterThanOrEqual(2);
      expect(summary.byIntakeMethod.DROP_OFF).toBeGreaterThanOrEqual(2);
    } finally {
      // 14. Always destroy DB session even if an assertion above fails
      const logoutRes = await agent.post('/api/auth/logout').set(CSRF_HEADER);
      expect(logoutRes.status).toBe(200);
    }

    expect((await agent.get('/api/auth/me')).status).toBe(401);
  }, 60_000);

  it('enforces PICKUP transition rule (cannot skip SCHEDULED)', async () => {
    const pickupRes = await request(app).post('/api/requests').send({
      itemTypeId: batteryTypeId,
      condition: 'DAMAGED',
      quantity: 1,
      sourceType: 'ORGANIZATION',
      intakeMethod: 'PICKUP',
      hazardAcknowledged: true,
      submitterName: 'Test Pickup Org',
      contactPhone: '+91 9000011111',
      pickupArea: 'Test Sector 9',
    });
    expect(pickupRes.status).toBe(201);
    createdReferenceCodes.push(pickupRes.body.data.referenceCode);
    const dbRow = await prisma.eWasteRequest.findUniqueOrThrow({
      where: { referenceCode: pickupRes.body.data.referenceCode },
    });

    const agent = request.agent(app);
    const login = await agent
      .post('/api/auth/login')
      .set(CSRF_HEADER)
      .send({ email: process.env.SEED_ADMIN_EMAIL, password: process.env.SEED_ADMIN_PASSWORD });
    expect(login.status).toBe(200);

    try {
      const skipSchedule = await agent
        .patch(`/api/admin/requests/${dbRow.id}/status`)
        .set(CSRF_HEADER)
        .send({ toStatus: 'COLLECTED' });
      expect(skipSchedule.status).toBe(409);
      expect(skipSchedule.body.error.code).toBe('INVALID_STATUS_TRANSITION');
    } finally {
      await agent.post('/api/auth/logout').set(CSRF_HEADER);
    }
  });
});
