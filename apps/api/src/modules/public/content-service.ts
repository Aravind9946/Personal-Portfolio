import {
  type PublicContent,
  type PublicFile,
  type PublicViewContent,
  type View,
  viewValues,
} from '@portfolio/shared';
import { and, asc, eq, inArray } from 'drizzle-orm';
import type { Database } from '../../db/client';
import * as t from '../../db/schema';

export interface ContentOptions {
  /** Where uploaded files are served from (MEDIA_PUBLIC_BASE_URL); `storage_path` is appended. */
  mediaPublicBaseUrl: string;
  /** For "years of experience"; injectable so tests are stable. */
  today?: Date;
}

/** "2.8", "3": years between the earliest start date and today/end, rounded down to 0.1. */
export function yearsBetween(startDates: string[], today: Date): string | null {
  const earliest = startDates.map((date) => new Date(`${date}T00:00:00Z`).getTime()).sort()[0];
  if (earliest === undefined) return null;
  const years = (today.getTime() - earliest) / (365.25 * 24 * 60 * 60 * 1000);
  return String(Math.max(0, Math.floor(years * 10) / 10));
}

/**
 * Builds the whole `GET /api/public/content` response: live rows only, ordered by display_order,
 * hero numbers calculated where the admin chose "automatic", and only ready files linked.
 */
export async function getPublicContent(
  db: Database,
  options: ContentOptions,
): Promise<PublicContent> {
  const live = 'live' as const;
  const [
    settingsRows,
    socialLinks,
    profileRows,
    heroes,
    rotatingWords,
    heroNumbers,
    sectionTexts,
    jobs,
    highlights,
    skillGroups,
    skills,
    devProjects,
    creativeWorks,
    showcaseRows,
    terminalCommands,
    creatorLinks,
    creatorPassions,
  ] = await Promise.all([
    db.select().from(t.websiteSettings).limit(1),
    db.select().from(t.socialMediaLinks).orderBy(asc(t.socialMediaLinks.displayOrder)),
    db.select().from(t.myProfile).limit(1),
    db.select().from(t.heroSection),
    db.select().from(t.heroRotatingWords).orderBy(asc(t.heroRotatingWords.displayOrder)),
    db.select().from(t.heroNumbers).orderBy(asc(t.heroNumbers.displayOrder)),
    db.select().from(t.sectionTexts),
    db
      .select()
      .from(t.workExperience)
      .where(eq(t.workExperience.publishStatus, live))
      .orderBy(asc(t.workExperience.displayOrder)),
    db
      .select({ highlight: t.workExperienceHighlights })
      .from(t.workExperienceHighlights)
      .innerJoin(
        t.workExperience,
        and(
          eq(t.workExperience.id, t.workExperienceHighlights.workExperienceId),
          eq(t.workExperience.publishStatus, live),
        ),
      )
      .orderBy(asc(t.workExperienceHighlights.displayOrder)),
    db.select().from(t.skillGroups).orderBy(asc(t.skillGroups.displayOrder)),
    db.select().from(t.skills).orderBy(asc(t.skills.displayOrder)),
    db
      .select()
      .from(t.devProjects)
      .where(eq(t.devProjects.publishStatus, live))
      .orderBy(asc(t.devProjects.displayOrder)),
    db
      .select()
      .from(t.creativeWorks)
      .where(eq(t.creativeWorks.publishStatus, live))
      .orderBy(asc(t.creativeWorks.displayOrder)),
    db.select().from(t.beforeAfterShowcase).limit(1),
    db.select().from(t.aboutTerminalCommands).orderBy(asc(t.aboutTerminalCommands.displayOrder)),
    db.select().from(t.creatorLinks).orderBy(asc(t.creatorLinks.displayOrder)),
    db.select().from(t.creatorPassions).orderBy(asc(t.creatorPassions.displayOrder)),
  ]);

  const settings = settingsRows[0];
  const profile = profileRows[0];
  const showcase = showcaseRows[0];

  // --- Files: only those referenced above and finished uploading ---------------------------------
  const referencedIds = [
    settings?.shareImageId,
    profile?.profilePhotoId,
    ...heroes.map((hero) => hero.shareImageId),
    ...devProjects.map((project) => project.coverImageId),
    ...creativeWorks.flatMap((work) => [work.videoFileId, work.thumbnailImageId, work.audioFileId]),
    showcase?.beforeImageId,
    showcase?.afterImageId,
  ].filter((fileId): fileId is string => typeof fileId === 'string');

  const fileRows =
    referencedIds.length === 0
      ? []
      : await db
          .select()
          .from(t.uploadedFiles)
          .where(
            and(
              inArray(t.uploadedFiles.id, [...new Set(referencedIds)]),
              eq(t.uploadedFiles.uploadStatus, 'ready'),
            ),
          );

  const baseUrl = options.mediaPublicBaseUrl.replace(/\/+$/, '');
  const uploadedFiles: Record<string, PublicFile> = {};
  for (const file of fileRows) {
    uploadedFiles[file.id] = {
      url: `${baseUrl}/${file.storagePath}`,
      fileType: file.fileType,
      fileFormat: file.fileFormat,
      altText: file.altText,
      widthPx: file.widthPx,
      heightPx: file.heightPx,
      durationSeconds: file.durationSeconds,
    };
  }
  /** A file link, or null when the file is missing or not ready. */
  const file = (fileId: string | null | undefined) =>
    fileId && uploadedFiles[fileId] ? fileId : null;

  // --- Calculated hero numbers -------------------------------------------------------------------
  const today = options.today ?? new Date();
  const developerSkills = skills.filter((skill) => skill.view === 'developer');
  const calculated = {
    years_of_experience: yearsBetween(
      jobs
        .filter((job) => job.view === 'developer')
        .flatMap((job) => (job.startDate ? [job.startDate] : [])),
      today,
    ),
    number_of_skills: String(developerSkills.length),
    number_of_projects: String(devProjects.length),
  };

  // --- One side of the site ---------------------------------------------------------------------
  const skillOut = (skill: (typeof skills)[number]) => ({
    id: skill.id,
    skillName: skill.skillName,
    description: skill.description,
    showAsCard: skill.showAsCard,
    chipColour: skill.chipColour,
  });

  const buildView = (view: View): PublicViewContent => {
    const hero = heroes.find((row) => row.view === view);
    const viewSkills = skills.filter((skill) => skill.view === view);

    return {
      heroSection: hero
        ? {
            headlineText: hero.headlineText,
            introParagraph: hero.introParagraph,
            mainButtonText: hero.mainButtonText,
            secondButtonText: hero.secondButtonText,
            seoPageTitle: hero.seoPageTitle,
            seoPageDescription: hero.seoPageDescription,
            shareImageId: file(hero.shareImageId),
            rotatingWords: rotatingWords.filter((w) => w.view === view).map((w) => w.wordText),
            heroNumbers: heroNumbers
              .filter((number) => number.view === view)
              .map((number) => ({
                id: number.id,
                numberValue:
                  (number.autoCalculateFrom && calculated[number.autoCalculateFrom]) ||
                  number.numberValue,
                numberSuffix: number.numberSuffix,
                labelText: number.labelText,
              })),
          }
        : null,
      sectionTexts: Object.fromEntries(
        sectionTexts
          .filter((text) => text.view === view)
          .map((text) => [
            text.sectionName,
            {
              smallHeading: text.smallHeading,
              mainHeading: text.mainHeading,
              paragraphs: text.paragraphs,
              extraDetails: text.extraDetails,
            },
          ]),
      ),
      workExperience: jobs
        .filter((job) => job.view === view)
        .map((job) => ({
          id: job.id,
          jobTitle: job.jobTitle,
          companyName: job.companyName,
          companyNote: job.companyNote,
          extraInfo: job.extraInfo,
          shortDescription: job.shortDescription,
          badgeText: job.badgeText,
          startDate: job.startDate,
          endDate: job.endDate,
          isCurrentJob: job.isCurrentJob,
          isOpenByDefault: job.isOpenByDefault,
          highlights: highlights
            .filter(({ highlight }) => highlight.workExperienceId === job.id)
            .map(({ highlight }) => ({
              id: highlight.id,
              title: highlight.title,
              description: highlight.description,
            })),
        })),
      skills: {
        scrollingRow1: viewSkills.filter((skill) => skill.scrollingRow === 1).map(skillOut),
        scrollingRow2: viewSkills.filter((skill) => skill.scrollingRow === 2).map(skillOut),
        skillGroups: skillGroups
          .filter((group) => group.view === view)
          .map((group) => ({
            id: group.id,
            groupName: group.groupName,
            introText: group.introText,
            skills: viewSkills.filter((skill) => skill.skillGroupId === group.id).map(skillOut),
          })),
      },
      devProjects:
        view === 'developer'
          ? devProjects.map((project) => ({
              id: project.id,
              projectTitle: project.projectTitle,
              urlName: project.urlName,
              shortSummary: project.shortSummary,
              fullDetails: project.fullDetails,
              technologiesUsed: project.technologiesUsed,
              sourceCodeUrl: project.sourceCodeUrl,
              liveDemoUrl: project.liveDemoUrl,
              coverImageId: file(project.coverImageId),
              isFeatured: project.isFeatured,
            }))
          : [],
      creativeWorks:
        view === 'creator'
          ? creativeWorks.map((work) => ({
              id: work.id,
              workType: work.workType,
              title: work.title,
              creditsText: work.creditsText,
              videoFileId: file(work.videoFileId),
              thumbnailImageId: file(work.thumbnailImageId),
              audioFileId: file(work.audioFileId),
              externalVideoUrl: work.externalVideoUrl,
              placeholderColourStart: work.placeholderColourStart,
              placeholderColourEnd: work.placeholderColourEnd,
              isNowSinging: work.isNowSinging,
            }))
          : [],
      beforeAfterShowcase:
        view === 'creator' && showcase
          ? {
              smallHeading: showcase.smallHeading,
              mainHeading: showcase.mainHeading,
              description: showcase.description,
              beforeImageId: file(showcase.beforeImageId),
              afterImageId: file(showcase.afterImageId),
              beforeCaption: showcase.beforeCaption,
              afterCaption: showcase.afterCaption,
            }
          : null,
      aboutTerminalCommands:
        view === 'developer'
          ? terminalCommands.map((command) => ({
              id: command.id,
              commandText: command.commandText,
              outputLines: command.outputLines,
              isShownFirst: command.isShownFirst,
            }))
          : [],
      creatorLinks:
        view === 'creator'
          ? creatorLinks.map((link) => ({
              id: link.id,
              linkType: link.linkType,
              title: link.title,
              subtitle: link.subtitle,
              linkUrl: link.linkUrl,
            }))
          : [],
      creatorPassions:
        view === 'creator'
          ? creatorPassions.map((passion) => ({
              id: passion.id,
              passionName: passion.passionName,
              description: passion.description,
              isShownFirst: passion.isShownFirst,
            }))
          : [],
    };
  };

  return {
    websiteSettings: settings
      ? {
          websiteTitle: settings.websiteTitle,
          seoDescription: settings.seoDescription,
          shareImageId: file(settings.shareImageId),
          defaultTheme: settings.defaultTheme,
          defaultView: settings.defaultView,
          contactEmail: settings.contactEmail,
          footerText: settings.footerText,
          showOpenToWorkBadge: settings.showOpenToWorkBadge,
          openToWorkBadgeText: settings.openToWorkBadgeText,
          visibleSections: settings.visibleSections,
        }
      : null,
    socialMediaLinks: socialLinks.map((link) => ({
      id: link.id,
      platformName: link.platformName,
      buttonText: link.buttonText,
      mobileButtonText: link.mobileButtonText,
      linkUrl: link.linkUrl,
    })),
    myProfile: profile
      ? {
          fullName: profile.fullName,
          greetingText: profile.greetingText,
          profilePhotoId: file(profile.profilePhotoId),
        }
      : null,
    views: Object.fromEntries(viewValues.map((view) => [view, buildView(view)])) as Record<
      View,
      PublicViewContent
    >,
    uploadedFiles,
  };
}
