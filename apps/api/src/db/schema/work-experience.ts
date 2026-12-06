import { sql } from 'drizzle-orm';
import { boolean, check, date, index, pgTable, text, uuid } from 'drizzle-orm/pg-core';
import { displayOrder, plainText, standardColumns } from './columns';
import { publishStatus, viewType } from './enums';

/** Developer timeline ("Where I've been building") and Creator journey. */
export const workExperience = pgTable(
  'work_experience',
  {
    ...standardColumns,
    view: viewType('view').notNull(),
    jobTitle: text('job_title').notNull(),
    /** Empty for creator entries. */
    companyName: plainText('company_name'),
    companyNote: plainText('company_note'),
    extraInfo: plainText('extra_info'),
    shortDescription: plainText('short_description'),
    badgeText: plainText('badge_text'),
    startDate: date('start_date'),
    /** Empty while current. */
    endDate: date('end_date'),
    isCurrentJob: boolean('is_current_job').notNull().default(false),
    isOpenByDefault: boolean('is_open_by_default').notNull().default(false),
    publishStatus: publishStatus('publish_status').notNull().default('draft'),
    displayOrder: displayOrder(),
  },
  (table) => [
    index('work_experience_view_order').on(table.view, table.displayOrder),
    check(
      'work_experience_end_after_start',
      sql`${table.endDate} IS NULL OR ${table.startDate} IS NULL OR ${table.endDate} >= ${table.startDate}`,
    ),
  ],
);

/** The small boxes inside an experience card. Deleted with their job. */
export const workExperienceHighlights = pgTable(
  'work_experience_highlights',
  {
    ...standardColumns,
    workExperienceId: uuid('work_experience_id')
      .notNull()
      .references(() => workExperience.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    description: plainText('description'),
    displayOrder: displayOrder(),
  },
  (table) => [index('work_experience_highlights_job').on(table.workExperienceId)],
);
