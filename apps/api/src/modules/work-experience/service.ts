import type { View, workExperienceInputSchema } from '@portfolio/shared';
import { asc, eq, inArray } from 'drizzle-orm';
import type { z } from 'zod';
import type { Database } from '../../db/client';
import { workExperience, workExperienceHighlights } from '../../db/schema';
import { createRow, getRow, listRows, updateRow } from '../ordered-list/service';

export const workExperienceResource = { table: workExperience, label: 'Experience entry' };

export type WorkExperienceInput = z.output<typeof workExperienceInputSchema>;
type Highlights = NonNullable<WorkExperienceInput['highlights']>;

async function highlightsFor(db: Database, jobIds: string[]) {
  if (jobIds.length === 0) return [];
  return db
    .select()
    .from(workExperienceHighlights)
    .where(inArray(workExperienceHighlights.workExperienceId, jobIds))
    .orderBy(asc(workExperienceHighlights.displayOrder));
}

const withHighlights = (
  job: Record<string, unknown>,
  highlights: Awaited<ReturnType<typeof highlightsFor>>,
) => ({
  ...job,
  highlights: highlights
    .filter((highlight) => highlight.workExperienceId === job.id)
    .map(({ id, title, description }) => ({ id, title, description })),
});

export async function listWorkExperience(db: Database, view?: View) {
  const jobs = await listRows(db, workExperienceResource, view);
  const highlights = await highlightsFor(
    db,
    jobs.map((job) => String(job.id)),
  );
  return jobs.map((job) => withHighlights(job, highlights));
}

export async function getWorkExperience(db: Database, id: string) {
  const job = await getRow(db, workExperienceResource, id);
  return withHighlights(job, await highlightsFor(db, [id]));
}

/** Replaces a job's highlights with the given list, in order. */
async function replaceHighlights(db: Database, jobId: string, highlights: Highlights) {
  await db.transaction(async (tx) => {
    await tx
      .delete(workExperienceHighlights)
      .where(eq(workExperienceHighlights.workExperienceId, jobId));
    if (highlights.length > 0) {
      await tx.insert(workExperienceHighlights).values(
        highlights.map((highlight, displayOrder) => ({
          ...highlight,
          workExperienceId: jobId,
          displayOrder,
        })),
      );
    }
  });
}

export async function createWorkExperience(db: Database, input: WorkExperienceInput) {
  const { highlights = [], ...fields } = input;
  const job = await createRow(db, workExperienceResource, fields);
  await replaceHighlights(db, String(job.id), highlights);
  return getWorkExperience(db, String(job.id));
}

/** Updates the fields sent; `highlights`, when sent, replaces the whole list. */
export async function updateWorkExperience(
  db: Database,
  id: string,
  input: Partial<WorkExperienceInput>,
) {
  const { highlights, ...fields } = input;
  if (Object.keys(fields).length > 0) {
    await updateRow(db, workExperienceResource, id, fields);
  } else {
    await getRow(db, workExperienceResource, id); // 404 if missing
  }
  if (highlights) await replaceHighlights(db, id, highlights);
  return getWorkExperience(db, id);
}
