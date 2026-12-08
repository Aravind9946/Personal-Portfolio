import { type WorkType, workTypeValues } from '@portfolio/shared';

/** The card badges of "Selected work" (DESIGN.md §3.5). */
export const workTypeLabels: Record<WorkType, string> = {
  ad: 'Ad',
  reel: 'Reel',
  short_film: 'Short film',
  ai_film: 'AI film',
  song: 'Song',
};

export const workTypeOptions = workTypeValues.map((value) => ({
  value,
  label: workTypeLabels[value],
}));
