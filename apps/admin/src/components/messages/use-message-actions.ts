import type { ReadStatus } from '@portfolio/shared';
import { useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '../../lib/api';
import { json } from '../../lib/queries/content';
import { overviewQuery } from '../../lib/queries/overview';
import type { ContactMessage } from '../../lib/types';

/** Status changes and delete; refreshes the inbox and the sidebar's new-messages count. */
export function useMessageActions() {
  const queryClient = useQueryClient();
  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ['contact-form-messages'] });
    void queryClient.invalidateQueries({ queryKey: overviewQuery.queryKey });
  };
  return {
    setStatus: async (message: ContactMessage, readStatus: ReadStatus) => {
      const saved = await apiFetch<ContactMessage>(
        `/api/admin/contact-form-messages/${message.id}`,
        json('PATCH', { readStatus }),
      );
      refresh();
      return saved;
    },
    remove: async (message: ContactMessage) => {
      await apiFetch(`/api/admin/contact-form-messages/${message.id}`, json('DELETE'));
      refresh();
    },
  };
}
