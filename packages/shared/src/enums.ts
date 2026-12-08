/**
 * Fixed value lists shared by the database (Postgres enums), the API and the admin forms.
 * Names follow docs/PLAN.md §4. Change a list here, then run `pnpm db:generate`.
 */

/** The two sides of the site. */
export const viewValues = ['developer', 'creator'] as const;
export type View = (typeof viewValues)[number];

/** `draft` = saved but hidden on the website; `live` = shown. */
export const publishStatusValues = ['draft', 'live'] as const;
export type PublishStatus = (typeof publishStatusValues)[number];

export const themeChoiceValues = ['dark', 'light', 'system'] as const;
export type ThemeChoice = (typeof themeChoiceValues)[number];

export const socialPlatformValues = [
  'github',
  'linkedin',
  'youtube',
  'instagram',
  'other',
] as const;
export type SocialPlatform = (typeof socialPlatformValues)[number];

export const autoCalculateFromValues = [
  'years_of_experience',
  'number_of_skills',
  'number_of_projects',
] as const;
export type AutoCalculateFrom = (typeof autoCalculateFromValues)[number];

export const sectionNameValues = [
  'about',
  'experience',
  'projects',
  'skills',
  'selected_work',
  'before_after',
  'contact',
] as const;
export type SectionName = (typeof sectionNameValues)[number];

export const creatorLinkTypeValues = ['youtube_channel', 'blog', 'other'] as const;
export type CreatorLinkType = (typeof creatorLinkTypeValues)[number];

export const chipColourValues = ['normal', 'tinted', 'warm'] as const;
export type ChipColour = (typeof chipColourValues)[number];

export const workTypeValues = ['ad', 'reel', 'short_film', 'ai_film', 'song'] as const;
export type WorkType = (typeof workTypeValues)[number];

export const fileTypeValues = ['image', 'video', 'audio'] as const;
export type FileType = (typeof fileTypeValues)[number];

export const storedInValues = ['cloudflare_r2', 'local_disk'] as const;
export type StoredIn = (typeof storedInValues)[number];

export const uploadStatusValues = ['uploading', 'ready', 'rejected'] as const;
export type UploadStatus = (typeof uploadStatusValues)[number];

export const reasonForContactValues = [
  'job_opportunity',
  'freelance_project',
  'collaboration',
  'just_saying_hi',
] as const;
export type ReasonForContact = (typeof reasonForContactValues)[number];

export const readStatusValues = ['new', 'read', 'archived'] as const;
export type ReadStatus = (typeof readStatusValues)[number];

/** One click on "Publish changes": the site rebuild was started, accepted by the host, or refused. */
export const publishRunStatusValues = ['started', 'succeeded', 'failed'] as const;
export type PublishRunStatus = (typeof publishRunStatusValues)[number];
