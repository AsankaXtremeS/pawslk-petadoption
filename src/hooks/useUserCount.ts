import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/utils/supabase';

/**
 * Number of registered users. Asks the database for a count only (no rows),
 * using the public read access on users.id.
 */
export function useUserCount() {
  return useQuery({
    queryKey: ['users', 'count'],
    queryFn: async () => {
      const { count, error } = await supabase
        .from('users')
        .select('id', { count: 'exact', head: true });
      if (error) throw error;
      return count ?? 0;
    },
    staleTime: 5 * 60 * 1000,
  });
}
