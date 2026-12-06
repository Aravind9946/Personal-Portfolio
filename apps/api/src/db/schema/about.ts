import { sql } from 'drizzle-orm';
import { boolean, jsonb, pgTable, text, unique, uniqueIndex } from 'drizzle-orm/pg-core';
import { displayOrder, plainText, standardColumns, textList } from './columns';
import { creatorLinkType, sectionName, viewType } from './enums';

/** Small heading, big heading and paragraphs of each section, per view. */
export const sectionTexts = pgTable(
  'section_texts',
  {
    ...standardColumns,
    view: viewType('view').notNull(),
    sectionName: sectionName('section_name').notNull(),
    /** The small caps label, e.g. "ABOUT THE DEVELOPER". */
    smallHeading: plainText('small_heading'),
    mainHeading: plainText('main_heading'),
    paragraphs: textList('paragraphs'),
    /** Rare extras, e.g. the message placeholder text per side. */
    extraDetails: jsonb('extra_details').$type<Record<string, string>>().notNull().default({}),
  },
  (table) => [unique('section_texts_view_section').on(table.view, table.sectionName)],
);

/** The terminal box in the Developer "About". */
export const aboutTerminalCommands = pgTable(
  'about_terminal_commands',
  {
    ...standardColumns,
    commandText: text('command_text').notNull(),
    outputLines: textList('output_lines'),
    /** The command shown when the page loads (at most one). */
    isShownFirst: boolean('is_shown_first').notNull().default(false),
    displayOrder: displayOrder(),
  },
  (table) => [
    uniqueIndex('about_terminal_commands_one_shown_first')
      .on(table.isShownFirst)
      .where(sql`${table.isShownFirst}`),
  ],
);

/** YouTube channel / blog cards in the Creator "About". */
export const creatorLinks = pgTable('creator_links', {
  ...standardColumns,
  linkType: creatorLinkType('link_type').notNull(),
  title: plainText('title'),
  subtitle: plainText('subtitle'),
  linkUrl: plainText('link_url'),
  displayOrder: displayOrder(),
});

/** The "Tap a passion" chips. */
export const creatorPassions = pgTable(
  'creator_passions',
  {
    ...standardColumns,
    passionName: text('passion_name').notNull(),
    description: plainText('description'),
    /** Selected when the page loads (at most one). */
    isShownFirst: boolean('is_shown_first').notNull().default(false),
    displayOrder: displayOrder(),
  },
  (table) => [
    uniqueIndex('creator_passions_one_shown_first')
      .on(table.isShownFirst)
      .where(sql`${table.isShownFirst}`),
  ],
);
