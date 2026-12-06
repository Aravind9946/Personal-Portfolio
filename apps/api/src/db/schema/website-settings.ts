import { boolean, jsonb, pgTable, text, uniqueIndex, uuid } from 'drizzle-orm/pg-core';
import { displayOrder, plainText, singleRowExpression, standardColumns } from './columns';
import { socialPlatform, themeChoice, viewType } from './enums';
import { uploadedFiles } from './uploaded-files';

/** Global settings and SEO. Always exactly one row. */
export const websiteSettings = pgTable(
  'website_settings',
  {
    ...standardColumns,
    websiteTitle: plainText('website_title'),
    seoDescription: plainText('seo_description'),
    shareImageId: uuid('share_image_id').references(() => uploadedFiles.id, {
      onDelete: 'set null',
    }),
    defaultTheme: themeChoice('default_theme').notNull().default('dark'),
    defaultView: viewType('default_view').notNull().default('developer'),
    contactEmail: plainText('contact_email'),
    footerText: plainText('footer_text'),
    showOpenToWorkBadge: boolean('show_open_to_work_badge').notNull().default(false),
    openToWorkBadgeText: plainText('open_to_work_badge_text'),
    /** Which sections are switched on/off, e.g. `{ "developer.skills": true }`. */
    visibleSections: jsonb('visible_sections')
      .$type<Record<string, boolean>>()
      .notNull()
      .default({}),
  },
  () => [uniqueIndex('website_settings_single_row').on(singleRowExpression)],
);

/** Buttons in the Contact section. */
export const socialMediaLinks = pgTable('social_media_links', {
  ...standardColumns,
  platformName: socialPlatform('platform_name').notNull(),
  buttonText: text('button_text').notNull(),
  /** Shorter text for phones, e.g. "Insta". */
  mobileButtonText: plainText('mobile_button_text'),
  linkUrl: plainText('link_url'),
  displayOrder: displayOrder(),
});
