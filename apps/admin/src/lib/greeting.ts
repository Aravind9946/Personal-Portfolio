/** "Good morning / afternoon / evening" for the Overview subtitle (DESIGN.md §4.3). */
export function timeOfDayGreeting(now = new Date()): string {
  const hour = now.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}
