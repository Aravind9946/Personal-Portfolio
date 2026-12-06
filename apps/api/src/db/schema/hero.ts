import { index, pgTable, text, uniqueIndex, uuid } from 'drizzle-orm/pg-core';
import { displayOrder, plainText, singleRowExpression, standardColumns } from './columns';
import { autoCalculateFrom, viewType } from './enums';
import { uploadedFiles } from './uploaded-files';

/** Details shared by both views. Always exactly one row. */
export const myProfile = pgTable(
  'my_profile',
  {
    ...standardColumns,
    fullName: plainText('full_name'),
    greetingText: plainText('greeting_text'),
    profilePhotoId: uuid('profile_photo_id').references(() => uploadedFiles.id, {
      onDelete: 'set null',
    }),
  },
  () => [uniqueIndex('my_profile_single_row').on(singleRowExpression)],
);

/** Top of the page. One row per view. */
export const heroSection = pgTable('hero_section', {
  ...standardColumns,
  view: viewType('view').notNull().unique(),
  headlineText: plainText('headline_text'),
  introParagraph: plainText('intro_paragraph'),
  mainButtonText: plainText('main_button_text'),
  secondButtonText: plainText('second_button_text'),
  seoPageTitle: plainText('seo_page_title'),
  seoPageDescription: plainText('seo_page_description'),
  shareImageId: uuid('share_image_id').references(() => uploadedFiles.id, {
    onDelete: 'set null',
  }),
});

/** The changing word after "Right now:". */
export const heroRotatingWords = pgTable(
  'hero_rotating_words',
  {
    ...standardColumns,
    view: viewType('view').notNull(),
    wordText: text('word_text').notNull(),
    displayOrder: displayOrder(),
  },
  (table) => [index('hero_rotating_words_view_order').on(table.view, table.displayOrder)],
);

/** The number boxes in the hero ("2.8yrs Professional experience"). */
export const heroNumbers = pgTable(
  'hero_numbers',
  {
    ...standardColumns,
    view: viewType('view').notNull(),
    /** Text, not a number: the design uses placeholders such as "[N]". */
    numberValue: plainText('number_value'),
    numberSuffix: plainText('number_suffix'),
    labelText: plainText('label_text'),
    /** If set, the number is calculated automatically instead of typed. */
    autoCalculateFrom: autoCalculateFrom('auto_calculate_from'),
    displayOrder: displayOrder(),
  },
  (table) => [index('hero_numbers_view_order').on(table.view, table.displayOrder)],
);
