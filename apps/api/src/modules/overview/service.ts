import type { OverviewResponse } from '@portfolio/shared';
import { eq } from 'drizzle-orm';
import type { Database } from '../../db/client';
import { contactFormMessages, skills, uploadedFiles } from '../../db/schema';
import { getLastPublishedAt } from '../publish/service';

/** The four stat cards on the admin Overview (DESIGN.md §4.3). */
export async function getOverview(db: Database): Promise<OverviewResponse> {
  const [numberOfSkills, numberOfFiles, newMessages, lastPublishedAt] = await Promise.all([
    db.$count(skills),
    db.$count(uploadedFiles, eq(uploadedFiles.uploadStatus, 'ready')),
    db.$count(contactFormMessages, eq(contactFormMessages.readStatus, 'new')),
    getLastPublishedAt(db),
  ]);
  return { numberOfSkills, numberOfFiles, newMessages, lastPublishedAt };
}
