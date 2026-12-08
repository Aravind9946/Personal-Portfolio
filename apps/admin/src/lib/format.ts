import { yearsBetween } from '@portfolio/shared';
import type { WorkExperience } from './types';

const dayStart = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());

/** "Last published" stat: Today · Yesterday · 5 Dec · Never (DESIGN.md §4.3 shows "Today"). */
export function formatPublishedAt(iso: string | null, now = new Date()): string {
  if (!iso) return 'Never';
  const date = new Date(iso);
  const days = Math.round((dayStart(now).getTime() - dayStart(date).getTime()) / 86_400_000);
  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  return date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    ...(date.getFullYear() !== now.getFullYear() && { year: 'numeric' }),
  });
}

/** Experience table PERIOD: "2.8 yrs" from the dates, or "Ongoing" for a current job without one. */
export function formatPeriod(job: WorkExperience, now = new Date()): string {
  if (!job.startDate) return job.isCurrentJob ? 'Ongoing' : '—';
  const until = job.isCurrentJob || !job.endDate ? now : new Date(`${job.endDate}T00:00:00Z`);
  return `${yearsBetween([job.startDate], until)} yrs`;
}

/** Experience table COMPANY: "RealSoft (formerly Coral Business Solution)" or just the note. */
export function formatCompany(job: WorkExperience): string {
  const note = job.companyNote.trim();
  if (!job.companyName) return note;
  if (!note) return job.companyName;
  return `${job.companyName} (${note.charAt(0).toLowerCase()}${note.slice(1)})`;
}

/** 2048 → "2 KB", 5_400_000 → "5.1 MB". */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const units = ['KB', 'MB', 'GB'];
  let value = bytes / 1024;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value >= 10 || Number.isInteger(value) ? Math.round(value) : value.toFixed(1)} ${units[unit]}`;
}

/** Inbox date: "14:05" today, "5 Dec" this year, "5 Dec 2025" before. */
export function formatReceivedAt(iso: string, now = new Date()): string {
  const date = new Date(iso);
  if (dayStart(date).getTime() === dayStart(now).getTime()) {
    return date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  }
  return date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    ...(date.getFullYear() !== now.getFullYear() && { year: 'numeric' }),
  });
}

/** Drawer date: "5 Dec 2026, 14:05". */
export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
