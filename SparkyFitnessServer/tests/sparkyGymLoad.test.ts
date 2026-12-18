import { describe, expect, it, vi } from 'vitest';
import type { PoolClient } from 'pg';
import { sportSummary } from '../integrations/opengym/sports.js';
import reportService from '../services/reportService.js';
import reportRepository from '../models/reportRepository.js';

vi.mock('../models/reportRepository.js');
vi.mock('../utils/timezoneLoader.js', () => ({
  loadUserTimezone: vi.fn().mockResolvedValue('UTC'),
}));

describe('openGym load boundaries', () => {
  it('deduplicates watch sports without forwarding titles or health details', async () => {
    const run = {
      day: '2026-12-18',
      clock: '08:00:00',
      zone: 'Asia/Shanghai',
      kind: 'running private',
      minutes: '29.8',
      notes: 'secret',
    };
    const client = {
      query: vi.fn().mockResolvedValue({
        rows: [run, run, { ...run, kind: 'strength training' }],
      }),
    };
    expect(
      await sportSummary(client as unknown as PoolClient, 'owner')
    ).toEqual({
      version: 1,
      activities: [
        {
          sport: 'run',
          id: expect.stringMatching(/^[a-f0-9]{64}$/),
          at: Date.UTC(2026, 11, 18),
          min: 30,
          d: run.day,
        },
      ],
    });
  });

  it('uses the supplied volume and weighted sets once, without creating a second PR', async () => {
    vi.mocked(reportRepository.getBodyWeightReadings).mockResolvedValue([]);
    vi.mocked(reportRepository.getExerciseEntries).mockResolvedValue([
      {
        id: 'a',
        entry_date: '2026-12-18',
        exercise_name: 'Bench',
        sets: [{ weight: 30, reps: 8 }],
        opengym_strength: {
          version: 1,
          volume_kg: 480,
          muscle_sets: { chest: 1, triceps: 0.4 },
          weight_pr: true,
          estimated_pr: false,
        },
      },
    ]);
    const result = await reportService.getExerciseDashboardData(
      'owner',
      'owner',
      '2026-12-01',
      '2026-12-18',
      null,
      null,
      null
    );
    expect(result.keyStats.totalVolume).toBe(480);
    expect(result.muscleGroupSets).toEqual({ Chest: 1, Triceps: 0.4 });
    expect(result.openGymRecords).toHaveLength(1);
    expect(result.prData).toEqual({});
  });
});
