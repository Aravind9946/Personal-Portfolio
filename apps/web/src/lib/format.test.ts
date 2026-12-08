import { describe, expect, it } from 'vitest';
import { fixtureContent } from './content';
import { dateRange, experienceMeta, experienceTitle, headingLines, splitHeadline } from './format';

const [job, builder] = fixtureContent().views.developer.workExperience;

describe('experience lines', () => {
  it('joins the title and company, and the meta parts that are filled in', () => {
    expect(experienceTitle(job!)).toBe('Software Developer · RealSoft');
    expect(experienceTitle(builder!)).toBe('Independent builder');
    expect(experienceMeta(job!)).toBe('Formerly Coral Business Solution · ERP software');
    expect(experienceMeta({ ...job!, startDate: '2023-03-01' })).toBe(
      'Formerly Coral Business Solution · ERP software · Mar 2023 — Present',
    );
  });

  it('writes date ranges', () => {
    const base = { startDate: '2021-06-01', endDate: '2023-01-01', isCurrentJob: false };
    expect(dateRange(base)).toBe('Jun 2021 — Jan 2023');
    expect(dateRange({ ...base, isCurrentJob: true })).toBe('Jun 2021 — Present');
    expect(dateRange({ ...base, endDate: null })).toBe('Jun 2021');
    expect(dateRange({ ...base, startDate: null })).toBe('');
  });
});

describe('splitHeadline', () => {
  it('puts the last two words in the gradient on the Developer side', () => {
    expect(splitHeadline('developer', 'I build with code.')).toEqual({
      plain: 'I build',
      accent: 'with code.',
    });
    expect(splitHeadline('developer', 'Hello there')).toEqual({ plain: '', accent: 'Hello there' });
  });

  it('puts the whole line in the gradient on the Creator side', () => {
    expect(splitHeadline('creator', 'I tell stories.')).toEqual({
      plain: '',
      accent: 'I tell stories.',
    });
  });
});

describe('headingLines', () => {
  it('keeps typed line breaks and drops empty lines', () => {
    expect(headingLines('Code or camera,\nlet’s make it\n\ntogether.')).toEqual([
      'Code or camera,',
      'let’s make it',
      'together.',
    ]);
  });
});
