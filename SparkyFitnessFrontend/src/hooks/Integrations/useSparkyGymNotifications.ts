import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/hooks/useAuth';
import { useActiveUser } from '@/contexts/ActiveUserContext';

const rootsByResource: ReadonlyMap<string, readonly string[]> = new Map([
  ['connection', ['sparkyGym']],
  [
    'workout',
    ['exerciseEntries', 'dailyProgress', 'reports', 'diaryReports', 'goals'],
  ],
  ['exercise', ['exercises', 'exerciseSearch', 'exerciseEntries']],
  ['personal_media', ['imported-progress-photos', 'exerciseEntries']],
]);
const recoveryRoots = [...new Set([...rootsByResource.values()].flat())];
const exerciseReportKeys = new Set([
  'core',
  'calorieBalance',
  'exerciseDashboard',
  'trainingConsistency',
  'fitnessFatigue',
  'runEstimates',
  'compare',
  'compareSince',
  'workoutDays',
]);
const BATCH_MS = 300;

export function useSparkyGymNotifications() {
  const { user } = useAuth();
  const { isActingOnBehalf } = useActiveUser();
  const client = useQueryClient();
  const owner = user && !user.isDemo && !isActingOnBehalf ? user.id : null;
  useEffect(() => {
    if (!owner || typeof EventSource === 'undefined') return;
    let cursor: string | undefined;
    let stream: EventSource | undefined;
    let batch: ReturnType<typeof setTimeout> | undefined;
    const pending = new Set<string>();
    const invalidate = (roots: readonly string[]) => {
      if (!roots.length) return;
      for (const root of roots) pending.add(root);
      if (batch !== undefined) return;
      batch = setTimeout(() => {
        batch = undefined;
        const affected = new Set(pending);
        pending.clear();
        void client.invalidateQueries({
          predicate: ({ queryKey }) =>
            affected.has(String(queryKey[0])) &&
            (queryKey[0] !== 'goals' || queryKey[1] === 'daily') &&
            (queryKey[0] !== 'reports' ||
              exerciseReportKeys.has(String(queryKey[1]))),
        });
      }, BATCH_MS);
    };
    const receive = (event: MessageEvent<string>) => {
      const id = event.lastEventId;
      if (!/^\d{1,19}$/.test(id || '')) return;
      if (event.type === 'snapshot-required' || event.type === 'checkpoint') {
        if (event.type === 'checkpoint' && cursor !== undefined) return;
        cursor = id;
        // Catch a commit between the screen's initial reads and the stream checkpoint.
        invalidate(recoveryRoots);
        return;
      }
      if (cursor !== undefined && BigInt(id) <= BigInt(cursor)) return;
      cursor = id;
      try {
        const { resource } = JSON.parse(event.data) as { resource?: string };
        if (resource === 'snapshot') invalidate(recoveryRoots);
        else if (resource) invalidate(rootsByResource.get(resource) ?? []);
      } catch {
        // Ignore malformed notifications without reconnecting or refetching.
      }
    };
    const connect = () => {
      stream?.close();
      if (document.visibilityState === 'hidden') return;
      stream = new EventSource(
        `/api/integrations/sparkygym/notifications?${cursor === undefined ? 'start=latest' : `cursor=${encodeURIComponent(cursor)}`}`,
        { withCredentials: true }
      );
      for (const type of [
        'message',
        'committed',
        'notification',
        'checkpoint',
        'snapshot-required',
      ])
        stream.addEventListener(type, receive as EventListener);
    };
    const visibility = () => {
      if (document.visibilityState === 'hidden') stream?.close();
      else connect();
    };
    connect();
    document.addEventListener('visibilitychange', visibility);
    return () => {
      stream?.close();
      if (batch !== undefined) clearTimeout(batch);
      document.removeEventListener('visibilitychange', visibility);
    };
  }, [owner, client]);
}
