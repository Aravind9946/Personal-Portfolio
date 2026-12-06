import type { View } from '@portfolio/shared';
import type { heroSectionInputSchema } from '@portfolio/shared';
import { asc, eq } from 'drizzle-orm';
import type { z } from 'zod';
import type { Database } from '../../db/client';
import { heroNumbers, heroRotatingWords, heroSection } from '../../db/schema';

export type HeroSectionInput = z.output<typeof heroSectionInputSchema>;

/** The hero for one view, with its rotating words and numbers (null before it exists). */
export async function getHeroSection(db: Database, view: View) {
  const [hero] = await db.select().from(heroSection).where(eq(heroSection.view, view));
  if (!hero) return null;
  const [words, numbers] = await Promise.all([
    db
      .select()
      .from(heroRotatingWords)
      .where(eq(heroRotatingWords.view, view))
      .orderBy(asc(heroRotatingWords.displayOrder)),
    db
      .select()
      .from(heroNumbers)
      .where(eq(heroNumbers.view, view))
      .orderBy(asc(heroNumbers.displayOrder)),
  ]);
  return {
    ...hero,
    rotatingWords: words.map((word) => word.wordText),
    heroNumbers: numbers.map(({ numberValue, numberSuffix, labelText, autoCalculateFrom }) => ({
      numberValue,
      numberSuffix,
      labelText,
      autoCalculateFrom,
    })),
  };
}

/** Saves the hero; the word and number lists are replaced as a whole, in the order given. */
export async function saveHeroSection(db: Database, view: View, input: HeroSectionInput) {
  const { rotatingWords, heroNumbers: numbers, ...fields } = input;
  await db.transaction(async (tx) => {
    await tx
      .insert(heroSection)
      .values({ view, ...fields })
      .onConflictDoUpdate({ target: heroSection.view, set: fields });

    await tx.delete(heroRotatingWords).where(eq(heroRotatingWords.view, view));
    if (rotatingWords.length > 0) {
      await tx
        .insert(heroRotatingWords)
        .values(rotatingWords.map((wordText, displayOrder) => ({ view, wordText, displayOrder })));
    }

    await tx.delete(heroNumbers).where(eq(heroNumbers.view, view));
    if (numbers.length > 0) {
      await tx
        .insert(heroNumbers)
        .values(numbers.map((number, displayOrder) => ({ ...number, view, displayOrder })));
    }
  });
  return getHeroSection(db, view);
}
