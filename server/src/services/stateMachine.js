import { ApiError } from '../utils/apiError.js';

/**
 * Explicit 8-state lifecycle transition matrices separated by intake method.
 * Terminal states (RECYCLED, REUSED, CANCELLED, REJECTED) have no outgoing transitions.
 */
export const TRANSITIONS = {
  DROP_OFF: {
    SUBMITTED: ['SCHEDULED', 'COLLECTED', 'CANCELLED', 'REJECTED'],
    SCHEDULED: ['COLLECTED', 'CANCELLED', 'REJECTED'],
    COLLECTED: ['AT_FACILITY', 'REUSED', 'REJECTED'],
    AT_FACILITY: ['RECYCLED', 'REUSED', 'REJECTED'],
    RECYCLED: [],
    REUSED: [],
    CANCELLED: [],
    REJECTED: [],
  },
  PICKUP: {
    SUBMITTED: ['SCHEDULED', 'CANCELLED', 'REJECTED'],
    SCHEDULED: ['COLLECTED', 'CANCELLED', 'REJECTED'],
    COLLECTED: ['AT_FACILITY', 'REJECTED'],
    AT_FACILITY: ['RECYCLED', 'REUSED', 'REJECTED'],
    RECYCLED: [],
    REUSED: [],
    CANCELLED: [],
    REJECTED: [],
  },
};

export const CLOSE_STATUSES = new Set(['CANCELLED', 'REJECTED']);
export const OUTCOME_STATUSES = new Set(['RECYCLED', 'REUSED']);

/**
 * Default citizen-safe explanation for each close reason code so internal
 * admin notes never leak onto public tracking responses.
 */
export const DEFAULT_PUBLIC_REASONS = {
  REQUESTER_CANCELLED: 'Cancelled at the requester’s request.',
  OUT_OF_SERVICE_AREA: 'Outside the current collection service area.',
  NO_SHOW: 'Item was not available during the scheduled handoff window.',
  UNACCEPTED_ITEM: 'Item type or condition could not be accepted.',
  UNSAFE_CONDITION: 'Flagged for unsafe condition; seek specialized guidance.',
  DUPLICATE_REQUEST: 'Closed as a duplicate of another request.',
  OTHER: 'Request could not be completed.',
};

/**
 * Returns the allowed next statuses for a request given its intake method and current status.
 *
 * @param {'DROP_OFF'|'PICKUP'} intakeMethod
 * @param {string} currentStatus
 * @returns {string[]}
 */
export function getAllowedNextStatuses(intakeMethod, currentStatus) {
  return TRANSITIONS[intakeMethod]?.[currentStatus] || [];
}

/**
 * Validates a status transition and resolves the authoritative `verificationLevel`
 * and sanitized `publicNote` according to EcoTrack's evidence-based custody rules.
 *
 * @param {object} request - Existing EWasteRequest row
 * @param {object} input - Validated transition payload
 */
export function validateStatusTransition(request, input) {
  const allowed = getAllowedNextStatuses(request.intakeMethod, request.status);
  if (!allowed.includes(input.toStatus)) {
    throw new ApiError(
      409,
      'INVALID_STATUS_TRANSITION',
      `Cannot move a ${request.intakeMethod} request from ${request.status} to ${input.toStatus}.`
    );
  }

  const isClosing = CLOSE_STATUSES.has(input.toStatus);
  if (isClosing) {
    if (!input.reasonCode) {
      throw new ApiError(
        400,
        'REASON_REQUIRED',
        `A reasonCode is required when marking a request as ${input.toStatus}.`
      );
    }
    if (!input.internalNote || input.internalNote.trim().length < 5) {
      throw new ApiError(
        400,
        'INTERNAL_NOTE_REQUIRED',
        `An internal note (at least 5 characters) is required for ${input.toStatus}.`
      );
    }
  }

  const evidenceRef = input.evidenceRef?.trim() || null;
  const hubOrFacility = input.hubOrFacility?.trim() || null;

  // SELF_REPORTED is reserved strictly for the initial citizen submission.
  if (input.verificationLevel === 'SELF_REPORTED') {
    throw new ApiError(
      400,
      'INVALID_VERIFICATION_LEVEL',
      'SELF_REPORTED cannot be used for admin status transitions.'
    );
  }

  // DEMO records can never claim real-world or independent verification.
  let verificationLevel;
  if (request.isDemo) {
    verificationLevel = 'DEMO_SIMULATED';
  } else {
    verificationLevel = input.verificationLevel || 'OPERATOR_LOGGED';
    if (verificationLevel === 'DEMO_SIMULATED') {
      throw new ApiError(
        400,
        'INVALID_VERIFICATION_LEVEL',
        'DEMO_SIMULATED can only be used on demonstration records.'
      );
    }
  }

  // Non-demo FACILITY_CONFIRMED claims always require concrete evidence + facility name.
  if (verificationLevel === 'FACILITY_CONFIRMED' && (!evidenceRef || !hubOrFacility)) {
    throw new ApiError(
      400,
      'EVIDENCE_REQUIRED',
      'FACILITY_CONFIRMED requires both hubOrFacility and evidenceRef.'
    );
  }

  const publicNote =
    input.publicNote?.trim() ||
    (isClosing ? DEFAULT_PUBLIC_REASONS[input.reasonCode] : null);

  return {
    verificationLevel,
    publicNote,
    reasonCode: isClosing ? input.reasonCode : null,
    evidenceRef,
    hubOrFacility,
  };
}
