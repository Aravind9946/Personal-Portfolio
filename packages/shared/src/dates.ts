/**
 * Years since the earliest of `startDates` (ISO `YYYY-MM-DD`), one decimal, rounded down:
 * "2.8" for 2 years 10 months. Null when there are no dates.
 */
export function yearsBetween(startDates: string[], until: Date): string | null {
  const earliest = startDates.map((date) => new Date(`${date}T00:00:00Z`).getTime()).sort()[0];
  if (earliest === undefined) return null;
  const years = (until.getTime() - earliest) / (365.25 * 24 * 60 * 60 * 1000);
  return String(Math.max(0, Math.floor(years * 10) / 10));
}
