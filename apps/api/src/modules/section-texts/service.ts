import type { SectionName, sectionTextInputSchema, View } from '@portfolio/shared';
import { and, asc, eq } from 'drizzle-orm';
import type { z } from 'zod';
import type { Database } from '../../db/client';
import { sectionTexts } from '../../db/schema';

export type SectionTextInput = z.output<typeof sectionTextInputSchema>;

export async function listSectionTexts(db: Database, view?: View) {
  return db
    .select()
    .from(sectionTexts)
    .where(view ? eq(sectionTexts.view, view) : undefined)
    .orderBy(asc(sectionTexts.view), asc(sectionTexts.sectionName));
}

/** Creates or replaces the text of one section on one side of the site. */
export async function saveSectionText(
  db: Database,
  view: View,
  sectionName: SectionName,
  input: SectionTextInput,
) {
  const values = { ...input, extraDetails: input.extraDetails ?? {} };
  await db
    .insert(sectionTexts)
    .values({ view, sectionName, ...values })
    .onConflictDoUpdate({ target: [sectionTexts.view, sectionTexts.sectionName], set: values });
  const [row] = await db
    .select()
    .from(sectionTexts)
    .where(and(eq(sectionTexts.view, view), eq(sectionTexts.sectionName, sectionName)));
  return row;
}
