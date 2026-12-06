import { sql } from 'drizzle-orm';
import { boolean, check, pgTable, text, uniqueIndex, uuid } from 'drizzle-orm/pg-core';
import { displayOrder, plainText, singleRowExpression, standardColumns, textList } from './columns';
import { publishStatus, workType } from './enums';
import { uploadedFiles } from './uploaded-files';

const fileLink = (name: string) =>
  uuid(name).references(() => uploadedFiles.id, { onDelete: 'set null' });

const hexColour = /* sql */ `'^#[0-9A-Fa-f]{6}$'`;

/** Developer projects (section pending DESIGN.md Q5). */
export const devProjects = pgTable('dev_projects', {
  ...standardColumns,
  projectTitle: text('project_title').notNull(),
  /** Used in the page address, e.g. `my-api-project`. */
  urlName: text('url_name').notNull().unique(),
  shortSummary: plainText('short_summary'),
  fullDetails: plainText('full_details'),
  technologiesUsed: textList('technologies_used'),
  sourceCodeUrl: plainText('source_code_url'),
  liveDemoUrl: plainText('live_demo_url'),
  coverImageId: fileLink('cover_image_id'),
  isFeatured: boolean('is_featured').notNull().default(false),
  publishStatus: publishStatus('publish_status').notNull().default('draft'),
  displayOrder: displayOrder(),
});

/** "Made to be watched" gallery, and the "Now singing" song. */
export const creativeWorks = pgTable(
  'creative_works',
  {
    ...standardColumns,
    workType: workType('work_type').notNull(),
    title: text('title').notNull(),
    creditsText: plainText('credits_text'),
    videoFileId: fileLink('video_file_id'),
    thumbnailImageId: fileLink('thumbnail_image_id'),
    audioFileId: fileLink('audio_file_id'),
    /** YouTube / Instagram link instead of an upload. */
    externalVideoUrl: plainText('external_video_url'),
    /** Gradient shown when there is no thumbnail, as `#RRGGBB`. */
    placeholderColourStart: text('placeholder_colour_start'),
    placeholderColourEnd: text('placeholder_colour_end'),
    /** Shown in the "Now singing" card (at most one). */
    isNowSinging: boolean('is_now_singing').notNull().default(false),
    publishStatus: publishStatus('publish_status').notNull().default('draft'),
    displayOrder: displayOrder(),
  },
  (table) => [
    uniqueIndex('creative_works_one_now_singing')
      .on(table.isNowSinging)
      .where(sql`${table.isNowSinging}`),
    check(
      'creative_works_placeholder_colours_hex',
      sql`(${table.placeholderColourStart} IS NULL OR ${table.placeholderColourStart} ~ ${sql.raw(hexColour)})
        AND (${table.placeholderColourEnd} IS NULL OR ${table.placeholderColourEnd} ~ ${sql.raw(hexColour)})`,
    ),
  ],
);

/** The "Drag to compare" card. Always exactly one row. */
export const beforeAfterShowcase = pgTable(
  'before_after_showcase',
  {
    ...standardColumns,
    smallHeading: plainText('small_heading'),
    mainHeading: plainText('main_heading'),
    description: plainText('description'),
    beforeImageId: fileLink('before_image_id'),
    afterImageId: fileLink('after_image_id'),
    beforeCaption: plainText('before_caption'),
    afterCaption: plainText('after_caption'),
  },
  () => [uniqueIndex('before_after_showcase_single_row').on(singleRowExpression)],
);
