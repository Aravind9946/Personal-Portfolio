import type { OverviewResponse } from '@portfolio/shared';
import { eq } from 'drizzle-orm';
import type { Database } from '../../db/client';
import { contactFormMessages, skills, uploadedFiles } from '../../db/schema';

/** The four stat cards on the admin Overview (DESIGN.md §4.3). */
export async function getOverview(db: Database): Promise<OverviewResponse> {
  const [numberOfSkills, numberOfFiles, newMessages] = await Promise.all([
    db.$count(skills),
    db.$count(uploadedFiles, eq(uploadedFiles.uploadStatus, 'ready')),
    db.$count(contactFormMessages, eq(contactFormMessages.readStatus, 'new')),
  ]);
  return { numberOfSkills, numberOfFiles, newMessages, lastPublishedAt: null };
}
