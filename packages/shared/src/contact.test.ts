import { describe, expect, it } from 'vitest';
import { contactFormSchema } from './contact';

const valid = {
  senderName: '  Priya ',
  senderEmail: ' priya@example.com ',
  reasonForContact: 'job_opportunity',
  interestedIn: 'developer',
  messageText: 'We have a Node.js role you might like.',
};

describe('contactFormSchema', () => {
  it('accepts a valid message, trims text and defaults the honeypot to empty', () => {
    expect(contactFormSchema.parse(valid)).toEqual({
      ...valid,
      senderName: 'Priya',
      senderEmail: 'priya@example.com',
      website: '',
    });
  });

  it('drops unknown fields', () => {
    expect(contactFormSchema.parse({ ...valid, readStatus: 'read' })).not.toHaveProperty(
      'readStatus',
    );
  });

  it.each([
    ['senderName', ''],
    ['senderName', 'x'.repeat(81)],
    ['senderEmail', 'not-an-email'],
    ['reasonForContact', 'spam'],
    ['interestedIn', 'both'],
    ['messageText', 'too short'],
    ['messageText', 'x'.repeat(4001)],
  ])('rejects %s = %j', (field, value) => {
    const result = contactFormSchema.safeParse({ ...valid, [field]: value });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path).toEqual([field]);
  });
});
