import type { socialMediaLinksInputSchema } from '@portfolio/shared';
import { asc } from 'drizzle-orm';
import type { z } from 'zod';
import type { Database } from '../../db/client';
import { socialMediaLinks } from '../../db/schema';

export type SocialMediaLinksInput = z.output<typeof socialMediaLinksInputSchema>;

export async function listSocialMediaLinks(db: Database) {
  return db.select().from(socialMediaLinks).orderBy(asc(socialMediaLinks.displayOrder));
}

/** The Contact buttons are edited as one list: this replaces them all, in the order given. */
export async function replaceSocialMediaLinks(db: Database, { links }: SocialMediaLinksInput) {
  await db.transaction(async (tx) => {
    await tx.delete(socialMediaLinks);
    if (links.length > 0) {
      await tx
        .insert(socialMediaLinks)
        .values(links.map((link, displayOrder) => ({ ...link, displayOrder })));
    }
  });
  return listSocialMediaLinks(db);
}
