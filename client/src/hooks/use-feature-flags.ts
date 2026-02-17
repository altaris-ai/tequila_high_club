import { useQuery } from '@tanstack/react-query';

export function useFeatureFlags() {
  const { data: flags = {} } = useQuery<Record<string, boolean>>({
    queryKey: ['/api/feature-flags'],
  });
  return { isEnabled: (flag: string) => !!flags[flag], flags };
}
