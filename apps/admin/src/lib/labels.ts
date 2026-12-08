import type { ReadStatus, ReasonForContact, View } from '@portfolio/shared';

/** The contact form's chip labels (DESIGN.md §3.7). */
export const reasonLabels: Record<ReasonForContact, string> = {
  job_opportunity: 'Job opportunity',
  freelance_project: 'Freelance project',
  collaboration: 'Collaboration',
  just_saying_hi: 'Just saying hi',
};

/** "2 · Which side of me?" (DESIGN.md §3.7). */
export const sideLabels: Record<View, string> = {
  developer: 'Development / Tech',
  creator: 'Creative / Media',
};

/** Message status (DESIGN.md §4.4: new / read / archived). */
export const readStatusLabels: Record<ReadStatus, string> = {
  new: 'New',
  read: 'Read',
  archived: 'Archived',
};
