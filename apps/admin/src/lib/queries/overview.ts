import type { OverviewResponse } from '@portfolio/shared';
import { queryOptions } from '@tanstack/react-query';
import { apiFetch } from '../api';

/** Counts for the Overview cards and the sidebar's new-messages badge. */
export const overviewQuery = queryOptions({
  queryKey: ['overview'],
  queryFn: () => apiFetch<OverviewResponse>('/api/admin/overview'),
  staleTime: 30 * 1000,
});
