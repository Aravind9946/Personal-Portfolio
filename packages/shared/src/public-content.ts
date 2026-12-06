import { z } from 'zod';
import {
  chipColourValues,
  creatorLinkTypeValues,
  fileTypeValues,
  sectionNameValues,
  socialPlatformValues,
  themeChoiceValues,
  viewValues,
  workTypeValues,
} from './enums';

/**
 * `GET /api/public/content`: everything the public site needs, built at deploy time.
 * Field names are the database columns in camelCase (docs/PLAN.md §5). Only `live` rows.
 * Single-row items are `null` when the database hasn't been filled in yet.
 */

const id = z.uuid();
const fileId = z.uuid().nullable();
const isoDate = z.iso.date().nullable();

export const publicFileSchema = z.object({
  url: z.string(),
  fileType: z.enum(fileTypeValues),
  fileFormat: z.string(),
  altText: z.string(),
  widthPx: z.number().int().nullable(),
  heightPx: z.number().int().nullable(),
  durationSeconds: z.number().nullable(),
});

export const publicWebsiteSettingsSchema = z.object({
  websiteTitle: z.string(),
  seoDescription: z.string(),
  shareImageId: fileId,
  defaultTheme: z.enum(themeChoiceValues),
  defaultView: z.enum(viewValues),
  contactEmail: z.string(),
  footerText: z.string(),
  showOpenToWorkBadge: z.boolean(),
  openToWorkBadgeText: z.string(),
  visibleSections: z.record(z.string(), z.boolean()),
});

export const publicSocialMediaLinkSchema = z.object({
  id,
  platformName: z.enum(socialPlatformValues),
  buttonText: z.string(),
  mobileButtonText: z.string(),
  linkUrl: z.string(),
});

export const publicMyProfileSchema = z.object({
  fullName: z.string(),
  greetingText: z.string(),
  profilePhotoId: fileId,
});

export const publicHeroNumberSchema = z.object({
  id,
  /** Already calculated when the admin chose "calculate automatically". */
  numberValue: z.string(),
  numberSuffix: z.string(),
  labelText: z.string(),
});

export const publicHeroSectionSchema = z.object({
  headlineText: z.string(),
  introParagraph: z.string(),
  mainButtonText: z.string(),
  secondButtonText: z.string(),
  seoPageTitle: z.string(),
  seoPageDescription: z.string(),
  shareImageId: fileId,
  rotatingWords: z.array(z.string()),
  heroNumbers: z.array(publicHeroNumberSchema),
});

export const publicSectionTextSchema = z.object({
  smallHeading: z.string(),
  mainHeading: z.string(),
  paragraphs: z.array(z.string()),
  extraDetails: z.record(z.string(), z.string()),
});

export const publicWorkExperienceSchema = z.object({
  id,
  jobTitle: z.string(),
  companyName: z.string(),
  companyNote: z.string(),
  extraInfo: z.string(),
  shortDescription: z.string(),
  badgeText: z.string(),
  startDate: isoDate,
  endDate: isoDate,
  isCurrentJob: z.boolean(),
  isOpenByDefault: z.boolean(),
  highlights: z.array(z.object({ id, title: z.string(), description: z.string() })),
});

export const publicSkillSchema = z.object({
  id,
  skillName: z.string(),
  description: z.string(),
  showAsCard: z.boolean(),
  chipColour: z.enum(chipColourValues),
});

export const publicSkillsSchema = z.object({
  scrollingRow1: z.array(publicSkillSchema),
  scrollingRow2: z.array(publicSkillSchema),
  skillGroups: z.array(
    z.object({
      id,
      groupName: z.string(),
      introText: z.string(),
      skills: z.array(publicSkillSchema),
    }),
  ),
});

export const publicDevProjectSchema = z.object({
  id,
  projectTitle: z.string(),
  urlName: z.string(),
  shortSummary: z.string(),
  fullDetails: z.string(),
  technologiesUsed: z.array(z.string()),
  sourceCodeUrl: z.string(),
  liveDemoUrl: z.string(),
  coverImageId: fileId,
  isFeatured: z.boolean(),
});

export const publicCreativeWorkSchema = z.object({
  id,
  workType: z.enum(workTypeValues),
  title: z.string(),
  creditsText: z.string(),
  videoFileId: fileId,
  thumbnailImageId: fileId,
  audioFileId: fileId,
  externalVideoUrl: z.string(),
  placeholderColourStart: z.string().nullable(),
  placeholderColourEnd: z.string().nullable(),
  isNowSinging: z.boolean(),
});

export const publicBeforeAfterShowcaseSchema = z.object({
  smallHeading: z.string(),
  mainHeading: z.string(),
  description: z.string(),
  beforeImageId: fileId,
  afterImageId: fileId,
  beforeCaption: z.string(),
  afterCaption: z.string(),
});

export const publicTerminalCommandSchema = z.object({
  id,
  commandText: z.string(),
  outputLines: z.array(z.string()),
  isShownFirst: z.boolean(),
});

export const publicCreatorLinkSchema = z.object({
  id,
  linkType: z.enum(creatorLinkTypeValues),
  title: z.string(),
  subtitle: z.string(),
  linkUrl: z.string(),
});

export const publicCreatorPassionSchema = z.object({
  id,
  passionName: z.string(),
  description: z.string(),
  isShownFirst: z.boolean(),
});

/** Everything for one side of the site. Lists the other side doesn't use are empty. */
export const publicViewContentSchema = z.object({
  heroSection: publicHeroSectionSchema.nullable(),
  sectionTexts: z.partialRecord(z.enum(sectionNameValues), publicSectionTextSchema),
  workExperience: z.array(publicWorkExperienceSchema),
  skills: publicSkillsSchema,
  devProjects: z.array(publicDevProjectSchema),
  creativeWorks: z.array(publicCreativeWorkSchema),
  beforeAfterShowcase: publicBeforeAfterShowcaseSchema.nullable(),
  aboutTerminalCommands: z.array(publicTerminalCommandSchema),
  creatorLinks: z.array(publicCreatorLinkSchema),
  creatorPassions: z.array(publicCreatorPassionSchema),
});

export const publicContentSchema = z.object({
  websiteSettings: publicWebsiteSettingsSchema.nullable(),
  socialMediaLinks: z.array(publicSocialMediaLinkSchema),
  myProfile: publicMyProfileSchema.nullable(),
  views: z.object({ developer: publicViewContentSchema, creator: publicViewContentSchema }),
  /** Every file referenced above, by id. */
  uploadedFiles: z.record(z.uuid(), publicFileSchema),
});

export type PublicFile = z.infer<typeof publicFileSchema>;
export type PublicViewContent = z.infer<typeof publicViewContentSchema>;
export type PublicContent = z.infer<typeof publicContentSchema>;
