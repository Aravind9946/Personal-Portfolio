import { viewValues } from '@portfolio/shared';
import { sql } from 'drizzle-orm';
import type { Database } from './client';
import * as schema from './schema';
import * as seed from './seed-data';

/**
 * Content tables the seed fills. Messages (`contact_form_messages`) and the media library
 * (`uploaded_files`) are never touched by seeding.
 */
const contentTables = [
  'website_settings',
  'social_media_links',
  'my_profile',
  'hero_section',
  'hero_rotating_words',
  'hero_numbers',
  'section_texts',
  'about_terminal_commands',
  'creator_links',
  'creator_passions',
  'work_experience',
  'work_experience_highlights',
  'skill_groups',
  'skills',
  'dev_projects',
  'creative_works',
  'before_after_showcase',
] as const;

const ordered = <T extends object>(rows: T[]) =>
  rows.map((row, index) => ({ ...row, displayOrder: index }));

export async function hasContent(db: Database): Promise<boolean> {
  const rows = await db.select({ id: schema.websiteSettings.id }).from(schema.websiteSettings);
  return rows.length > 0;
}

/**
 * Replaces all website content with the design copy, in one transaction.
 * Callers decide whether replacing existing content is allowed (see scripts/seed.ts).
 */
export async function seedDatabase(db: Database): Promise<void> {
  await db.transaction(async (tx) => {
    await tx.execute(
      sql.raw(
        `TRUNCATE TABLE ${contentTables.map((name) => `"${name}"`).join(', ')} RESTART IDENTITY`,
      ),
    );

    await tx.insert(schema.websiteSettings).values(seed.websiteSettingsSeed);
    await tx.insert(schema.socialMediaLinks).values(ordered(seed.socialMediaLinksSeed));
    await tx.insert(schema.myProfile).values(seed.myProfileSeed);
    await tx.insert(schema.heroSection).values(seed.heroSectionSeed);
    await tx.insert(schema.sectionTexts).values(seed.sectionTextsSeed);
    await tx.insert(schema.aboutTerminalCommands).values(ordered(seed.aboutTerminalCommandsSeed));
    await tx.insert(schema.creatorLinks).values(ordered(seed.creatorLinksSeed));
    await tx.insert(schema.creatorPassions).values(ordered(seed.creatorPassionsSeed));
    await tx.insert(schema.creativeWorks).values(ordered(seed.creativeWorksSeed));
    await tx.insert(schema.beforeAfterShowcase).values(seed.beforeAfterShowcaseSeed);

    for (const view of viewValues) {
      await tx
        .insert(schema.heroRotatingWords)
        .values(ordered(seed.heroRotatingWordsSeed[view].map((wordText) => ({ view, wordText }))));

      await tx
        .insert(schema.heroNumbers)
        .values(ordered(seed.heroNumbersSeed[view].map((number) => ({ ...number, view }))));

      for (const [index, { highlights = [], ...job }] of seed.workExperienceSeed[view].entries()) {
        const [inserted] = await tx
          .insert(schema.workExperience)
          .values({ ...job, view, displayOrder: index })
          .returning({ id: schema.workExperience.id });
        if (inserted && highlights.length > 0) {
          await tx
            .insert(schema.workExperienceHighlights)
            .values(ordered(highlights.map((h) => ({ ...h, workExperienceId: inserted.id }))));
        }
      }

      const groups = await tx
        .insert(schema.skillGroups)
        .values(ordered(seed.skillGroupsSeed[view].map((group) => ({ ...group, view }))))
        .returning({ id: schema.skillGroups.id, groupName: schema.skillGroups.groupName });
      const groupIdByName = new Map(groups.map((group) => [group.groupName, group.id]));

      await tx.insert(schema.skills).values(
        ordered(
          seed.skillsSeed[view].map(({ groupName, ...skill }) => {
            const skillGroupId = groupName === undefined ? null : groupIdByName.get(groupName);
            if (skillGroupId === undefined) {
              throw new Error(`Seed data: unknown skill group "${groupName}"`);
            }
            return { ...skill, view, skillGroupId };
          }),
        ),
      );
    }
  });
}
