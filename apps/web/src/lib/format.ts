import type { PublicViewContent, View } from '@portfolio/shared';

export type WorkExperience = PublicViewContent['workExperience'][number];

/** `2023-03-01` → `Mar 2023`. */
export function formatMonthYear(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  return date.toLocaleDateString('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' });
}

/** `Mar 2023 — Present`, `Mar 2021 — Jan 2023`, or empty when no start date is set. */
export function dateRange(entry: Pick<WorkExperience, 'startDate' | 'endDate' | 'isCurrentJob'>) {
  if (!entry.startDate) return '';
  const end = entry.isCurrentJob ? 'Present' : entry.endDate ? formatMonthYear(entry.endDate) : '';
  return end ? `${formatMonthYear(entry.startDate)} — ${end}` : formatMonthYear(entry.startDate);
}

/** The meta line under an experience title: note · extra info · dates (DESIGN.md §3.4). */
export function experienceMeta(entry: WorkExperience): string {
  return [entry.companyNote, entry.extraInfo, dateRange(entry)].filter(Boolean).join(' · ');
}

/** `Software Developer · RealSoft`, or just the job title when there is no company. */
export function experienceTitle(entry: WorkExperience): string {
  return [entry.jobTitle, entry.companyName].filter(Boolean).join(' · ');
}

/**
 * Splits the hero headline into plain and gradient parts (DESIGN.md §3.2): on the Developer side the
 * last two words take the accent gradient ("I build" + "with code."); on the Creator side the whole line.
 */
export function splitHeadline(view: View, headline: string): { plain: string; accent: string } {
  const text = headline.trim();
  if (view === 'creator') return { plain: '', accent: text };
  const words = text.split(/\s+/);
  if (words.length <= 2) return { plain: '', accent: text };
  return { plain: words.slice(0, -2).join(' '), accent: words.slice(-2).join(' ') };
}

/** Headings keep the line breaks typed in the Studio. */
export const headingLines = (text: string) => text.split('\n').filter((line) => line.trim());
