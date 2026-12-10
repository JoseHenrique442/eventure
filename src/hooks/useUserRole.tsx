import { useQuery } from '@tanstack/react-query';
import { authApi } from '@/lib/api';

export type UserRole = 'admin' | 'user';

// O papel vem do servidor, que também valida cada ação de administrador.
export const useUserRole = (userId?: string) => {
  return useQuery({
    queryKey: ['user-role', userId],
    queryFn: async () => {
      if (!userId) return null;
      const data = await authApi.me();
      return (data.role === 'admin' ? 'admin' : 'user') as UserRole;
    },
    enabled: !!userId,
  });
};
