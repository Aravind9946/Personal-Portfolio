import { describe, expect, it } from 'vitest';
import { formatCompany, formatPeriod, formatPublishedAt } from './format';
import type { WorkExperience } from './types';

const job = (change: Partial<WorkExperience>): WorkExperience => ({
  id: 'x',
  view: 'developer',
  jobTitle: 'Developer',
  companyName: '',
  companyNote: '',
  startDate: null,
  endDate: null,
  isCurrentJob: false,
  publishStatus: 'live',
  ...change,
});

describe('formatPublishedAt', () => {
  const now = new Date(2026, 11, 7, 20, 0);
  it('says Today, Yesterday, a date or Never', () => {
    expect(formatPublishedAt(new Date(2026, 11, 7, 9, 0).toISOString(), now)).toBe('Today');
    expect(formatPublishedAt(new Date(2026, 11, 6, 23, 0).toISOString(), now)).toBe('Yesterday');
    expect(formatPublishedAt(new Date(2026, 11, 1, 12, 0).toISOString(), now)).toBe('1 Dec');
    expect(formatPublishedAt(new Date(2025, 4, 3, 12, 0).toISOString(), now)).toBe('3 May 2025');
    expect(formatPublishedAt(null, now)).toBe('Never');
  });
});

describe('formatPeriod', () => {
  const now = new Date('2026-12-07T00:00:00Z');
  it('counts years from the start date', () => {
    expect(formatPeriod(job({ startDate: '2024-02-01', isCurrentJob: true }), now)).toBe('2.8 yrs');
    expect(formatPeriod(job({ startDate: '2020-01-01', endDate: '2022-07-01' }), now)).toBe(
      '2.4 yrs',
    );
  });
  it('says Ongoing for a current job without dates', () => {
    expect(formatPeriod(job({ isCurrentJob: true }), now)).toBe('Ongoing');
    expect(formatPeriod(job({}), now)).toBe('—');
  });
});

describe('formatCompany', () => {
  it('joins the name and note like the design', () => {
    expect(
      formatCompany(
        job({ companyName: 'RealSoft', companyNote: 'Formerly Coral Business Solution' }),
      ),
    ).toBe('RealSoft (formerly Coral Business Solution)');
    expect(formatCompany(job({ companyNote: 'Node.js & AI projects' }))).toBe(
      'Node.js & AI projects',
    );
    expect(formatCompany(job({ companyName: 'Acme' }))).toBe('Acme');
  });
});
