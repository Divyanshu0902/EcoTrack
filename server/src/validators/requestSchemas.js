import { z } from 'zod';

const optionalTrimmed = (max) =>
  z
    .string()
    .trim()
    .max(max, { error: `Must be at most ${max} characters.` })
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null));

const optionalEmail = z
  .string()
  .trim()
  .max(254)
  .optional()
  .transform((v) => (v && v.length > 0 ? v.toLowerCase() : null))
  .refine((v) => v === null || z.email().safeParse(v).success, {
    error: 'Please enter a valid email address.',
  });

const optionalPhone = z
  .string()
  .trim()
  .max(30)
  .optional()
  .transform((v) => (v && v.length > 0 ? v : null))
  .refine((v) => v === null || /^[+\d][\d\s\-()]{6,28}$/.test(v), {
    error: 'Please enter a valid contact phone number.',
  });

export const createRequestSchema = z
  .object({
    itemTypeId: z.coerce.number().int().positive({ error: 'Please select a valid item type.' }),
    customLabel: optionalTrimmed(120),
    condition: z.enum(['WORKING', 'REPAIRABLE', 'NON_WORKING', 'DAMAGED']),
    quantity: z.coerce
      .number()
      .int({ error: 'Quantity must be a whole number.' })
      .min(1, { error: 'Quantity must be at least 1.' })
      .max(10000, { error: 'Quantity cannot exceed 10,000 units per request.' }),
    sourceType: z.enum(['INDIVIDUAL', 'ORGANIZATION', 'COMPANY']),
    intakeMethod: z.enum(['DROP_OFF', 'PICKUP']),
    hubId: z.coerce.number().int().positive().optional().nullable(),
    hazardAcknowledged: z.boolean().optional().default(false),
    submitterName: z
      .string()
      .trim()
      .min(1, { error: 'Name is required.' })
      .max(100, { error: 'Name must be at most 100 characters.' }),
    submitterEmail: optionalEmail,
    contactPhone: optionalPhone,
    pickupArea: optionalTrimmed(200),
    submitterNotes: optionalTrimmed(1000),
  })
  .superRefine((data, ctx) => {
    if (data.intakeMethod === 'DROP_OFF' && !data.hubId) {
      ctx.addIssue({
        code: 'custom',
        path: ['hubId'],
        message: 'Please choose a drop-off hub.',
      });
    }
    if (data.intakeMethod === 'PICKUP') {
      if (!data.submitterEmail && !data.contactPhone) {
        ctx.addIssue({
          code: 'custom',
          path: ['contactPhone'],
          message: 'Pickup requests require either a contact email or phone number.',
        });
      }
      if (!data.pickupArea) {
        ctx.addIssue({
          code: 'custom',
          path: ['pickupArea'],
          message: 'Pickup requests require a general locality or pickup area.',
        });
      }
    }
  });

export const trackLookupSchema = z.object({
  // Reject short human-readable referenceCodes (e.g. "ECO-26-7K9P") immediately.
  token: z
    .string()
    .trim()
    .min(20, { error: 'Invalid tracking token.' })
    .max(128, { error: 'Invalid tracking token.' })
    .regex(/^[A-Za-z0-9_-]+$/, { error: 'Invalid tracking token format.' }),
});

export const qrRequestSchema = trackLookupSchema.extend({
  size: z.coerce.number().int().min(128).max(1024).optional().default(320),
});

