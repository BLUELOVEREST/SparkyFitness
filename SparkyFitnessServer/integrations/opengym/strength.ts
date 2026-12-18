import { z } from 'zod';
import type { SparkyGymWorkoutSetPayload } from '@workspace/shared';

const amount = z.number().finite().nonnegative();
const strength = z.object({
  version: z.literal(1),
  volume_kg: amount,
  muscle_sets: z.record(
    z
      .string()
      .regex(/^[a-z][a-z0-9-]{0,63}$/)
      .refine((k) => k !== 'constructor'),
    amount
  ),
  weight_pr: z.boolean(),
  estimated_pr: z.boolean(),
});
const setStrength = z.object({
  version: z.literal(1),
  effective_kg: amount.nullable(),
  volume_kg: amount,
});

export function readStrength(value: unknown) {
  if (value == null) return null;
  return strength.safeParse(value).data ?? null;
}

// The native row stores the effective load, never the assistance stack or
// an individual dumbbell. The input stays verbatim in the activity detail.
export function setMeasurement(set: SparkyGymWorkoutSetPayload) {
  const metric = setStrength.safeParse(set.topology.strength).data;
  const raw = set.topology.at;
  const completedAt =
    typeof raw === 'number' &&
    Number.isSafeInteger(raw) &&
    raw > 0 &&
    raw < 253402300800000
      ? new Date(raw).toISOString()
      : null;
  const known = !!metric || set.load_mode === 'total';
  const weight = metric ? metric.effective_kg : known ? set.weight_kg : null;
  return { known, weight, completedAt };
}
