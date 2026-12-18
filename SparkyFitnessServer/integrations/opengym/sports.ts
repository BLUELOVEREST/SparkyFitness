import { createHash } from 'node:crypto';
import type { PoolClient } from 'pg';
import { localDateTimeToUtc, isValidTimeZone } from '@workspace/shared';

// The caller has already authenticated the workout pairing. Never export
// notes, coordinates, provider IDs, heart-rate samples or exercise titles.
export async function sportSummary(client: PoolClient, owner: string) {
  const result = await client.query<{
    day: string;
    clock: string | null;
    zone: string | null;
    kind: string;
    minutes: string;
  }>(
    `
    SELECT to_char(entry_date,'YYYY-MM-DD') AS day,
           to_char(entry_time,'HH24:MI:SS') AS clock, record_timezone AS zone,
           concat_ws(' ',health_activity_type,exercise_name) AS kind,
           duration_minutes AS minutes
    FROM exercise_entries
    WHERE user_id=$1 AND entry_date BETWEEN CURRENT_DATE - 32 AND CURRENT_DATE + 1
      AND source IN ('Health Connect','HealthConnect','health_connect','Apple Health','HealthKit')
      AND duration_minutes > 0 AND duration_minutes <= 1440
    ORDER BY entry_date DESC, entry_time DESC LIMIT 512`,
    [owner]
  );
  const activities = new Map<
    string,
    { id: string; sport: string; d: string; at: number; min: number }
  >();
  for (const row of result.rows) {
    const sport = /soccer|football|足球/i.test(row.kind)
      ? 'football'
      : /\brun(?:ning)?\b|running_|_running|跑步|慢跑/i.test(row.kind)
        ? 'run'
        : /cycling|biking|骑行/i.test(row.kind)
          ? 'ride'
          : /swimming|游泳/i.test(row.kind)
            ? 'swim'
            : null;
    if (!sport) continue;
    const at =
      row.clock && row.zone && isValidTimeZone(row.zone)
        ? localDateTimeToUtc(row.day + 'T' + row.clock, row.zone).getTime()
        : Date.parse(row.day + 'T12:00:00Z');
    const min = Math.round(Number(row.minutes));
    if (!Number.isFinite(at) || !min) continue;
    const id = createHash('sha256')
      .update(JSON.stringify([sport, at, min]))
      .digest('hex');
    activities.set(id, { id, sport, d: row.day, at, min });
  }
  return { version: 1, activities: [...activities.values()] };
}
