import { z } from 'zod';

import { withRideTime } from '@/lib/dates';

const MIN_LEAD_MS = 30 * 60 * 1000; // §8.5: at least 30 minutes from now
const MAX_AHEAD_MS = 90 * 24 * 60 * 60 * 1000; // ≤ 90 days, same as create_ride

// Typed as dollars ("48" or "48.50"); stored as cents. Blank means no amount.
const fareCents = z
  .string()
  .trim()
  .transform((raw, ctx) => {
    if (raw === '') return undefined;
    const dollars = Number(raw.replace(/^\$/, ''));
    if (!Number.isFinite(dollars) || dollars < 0 || dollars > 500) {
      ctx.addIssue({ code: 'custom', message: 'Enter a fare from $0 to $500.' });
      return z.NEVER;
    }
    return Math.round(dollars * 100);
  });

/**
 * Post / edit a ride (§9.5). Date and time start empty so nobody posts a ride for "now" by
 * accident; each has its own required check, so both errors show at once. Every field but
 * notes is required: riders need a place and a price to decide whether to join.
 */
export const postRideSchema = z
  .object({
    direction: z.enum(['to_airport', 'to_campus']),
    // The day (any time on it) and the time (any day): the form fills them separately.
    day: z
      .date()
      .nullable()
      .refine((d) => d !== null, { error: 'Pick a date.' }),
    time: z
      .date()
      .nullable()
      .refine((d) => d !== null, { error: 'Pick a time.' }),
    seatsMax: z.number().int().min(2).max(6),
    meetSpot: z
      .string()
      .trim()
      .min(1, { error: 'Add a meet spot.' })
      .max(80, { error: 'Meet spot can be up to 80 characters.' }),
    notes: z
      .string()
      .trim()
      .max(280, { error: 'Notes can be up to 280 characters.' })
      .transform((v) => v || undefined),
    estTotalCostCents: fareCents.refine((c) => c !== undefined, { error: 'Add an estimated fare.' }),
  })
  .transform(({ day, time, estTotalCostCents, ...rest }, ctx) => {
    const departAt = withRideTime(day!, time!);
    const ms = departAt.getTime() - Date.now();
    if (ms < MIN_LEAD_MS || ms > MAX_AHEAD_MS) {
      ctx.addIssue({
        code: 'custom',
        path: ['time'],
        message: 'Pick a time at least 30 minutes from now, up to 90 days out.',
      });
      return z.NEVER;
    }
    return { ...rest, departAt, estTotalCostCents: estTotalCostCents! };
  });

export type PostRideInput = z.input<typeof postRideSchema>;
export type PostRide = z.output<typeof postRideSchema>;

/** The optional "Total fare" after a ride that happened (same limits as the estimate). */
export const rideFareSchema = fareCents;
