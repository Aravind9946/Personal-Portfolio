import type { ReasonForContact, View } from '@portfolio/shared';

/** Contact form chips (DESIGN.md §3.7); same wording as the Studio's Messages page. */
export const reasonLabels: Record<ReasonForContact, string> = {
  job_opportunity: 'Job opportunity',
  freelance_project: 'Freelance project',
  collaboration: 'Collaboration',
  just_saying_hi: 'Just saying hi',
};

export const sideLabels: Record<View, string> = {
  developer: 'Development / Tech',
  creator: 'Creative / Media',
};
