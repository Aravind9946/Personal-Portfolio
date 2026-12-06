import {
  autoCalculateFromValues,
  chipColourValues,
  creatorLinkTypeValues,
  fileTypeValues,
  publishRunStatusValues,
  publishStatusValues,
  readStatusValues,
  reasonForContactValues,
  sectionNameValues,
  socialPlatformValues,
  storedInValues,
  themeChoiceValues,
  uploadStatusValues,
  viewValues,
  workTypeValues,
} from '@portfolio/shared';
import { pgEnum } from 'drizzle-orm/pg-core';

// Postgres enum types. Value lists live in @portfolio/shared so forms and the API use the same ones.
export const viewType = pgEnum('view_type', viewValues);
export const publishStatus = pgEnum('publish_status', publishStatusValues);
export const themeChoice = pgEnum('theme_choice', themeChoiceValues);
export const socialPlatform = pgEnum('social_platform', socialPlatformValues);
export const autoCalculateFrom = pgEnum('auto_calculate_from', autoCalculateFromValues);
export const sectionName = pgEnum('section_name', sectionNameValues);
export const creatorLinkType = pgEnum('creator_link_type', creatorLinkTypeValues);
export const chipColour = pgEnum('chip_colour', chipColourValues);
export const workType = pgEnum('work_type', workTypeValues);
export const fileType = pgEnum('file_type', fileTypeValues);
export const storedIn = pgEnum('stored_in', storedInValues);
export const uploadStatus = pgEnum('upload_status', uploadStatusValues);
export const reasonForContact = pgEnum('reason_for_contact', reasonForContactValues);
export const readStatus = pgEnum('read_status', readStatusValues);
export const publishRunStatus = pgEnum('publish_run_status', publishRunStatusValues);
