import { act, renderHook } from '@testing-library/react';
import { useSparkyGymNotifications } from '@/hooks/Integrations/useSparkyGymNotifications';
const invalidateQueries = jest.fn();
const queryClient = { invalidateQueries };
let delegate = false;
jest.mock('@tanstack/react-query', () => ({
  useQueryClient: () => queryClient,
}));
jest.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({ user: { id: 'owner' } }),
}));
jest.mock('@/contexts/ActiveUserContext', () => ({
  useActiveUser: () => ({ isActingOnBehalf: delegate }),
}));
describe('owner notification replay', () => {
  const listeners = new Map<string, (event: Partial<MessageEvent>) => void>();
  const close = jest.fn();
  const Source = jest.fn().mockImplementation(() => ({
    close,
    addEventListener: (
      event: string,
      listener: (event: Partial<MessageEvent>) => void
    ) => listeners.set(event, listener),
  }));
  beforeEach(() => {
    jest.useFakeTimers();
    jest.clearAllMocks();
    listeners.clear();
    delegate = false;
    Object.defineProperty(globalThis, 'EventSource', {
      configurable: true,
      writable: true,
      value: Source,
    });
  });
  afterEach(() => jest.useRealTimers());

  const send = (id: string, resource: string) =>
    listeners.get('committed')?.({
      type: 'committed',
      lastEventId: id,
      data: JSON.stringify({ resource }),
    });
  const flush = () => act(() => jest.runOnlyPendingTimers());
  const includes = (...queryKey: string[]) =>
    invalidateQueries.mock.calls[0]?.[0].predicate({ queryKey });

  it('starts at the latest checkpoint and coalesces related changes', () => {
    const { unmount } = renderHook(() => useSparkyGymNotifications());
    expect(Source).toHaveBeenCalledWith(
      '/api/integrations/sparkygym/notifications?start=latest',
      { withCredentials: true }
    );
    act(() => {
      listeners.get('checkpoint')?.({
        type: 'checkpoint',
        lastEventId: '1087',
      });
      send('1088', 'workout');
      send('1089', 'personal_media');
      send('1089', 'personal_media');
    });
    flush();
    expect(invalidateQueries).toHaveBeenCalledTimes(1);
    expect(includes('exerciseEntries')).toBe(true);
    expect(includes('dailyProgress')).toBe(true);
    expect(includes('imported-progress-photos')).toBe(true);
    expect(includes('goals', 'daily')).toBe(true);
    expect(includes('onboarding')).toBe(false);
    expect(includes('goals')).toBe(false);
    unmount();
    expect(close).toHaveBeenCalled();
  });
  it('coalesces a large burst of connection notifications without refreshing home data', () => {
    renderHook(() => useSparkyGymNotifications());
    act(() => {
      for (let id = 1; id <= 1087; id++) send(String(id), 'connection');
    });
    flush();
    expect(invalidateQueries).toHaveBeenCalledTimes(1);
    expect(includes('sparkyGym')).toBe(true);
    expect(includes('dailyProgress')).toBe(false);
    expect(includes('goals', 'daily')).toBe(false);
    expect(includes('onboarding')).toBe(false);
    expect(includes('exerciseEntries')).toBe(false);
  });
  it('resumes from the snapshot recovery cursor on visibility reconnect', () => {
    const { unmount } = renderHook(() => useSparkyGymNotifications());
    act(() =>
      listeners.get('snapshot-required')?.({
        type: 'snapshot-required',
        lastEventId: '1087',
      })
    );
    act(() => document.dispatchEvent(new Event('visibilitychange')));
    expect(Source.mock.calls.at(-1)?.[0]).toBe(
      '/api/integrations/sparkygym/notifications?cursor=1087'
    );
    flush();
    expect(invalidateQueries).toHaveBeenCalledTimes(1);
    expect(includes('imported-progress-photos')).toBe(true);
    expect(includes('unrelated')).toBe(false);
    unmount();
  });
  it('does not subscribe while delegated', () => {
    delegate = true;
    renderHook(() => useSparkyGymNotifications());
    expect(Source).not.toHaveBeenCalled();
  });
});
