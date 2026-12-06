import type { PublishStartedResponse } from '@portfolio/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { ApiError, apiFetch, fallbackErrorMessage } from '../../lib/api';
import { queries } from '../../lib/queries/content';
import { overviewQuery } from '../../lib/queries/overview';
import { Button, useToast } from '../ui';

/**
 * "Publish changes" asks the host to rebuild the public site (docs/PLAN.md §2), then follows the
 * run until the host has answered.
 */
export function PublishButton() {
  const queryClient = useQueryClient();
  const toast = useToast();
  const [publishId, setPublishId] = useState<string | null>(null);

  const start = useMutation({
    mutationFn: () => apiFetch<PublishStartedResponse>('/api/admin/publish', { method: 'POST' }),
    onSuccess: ({ publishId: id }) => setPublishId(id),
    onError: (error) =>
      toast.error(error instanceof ApiError ? error.message : fallbackErrorMessage),
  });

  const { data } = useQuery({
    ...queries.latestPublish,
    enabled: publishId !== null,
    refetchInterval: 2000,
  });
  const run = data?.latest;

  useEffect(() => {
    if (!publishId || run?.id !== publishId || run.publishStatus === 'started') return;
    setPublishId(null);
    void queryClient.invalidateQueries({ queryKey: overviewQuery.queryKey });
    if (run.publishStatus === 'succeeded') {
      toast.success('Publishing started. Your site updates in about a minute.');
    } else {
      toast.error('Publishing failed: the site host did not accept the rebuild. Try again.');
    }
  }, [publishId, run, queryClient, toast]);

  return (
    <Button
      variant="primary"
      loading={start.isPending || publishId !== null}
      onClick={() => start.mutate()}
    >
      Publish changes
    </Button>
  );
}
