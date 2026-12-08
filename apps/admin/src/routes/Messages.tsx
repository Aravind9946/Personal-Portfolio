import type { ReadStatus } from '@portfolio/shared';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { PageHeader } from '../components/layout/PageHeader';
import { MessageDrawer } from '../components/messages/MessageDrawer';
import { Button, Card, cx, SegmentedControl, Skeleton } from '../components/ui';
import { apiFetch } from '../lib/api';
import { formatReceivedAt } from '../lib/format';
import { reasonLabels, readStatusLabels, sideLabels } from '../lib/labels';
import { overviewQuery } from '../lib/queries/overview';
import type { ContactMessage, Page } from '../lib/types';

type Filter = 'all' | ReadStatus;
const filters = [
  { value: 'all', label: 'All' },
  { value: 'new', label: 'New' },
  { value: 'read', label: 'Read' },
  { value: 'archived', label: 'Archived' },
] as const;

const emptyText: Record<Filter, string> = {
  all: 'No messages yet.',
  new: 'No new messages.',
  read: 'No read messages.',
  archived: 'Nothing archived.',
};

/** Messages (DESIGN.md §4.4): contact-form inbox with a detail drawer. */
export function Messages() {
  const [filter, setFilter] = useState<Filter>('all');
  const [open, setOpen] = useState<ContactMessage | null>(null);
  const { data: overview } = useQuery(overviewQuery);
  const readStatus = filter === 'all' ? undefined : filter;

  const messages = useInfiniteQuery({
    queryKey: ['contact-form-messages', { readStatus }],
    initialPageParam: '',
    queryFn: ({ pageParam }) => {
      const params = new URLSearchParams({ limit: '20' });
      if (readStatus) params.set('readStatus', readStatus);
      if (pageParam) params.set('cursor', pageParam);
      return apiFetch<Page<ContactMessage>>(`/api/admin/contact-form-messages?${params}`);
    },
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  });
  const items = messages.data?.pages.flatMap((page) => page.items) ?? [];
  const newCount = overview?.newMessages ?? 0;

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Messages"
        subtitle={
          newCount === 0
            ? 'No new messages.'
            : `${newCount} new ${newCount === 1 ? 'message' : 'messages'}.`
        }
      />
      <Card>
        <SegmentedControl label="Show" options={filters} value={filter} onChange={setFilter} />
        <div className="mt-4">
          {messages.isPending ? (
            <div role="status" aria-label="Loading messages" className="flex flex-col gap-3">
              {[0, 1, 2].map((n) => (
                <Skeleton key={n} className="h-12" />
              ))}
            </div>
          ) : items.length === 0 ? (
            <p className="py-8 text-center t-body-sm text-muted">{emptyText[filter]}</p>
          ) : (
            <table className="w-full text-left">
              <thead className="hidden md:table-header-group">
                <tr className="border-b border-border t-eyebrow text-subtle">
                  {['Name', 'Email', 'Reason', 'Side', 'Received', 'Status'].map((heading) => (
                    <th key={heading} scope="col" className="py-3 pr-4 font-medium last:pr-0">
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {items.map((message) => {
                  const unread = message.readStatus === 'new';
                  return (
                    <tr
                      key={message.id}
                      className="grid grid-cols-2 gap-x-4 gap-y-1 border-b border-border py-3 last:border-b-0 hover:bg-surface-2/40 md:table-row md:py-0"
                    >
                      <td className="col-span-2 md:py-3 md:pr-4">
                        <button
                          type="button"
                          onClick={() => setOpen(message)}
                          className={cx(
                            'text-left t-body-sm hover:text-accent',
                            unread ? 'font-semibold text-text' : 'text-text',
                          )}
                        >
                          {unread && <span className="sr-only">New: </span>}
                          {message.senderName}
                        </button>
                      </td>
                      <td className="col-span-2 truncate t-small text-muted md:max-w-56 md:py-3 md:pr-4">
                        {message.senderEmail}
                      </td>
                      <td className="t-small text-muted md:py-3 md:pr-4">
                        {reasonLabels[message.reasonForContact]}
                      </td>
                      <td className="t-small text-muted md:py-3 md:pr-4">
                        {sideLabels[message.interestedIn]}
                      </td>
                      <td className="t-small text-muted md:py-3 md:pr-4">
                        <time dateTime={message.receivedAt}>
                          {formatReceivedAt(message.receivedAt)}
                        </time>
                      </td>
                      <td className="t-small md:py-3">
                        <span
                          className={unread ? 'text-accent-text light:text-accent' : 'text-subtle'}
                        >
                          {unread ? '● ' : ''}
                          {readStatusLabels[message.readStatus]}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
          {messages.isError && !messages.isPending && (
            <p role="alert" className="mt-3 t-small text-danger">
              Messages couldn't be loaded.{' '}
              <button type="button" className="underline" onClick={() => void messages.refetch()}>
                Try again
              </button>
            </p>
          )}
          {messages.hasNextPage && (
            <div className="mt-4 flex justify-center">
              <Button
                loading={messages.isFetchingNextPage}
                onClick={() => void messages.fetchNextPage()}
              >
                Load more
              </Button>
            </div>
          )}
        </div>
      </Card>
      <MessageDrawer message={open} onClose={() => setOpen(null)} />
    </div>
  );
}
