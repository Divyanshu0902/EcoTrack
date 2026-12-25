import { getPrisma } from '../config/prisma.js';
import { allowedOrigins } from '../config/env.js';
import { ApiError } from '../utils/apiError.js';
import {
  generateReferenceCode,
  generateTrackingToken,
  hashTrackingToken,
} from './trackingToken.js';

/**
 * Explicit allowlist for PUBLIC tracking responses.
 * NEVER includes `id`, `trackingTokenHash`, `submitterName`, `submitterEmail`,
 * `contactPhone`, `pickupArea`, `submitterNotes`, `internalNote`, or `actorUserId`.
 */
const PUBLIC_TRACKING_SELECT = {
  referenceCode: true,
  customLabel: true,
  condition: true,
  quantity: true,
  intakeMethod: true,
  status: true,
  verificationLevel: true,
  outcomeEvidenceRef: true,
  destinationFacility: true,
  publicCloseReason: true,
  scheduledWindow: true,
  isDemo: true,
  createdAt: true,
  updatedAt: true,
  itemType: {
    select: {
      slug: true,
      name: true,
      hazardLevel: true,
      requiresDataWipe: true,
      prepInstructions: true,
      hazardWarning: true,
      sourceName: true,
      sourceUrl: true,
      regionApplicability: true,
      lastReviewedAt: true,
      reviewStatus: true,
    },
  },
  hub: {
    select: {
      slug: true,
      name: true,
      cityArea: true,
      isDemo: true,
    },
  },
  custodyEvents: {
    orderBy: { createdAt: 'asc' },
    select: {
      fromStatus: true,
      toStatus: true,
      verificationLevel: true,
      hubOrFacility: true,
      evidenceRef: true,
      publicNote: true,
      createdAt: true,
    },
  },
};

function requirePrisma() {
  const prisma = getPrisma();
  if (!prisma) {
    throw new ApiError(503, 'DB_UNAVAILABLE', 'Database is not configured.');
  }
  return prisma;
}

/**
 * Builds the canonical frontend tracking URL using the URL fragment (`#`).
 * Fragments are never sent to servers or leaked via HTTP Referer headers.
 *
 * @param {string} rawToken
 * @returns {string}
 */
export function buildTrackingUrl(rawToken) {
  const baseOrigin = allowedOrigins[0] || 'http://localhost:5173';
  return `${baseOrigin}/track#${rawToken}`;
}

/**
 * Validates business rules and creates a new EWasteRequest + initial CustodyEvent atomically.
 *
 * @param {object} input - Validated createRequestSchema payload
 */
export async function createEWasteRequest(input) {
  const prisma = requirePrisma();

  const itemType = await prisma.itemType.findFirst({
    where: { id: input.itemTypeId, isActive: true },
  });
  if (!itemType) {
    throw new ApiError(400, 'INVALID_ITEM_TYPE', 'Selected item type does not exist or is inactive.');
  }

  if (itemType.hazardLevel === 'HIGH' && !input.hazardAcknowledged) {
    throw new ApiError(
      400,
      'HAZARD_ACK_REQUIRED',
      'Please acknowledge the safety warning before submitting a high-hazard item.'
    );
  }

  let hub = null;
  if (input.intakeMethod === 'DROP_OFF') {
    hub = await prisma.dropOffHub.findFirst({
      where: { id: input.hubId, isActive: true },
    });
    if (!hub) {
      throw new ApiError(400, 'INVALID_HUB', 'Selected drop-off hub does not exist or is inactive.');
    }
  }

  const { rawToken, tokenHash } = generateTrackingToken();

  let created = null;
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const referenceCode = generateReferenceCode();
    try {
      created = await prisma.eWasteRequest.create({
        data: {
          referenceCode,
          trackingTokenHash: tokenHash,
          itemTypeId: itemType.id,
          customLabel: input.customLabel,
          condition: input.condition,
          quantity: input.quantity,
          sourceType: input.sourceType,
          intakeMethod: input.intakeMethod,
          hubId: hub ? hub.id : null,
          hazardAcknowledged: itemType.hazardLevel === 'HIGH' ? true : input.hazardAcknowledged,
          status: 'SUBMITTED',
          verificationLevel: hub?.isDemo ? 'DEMO_SIMULATED' : 'SELF_REPORTED',
          submitterName: input.submitterName,
          submitterEmail: input.submitterEmail,
          contactPhone: input.contactPhone,
          pickupArea: input.intakeMethod === 'PICKUP' ? input.pickupArea : null,
          submitterNotes: input.submitterNotes,
          isDemo: Boolean(hub?.isDemo),
          custodyEvents: {
            create: {
              fromStatus: null,
              toStatus: 'SUBMITTED',
              verificationLevel: hub?.isDemo ? 'DEMO_SIMULATED' : 'SELF_REPORTED',
              hubOrFacility: hub ? hub.name : null,
              publicNote: hub?.isDemo
                ? 'Request submitted against a DEMO hub (simulated workflow).'
                : 'Request submitted by requester (not yet verified by staff).',
            },
          },
        },
        select: {
          referenceCode: true,
          status: true,
          verificationLevel: true,
          isDemo: true,
          createdAt: true,
          itemType: {
            select: { name: true, hazardLevel: true, requiresDataWipe: true },
          },
          hub: {
            select: { name: true, isDemo: true },
          },
        },
      });
      break;
    } catch (err) {
      if (err?.code === 'P2002' && attempt < 4) continue;
      throw err;
    }
  }

  return {
    ...created,
    trackingToken: rawToken,
    trackingUrl: buildTrackingUrl(rawToken),
  };
}

/**
 * Looks up a public tracking record by hashing the provided private tracking token.
 *
 * @param {string} rawToken
 */
export async function lookupPublicTracking(rawToken) {
  const prisma = requirePrisma();
  const tokenHash = hashTrackingToken(rawToken);

  const record = await prisma.eWasteRequest.findUnique({
    where: { trackingTokenHash: tokenHash },
    select: PUBLIC_TRACKING_SELECT,
  });

  if (!record) {
    throw new ApiError(404, 'TRACKING_NOT_FOUND', 'No e-waste request matched this tracking token.');
  }

  return record;
}

/**
 * Checks that a raw tracking token corresponds to an existing record without returning PII.
 *
 * @param {string} rawToken
 * @returns {Promise<boolean>}
 */
export async function verifyTrackingTokenExists(rawToken) {
  const prisma = requirePrisma();
  const tokenHash = hashTrackingToken(rawToken);
  const found = await prisma.eWasteRequest.findUnique({
    where: { trackingTokenHash: tokenHash },
    select: { id: true },
  });
  return Boolean(found);
}
