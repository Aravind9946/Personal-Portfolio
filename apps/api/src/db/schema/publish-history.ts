import { index, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { adminUsers } from './admin-login';
import { standardColumns } from './columns';
import { publishRunStatus } from './enums';

/** Each click on "Publish changes" (rebuilds the public site through the host's deploy hook). */
export const publishHistory = pgTable(
  'publish_history',
  {
    ...standardColumns,
    publishedById: uuid('published_by_id').references(() => adminUsers.id, {
      onDelete: 'set null',
    }),
    publishStatus: publishRunStatus('publish_status').notNull().default('started'),
    /** Build/deploy id returned by the host, when it gives one. */
    hostingBuildId: text('hosting_build_id'),
    startedAt: timestamp('started_at', { withTimezone: true }).notNull().defaultNow(),
    finishedAt: timestamp('finished_at', { withTimezone: true }),
  },
  (table) => [index('publish_history_started').on(table.startedAt)],
);
