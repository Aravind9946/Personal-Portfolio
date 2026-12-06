import { z } from 'zod';
import {
  autoCalculateFromValues,
  chipColourValues,
  creatorLinkTypeValues,
  publishStatusValues,
  readStatusValues,
  sectionNameValues,
  socialPlatformValues,
  themeChoiceValues,
  viewValues,
  workTypeValues,
} from './enums';

/**
 * Request bodies for `/api/admin/*` (docs/PLAN.md §5). Field names are the database columns in
 * camelCase. The admin forms use these same schemas.
 *
 * Optional fields fall back to the database default on create; PATCH bodies are `.partial()`.
 * No `.default()` here on purpose: a default inside a partial would overwrite saved values.
 */

const text = (max: number) => z.string().trim().max(max);
const requiredText = (max: number, label: string) =>
  z.string().trim().min(1, `${label} is required.`).max(max);
/** Empty, or a full http(s) link. */
const link = z.union([z.literal(''), z.url({ protocol: /^https?$/ })]);
const fileId = z.uuid().nullable();
const isoDate = z.iso.date().nullable();
const hexColour = z
  .string()
  .regex(/^#[0-9A-Fa-f]{6}$/, 'Use a colour like #7839E8.')
  .nullable();

export const viewSchema = z.enum(viewValues);
export const idParamsSchema = z.object({ id: z.uuid() });
export const viewParamsSchema = z.object({ view: viewSchema });
export const viewQuerySchema = z.object({ view: viewSchema.optional() });

/** `PUT …/reorder`: ids in their new order. */
export const reorderSchema = z.object({ ids: z.array(z.uuid()).min(1).max(200) });

// --- Single-row tables ---------------------------------------------------------------------------

export const websiteSettingsInputSchema = z.object({
  websiteTitle: text(120),
  seoDescription: text(300),
  shareImageId: fileId,
  defaultTheme: z.enum(themeChoiceValues),
  defaultView: viewSchema,
  contactEmail: text(254),
  footerText: text(200),
  showOpenToWorkBadge: z.boolean(),
  openToWorkBadgeText: text(80),
  visibleSections: z.record(z.string().max(60), z.boolean()),
});

export const myProfileInputSchema = z.object({
  fullName: text(80),
  greetingText: text(120),
  profilePhotoId: fileId,
});

export const beforeAfterShowcaseInputSchema = z.object({
  smallHeading: text(80),
  mainHeading: text(160),
  description: text(600),
  beforeImageId: fileId,
  afterImageId: fileId,
  beforeCaption: text(80),
  afterCaption: text(80),
});

// --- One per view --------------------------------------------------------------------------------

export const heroSectionInputSchema = z.object({
  headlineText: text(120),
  introParagraph: text(600),
  mainButtonText: text(60),
  secondButtonText: text(60),
  seoPageTitle: text(120),
  seoPageDescription: text(300),
  shareImageId: fileId,
  rotatingWords: z.array(requiredText(60, 'Word')).max(12),
  heroNumbers: z
    .array(
      z.object({
        numberValue: text(20),
        numberSuffix: text(10),
        labelText: text(60),
        autoCalculateFrom: z.enum(autoCalculateFromValues).nullable(),
      }),
    )
    .max(6),
});

export const sectionTextParamsSchema = z.object({
  view: viewSchema,
  sectionName: z.enum(sectionNameValues),
});

export const sectionTextInputSchema = z.object({
  smallHeading: text(80),
  mainHeading: text(200),
  paragraphs: z.array(text(2000)).max(10),
  extraDetails: z
    .record(z.string().max(60), text(300))
    .refine((value) => Object.keys(value).length <= 20, 'At most 20 extra details.')
    .optional(),
});

// --- Lists ---------------------------------------------------------------------------------------

export const socialMediaLinksInputSchema = z.object({
  links: z
    .array(
      z.object({
        platformName: z.enum(socialPlatformValues),
        buttonText: requiredText(40, 'Button text'),
        mobileButtonText: text(20).optional(),
        linkUrl: link.optional(),
      }),
    )
    .max(12),
});

export const aboutTerminalCommandInputSchema = z.object({
  commandText: requiredText(60, 'Command'),
  outputLines: z.array(text(200)).max(20).optional(),
  isShownFirst: z.boolean().optional(),
});

export const creatorLinkInputSchema = z.object({
  linkType: z.enum(creatorLinkTypeValues),
  title: text(80).optional(),
  subtitle: text(120).optional(),
  linkUrl: link.optional(),
});

export const creatorPassionInputSchema = z.object({
  passionName: requiredText(40, 'Passion'),
  description: text(400).optional(),
  isShownFirst: z.boolean().optional(),
});

const workExperienceFields = z.object({
  view: viewSchema,
  jobTitle: requiredText(120, 'Role'),
  companyName: text(120).optional(),
  companyNote: text(160).optional(),
  extraInfo: text(160).optional(),
  shortDescription: text(600).optional(),
  badgeText: text(40).optional(),
  startDate: isoDate.optional(),
  endDate: isoDate.optional(),
  isCurrentJob: z.boolean().optional(),
  isOpenByDefault: z.boolean().optional(),
  publishStatus: z.enum(publishStatusValues).optional(),
  highlights: z
    .array(z.object({ title: requiredText(80, 'Title'), description: text(400) }))
    .max(8)
    .optional(),
});

const endAfterStart = {
  check: (job: { startDate?: string | null; endDate?: string | null }) =>
    !job.startDate || !job.endDate || job.endDate >= job.startDate,
  message: { message: 'The end date must be after the start date.', path: ['endDate'] },
};
export const workExperienceInputSchema = workExperienceFields.refine(
  endAfterStart.check,
  endAfterStart.message,
);
export const workExperienceUpdateSchema = workExperienceFields
  .partial()
  .refine(endAfterStart.check, endAfterStart.message);

export const skillGroupInputSchema = z.object({
  view: viewSchema,
  groupName: requiredText(60, 'Group name'),
  introText: text(400).optional(),
});

export const skillInputSchema = z.object({
  view: viewSchema,
  skillName: requiredText(60, 'Skill'),
  description: text(300).optional(),
  skillGroupId: z.uuid().nullable().optional(),
  scrollingRow: z
    .union([z.literal(1), z.literal(2)])
    .nullable()
    .optional(),
  showAsCard: z.boolean().optional(),
  chipColour: z.enum(chipColourValues).optional(),
});

export const devProjectInputSchema = z.object({
  projectTitle: requiredText(120, 'Title'),
  urlName: z
    .string()
    .trim()
    .min(1)
    .max(80)
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and dashes.'),
  shortSummary: text(300).optional(),
  fullDetails: text(10000).optional(),
  technologiesUsed: z.array(requiredText(40, 'Technology')).max(20).optional(),
  sourceCodeUrl: link.optional(),
  liveDemoUrl: link.optional(),
  coverImageId: fileId.optional(),
  isFeatured: z.boolean().optional(),
  publishStatus: z.enum(publishStatusValues).optional(),
});

export const creativeWorkInputSchema = z.object({
  workType: z.enum(workTypeValues),
  title: requiredText(120, 'Title'),
  creditsText: text(160).optional(),
  videoFileId: fileId.optional(),
  thumbnailImageId: fileId.optional(),
  audioFileId: fileId.optional(),
  externalVideoUrl: link.optional(),
  placeholderColourStart: hexColour.optional(),
  placeholderColourEnd: hexColour.optional(),
  isNowSinging: z.boolean().optional(),
  publishStatus: z.enum(publishStatusValues).optional(),
});

// --- Messages ------------------------------------------------------------------------------------

export const contactMessagesQuerySchema = z.object({
  readStatus: z.enum(readStatusValues).optional(),
  cursor: z.string().max(200).optional(),
  limit: z.coerce.number().int().min(1).max(50).optional(),
});

export const contactMessageUpdateSchema = z.object({ readStatus: z.enum(readStatusValues) });

// --- Overview ------------------------------------------------------------------------------------

export const overviewResponseSchema = z.object({
  numberOfSkills: z.number().int(),
  numberOfFiles: z.number().int(),
  newMessages: z.number().int(),
  /** When the latest successful "Publish changes" finished; null before the first one. */
  lastPublishedAt: z.string().nullable(),
});
export type OverviewResponse = z.infer<typeof overviewResponseSchema>;

/** Cursor-paginated list response. */
export const pageSchema = <T extends z.ZodType>(item: T) =>
  z.object({ items: z.array(item), nextCursor: z.string().nullable() });
