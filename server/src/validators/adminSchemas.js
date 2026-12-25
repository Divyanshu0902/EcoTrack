import { z } from 'zod';

export const requestIdParamSchema = z.object({
  id: z.coerce.number().int().positive({ error: 'Invalid request ID.' }),
});

export const listAdminRequestsSchema = z.object({
  status: z
    .enum([
      'SUBMITTED',
      'SCHEDULED',
      'COLLECTED',
      'AT_FACILITY',
      'RECYCLED',
      'REUSED',
      'CANCELLED',
      'REJECTED',
    ])
    .optional(),
  hazardLevel: z.enum(['LOW', 'MEDIUM', 'HIGH']).optional(),
  intakeMethod: z.enum(['DROP_OFF', 'PICKUP']).optional(),
  isDemo: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => (v === undefined ? undefined : v === 'true')),
  q: z.string().trim().max(120).optional(),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
});

export const updateStatusSchema = z.object({
  toStatus: z.enum([
    'SUBMITTED',
    'SCHEDULED',
    'COLLECTED',
    'AT_FACILITY',
    'RECYCLED',
    'REUSED',
    'CANCELLED',
    'REJECTED',
  ]),
  verificationLevel: z
    .enum(['SELF_REPORTED', 'OPERATOR_LOGGED', 'FACILITY_CONFIRMED', 'DEMO_SIMULATED'])
    .optional(),
  hubOrFacility: z.string().trim().max(160).optional().nullable(),
  evidenceRef: z.string().trim().max(160).optional().nullable(),
  reasonCode: z
    .enum([
      'REQUESTER_CANCELLED',
      'OUT_OF_SERVICE_AREA',
      'NO_SHOW',
      'UNACCEPTED_ITEM',
      'UNSAFE_CONDITION',
      'DUPLICATE_REQUEST',
      'OTHER',
    ])
    .optional()
    .nullable(),
  publicNote: z.string().trim().max(240).optional().nullable(),
  internalNote: z.string().trim().max(1000).optional().nullable(),
  scheduledWindow: z.string().trim().max(120).optional().nullable(),
  actualWeightKg: z.coerce.number().positive().max(100000).optional().nullable(),
});

