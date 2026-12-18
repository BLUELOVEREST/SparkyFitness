import { useQuery } from '@tanstack/react-query';
import { useServerConfigs } from './useServerConfigs';
import { useRefetchOnFocus } from './useRefetchOnFocus';
import { getOpenGymFatigue } from '../services/api/sparkyGymApi';

export function useOpenGymFatigue(owner?: string) {
  const { activeConfig } = useServerConfigs();
  const enabled =
    !!owner &&
    activeConfig?.authType === 'session' &&
    !!activeConfig.sessionToken;
  const query = useQuery({
    queryKey: ['sparkyGym', activeConfig?.id, owner, 'fatigue'],
    queryFn: getOpenGymFatigue,
    enabled,
    retry: false,
    gcTime: 0,
    staleTime: 0,
  });
  useRefetchOnFocus(query.refetch, enabled);
  return enabled && !query.isError ? query.data : undefined;
}
