import { z } from 'zod';

export const openGymFatigueSchema = z.object({
  version: z.literal(1),
  fatigue: z
    .record(
      z.string().regex(/^[a-z][a-z0-9-]{0,63}$/),
      z.number().min(0).max(1)
    )
    .nullable(),
});

export function openGymFatigueRows(
  data?: z.infer<typeof openGymFatigueSchema>
) {
  return Object.entries(data?.fatigue ?? {})
    .map(([muscle, value]) => ({ muscle, percent: Math.round(value * 100) }))
    .filter((row) => row.percent > 0)
    .sort((a, b) => b.percent - a.percent);
}

/**
 * Range aggregates from GET /api/reports/exercise-dashboard.
 *
 * The route also returns per-exercise PR, rep-range, and set-performance maps
 * plus the raw entries; the web types those itself. These are the fields both
 * the web dashboard and the mobile statistics screen read.
 */
export const exerciseDashboardSummarySchema = z.object({
  keyStats: z.object({
    totalWorkouts: z.number(),
    /** Sum of weight × reps, in kg. */
    totalVolume: z.number(),
    totalReps: z.number(),
  }),
  /** Weight × reps per primary muscle, in kg. */
  muscleGroupVolume: z.record(z.string(), z.number()),
  openGymRecords: z
    .array(
      z.object({
        name: z.string(),
        date: z.string(),
        weight: z.boolean(),
        estimated: z.boolean(),
      })
    )
    .optional(),
  /** Native working sets plus openGym's weighted contributions. */
  muscleGroupSets: z.record(z.string(), z.number()),
  consistencyData: z.object({
    currentStreak: z.number(),
    longestStreak: z.number(),
    weeklyFrequency: z.number(),
    monthlyFrequency: z.number(),
  }),
  /** Last day (`YYYY-MM-DD`) each primary muscle was trained. */
  recoveryData: z.record(z.string(), z.string()),
  /** Distinct exercises per primary muscle. */
  exerciseVarietyData: z.record(z.string(), z.number()),
});

export type ExerciseDashboardSummary = z.infer<
  typeof exerciseDashboardSummarySchema
>;
