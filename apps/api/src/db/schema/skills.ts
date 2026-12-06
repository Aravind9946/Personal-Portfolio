import { sql } from 'drizzle-orm';
import { boolean, check, index, pgTable, smallint, text, uuid } from 'drizzle-orm/pg-core';
import { displayOrder, plainText, standardColumns } from './columns';
import { chipColour, viewType } from './enums';

/** Tabs under the skills section ("Backend", "AI video & image"). */
export const skillGroups = pgTable(
  'skill_groups',
  {
    ...standardColumns,
    view: viewType('view').notNull(),
    groupName: text('group_name').notNull(),
    introText: plainText('intro_text'),
    displayOrder: displayOrder(),
  },
  (table) => [index('skill_groups_view_order').on(table.view, table.displayOrder)],
);

/** Every skill/tool chip and card. */
export const skills = pgTable(
  'skills',
  {
    ...standardColumns,
    view: viewType('view').notNull(),
    skillName: text('skill_name').notNull(),
    description: plainText('description'),
    skillGroupId: uuid('skill_group_id').references(() => skillGroups.id, {
      onDelete: 'set null',
    }),
    /** Which moving row (1 or 2) it appears in; null = not in the moving rows. */
    scrollingRow: smallint('scrolling_row'),
    showAsCard: boolean('show_as_card').notNull().default(false),
    chipColour: chipColour('chip_colour').notNull().default('normal'),
    displayOrder: displayOrder(),
  },
  (table) => [
    index('skills_view_order').on(table.view, table.displayOrder),
    index('skills_group').on(table.skillGroupId),
    check(
      'skills_scrolling_row_1_or_2',
      sql`${table.scrollingRow} IS NULL OR ${table.scrollingRow} IN (1, 2)`,
    ),
  ],
);
