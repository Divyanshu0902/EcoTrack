import { getPrisma } from '../config/prisma.js';
import { ApiError } from '../utils/apiError.js';
import {
  CLOSE_STATUSES,
  OUTCOME_STATUSES,
  getAllowedNextStatuses,
  validateStatusTransition,
} from './stateMachine.js';

function requirePrisma() {
  const prisma = getPrisma();
  if (!prisma) {
    throw new ApiError(503, 'DB_UNAVAILABLE', 'Database is not configured.');
  }
  return prisma;
}

/**
 * Paginated admin request listing (includes PII strictly behind requireAdmin).
 *
 * @param {object} query
 */
export async function listAdminRequests(query) {
  const prisma = requirePrisma();
  const where = {};

  if (query.status) where.status = query.status;
  if (query.intakeMethod) where.intakeMethod = query.intakeMethod;
  if (query.isDemo !== undefined) where.isDemo = query.isDemo;
  if (query.hazardLevel) {
    where.itemType = { hazardLevel: query.hazardLevel };
  }
  if (query.q) {
    where.OR = [
      { referenceCode: { contains: query.q, mode: 'insensitive' } },
      { customLabel: { contains: query.q, mode: 'insensitive' } },
      { submitterName: { contains: query.q, mode: 'insensitive' } },
      { submitterEmail: { contains: query.q, mode: 'insensitive' } },
      { contactPhone: { contains: query.q, mode: 'insensitive' } },
    ];
  }

  const skip = (query.page - 1) * query.limit;

  // Run sequentially to avoid bursting Prisma's small connection pool against cloud latency.
  const items = await prisma.eWasteRequest.findMany({
    where,
    skip,
    take: query.limit,
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      referenceCode: true,
      customLabel: true,
      condition: true,
      quantity: true,
      sourceType: true,
      intakeMethod: true,
      status: true,
      verificationLevel: true,
      isDemo: true,
      submitterName: true,
      submitterEmail: true,
      contactPhone: true,
      pickupArea: true,
      createdAt: true,
      updatedAt: true,
      itemType: { select: { id: true, name: true, hazardLevel: true } },
      hub: { select: { id: true, name: true, isDemo: true } },
    },
  });
  const total = await prisma.eWasteRequest.count({ where });

  return {
    items,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  };
}

/**
 * Full admin detail view for one request, including allowed next statuses & private audit trail.
 *
 * @param {number} id
 */
export async function getAdminRequestById(id) {
  const prisma = requirePrisma();
  const record = await prisma.eWasteRequest.findUnique({
    where: { id },
    select: {
      id: true,
      referenceCode: true,
      customLabel: true,
      condition: true,
      quantity: true,
      sourceType: true,
      intakeMethod: true,
      hazardAcknowledged: true,
      status: true,
      verificationLevel: true,
      outcomeEvidenceRef: true,
      destinationFacility: true,
      closeReasonCode: true,
      publicCloseReason: true,
      actualWeightKg: true,
      scheduledWindow: true,
      submitterName: true,
      submitterEmail: true,
      contactPhone: true,
      pickupArea: true,
      submitterNotes: true,
      isDemo: true,
      createdAt: true,
      updatedAt: true,
      itemType: true,
      hub: true,
      custodyEvents: {
        orderBy: { createdAt: 'asc' },
        select: {
          id: true,
          fromStatus: true,
          toStatus: true,
          verificationLevel: true,
          hubOrFacility: true,
          evidenceRef: true,
          reasonCode: true,
          publicNote: true,
          internalNote: true,
          createdAt: true,
          actorUser: { select: { id: true, name: true, email: true } },
        },
      },
    },
  });

  if (!record) {
    throw new ApiError(404, 'REQUEST_NOT_FOUND', 'E-waste request not found.');
  }

  return {
    ...record,
    allowedNextStatuses: getAllowedNextStatuses(record.intakeMethod, record.status),
  };
}

/**
 * Atomically validates and applies a status transition and appends a CustodyEvent.
 *
 * @param {number} id
 * @param {object} input
 * @param {number} actorUserId
 */
export async function transitionRequestStatus(id, input, actorUserId) {
  const prisma = requirePrisma();

  return prisma.$transaction(async (tx) => {
    const existing = await tx.eWasteRequest.findUnique({ where: { id } });
    if (!existing) {
      throw new ApiError(404, 'REQUEST_NOT_FOUND', 'E-waste request not found.');
    }

    const decision = validateStatusTransition(existing, input);
    const isClosing = CLOSE_STATUSES.has(input.toStatus);
    const isOutcome = OUTCOME_STATUSES.has(input.toStatus);

    const updateData = {
      status: input.toStatus,
      verificationLevel: decision.verificationLevel,
    };

    if (input.scheduledWindow !== undefined) {
      updateData.scheduledWindow = input.scheduledWindow?.trim() || null;
    }
    if (input.actualWeightKg !== undefined) {
      updateData.actualWeightKg = input.actualWeightKg;
    }
    if (decision.hubOrFacility) {
      updateData.destinationFacility = decision.hubOrFacility;
    }
    if (isOutcome && decision.evidenceRef) {
      updateData.outcomeEvidenceRef = decision.evidenceRef;
    }
    if (isClosing) {
      updateData.closeReasonCode = decision.reasonCode;
      updateData.publicCloseReason = decision.publicNote;
    }

    const updated = await tx.eWasteRequest.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        referenceCode: true,
        status: true,
        verificationLevel: true,
        outcomeEvidenceRef: true,
        destinationFacility: true,
        closeReasonCode: true,
        publicCloseReason: true,
        scheduledWindow: true,
        actualWeightKg: true,
        isDemo: true,
        intakeMethod: true,
        updatedAt: true,
      },
    });

    const event = await tx.custodyEvent.create({
      data: {
        requestId: id,
        fromStatus: existing.status,
        toStatus: input.toStatus,
        verificationLevel: decision.verificationLevel,
        hubOrFacility: decision.hubOrFacility,
        evidenceRef: decision.evidenceRef,
        reasonCode: decision.reasonCode,
        publicNote: decision.publicNote,
        internalNote: input.internalNote?.trim() || null,
        actorUserId,
      },
      select: {
        id: true,
        fromStatus: true,
        toStatus: true,
        verificationLevel: true,
        hubOrFacility: true,
        evidenceRef: true,
        reasonCode: true,
        publicNote: true,
        internalNote: true,
        createdAt: true,
      },
    });

    return {
      request: {
        ...updated,
        allowedNextStatuses: getAllowedNextStatuses(updated.intakeMethod, updated.status),
      },
      event,
    };
  });
}

/**
 * Honest real-data summary counts for the admin dashboard.
 * Uses a single read-only SQL aggregation query (1 connection, 1 round trip)
 * instead of 5 parallel Prisma calls, preventing P2024 pool exhaustion against Neon.
 */
export async function getAdminSummary() {
  const prisma = requirePrisma();
  const [row] = await prisma.$queryRaw`
    SELECT
      (SELECT count(*)::int FROM "ewaste_requests") AS "totalRequests",
      (SELECT count(*)::int FROM "ewaste_requests" WHERE "is_demo" = true) AS "demoRequests",
      (SELECT count(*)::int
         FROM "ewaste_requests" r
         JOIN "item_types" t ON t."id" = r."item_type_id"
        WHERE t."hazard_level" = 'HIGH') AS "highHazardCount",
      (SELECT COALESCE(json_object_agg(s.status, s.cnt), '{}'::json)
         FROM (
           SELECT "status"::text AS status, count(*)::int AS cnt
             FROM "ewaste_requests"
            GROUP BY "status"
         ) s) AS "byStatus",
      (SELECT COALESCE(json_object_agg(m.method, m.cnt), '{}'::json)
         FROM (
           SELECT "intake_method"::text AS method, count(*)::int AS cnt
             FROM "ewaste_requests"
            GROUP BY "intake_method"
         ) m) AS "byIntakeMethod"
  `;

  const totalRequests = Number(row?.totalRequests ?? 0);
  const demoRequests = Number(row?.demoRequests ?? 0);
  const highHazardCount = Number(row?.highHazardCount ?? 0);

  return {
    totalRequests,
    demoRequests,
    realRequests: totalRequests - demoRequests,
    highHazardCount,
    byStatus: row?.byStatus ?? {},
    byIntakeMethod: row?.byIntakeMethod ?? {},
  };
}

