import { queryOptions } from '@tanstack/react-query';
import { authClient, toApiError } from '../auth-client';

export interface SessionAdmin {
  id: string;
  name: string;
  email: string;
}

/** The signed-in admin, or null. Shared by the route guard, the sidebar and the greeting. */
export const sessionQuery = queryOptions({
  queryKey: ['session'],
  queryFn: async (): Promise<SessionAdmin | null> => {
    const { data, error } = await authClient.getSession();
    if (error) {
      if (error.status === 401) return null;
      throw toApiError(error);
    }
    if (!data) return null;
    return { id: data.user.id, name: data.user.name, email: data.user.email };
  },
  staleTime: 5 * 60 * 1000,
});
