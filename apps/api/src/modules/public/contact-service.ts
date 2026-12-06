import { createHmac } from 'node:crypto';
import type { ContactForm } from '@portfolio/shared';
import type { Database } from '../../db/client';
import { contactFormMessages } from '../../db/schema';

export interface SenderDetails {
  ip: string | undefined;
  userAgent: string | undefined;
}

/**
 * Keyed hash of an IP address (HMAC-SHA256). Lets us spot repeat senders without ever storing
 * the real IP (docs/PLAN.md §10). The key is IP_HASH_SALT, or the auth secret if that isn't set.
 */
export function hashIp(ip: string | undefined, key: string): string | null {
  if (!ip) return null;
  return createHmac('sha256', key).update(`contact-ip:${ip}`).digest('hex');
}

/**
 * Saves a contact message. A filled-in honeypot (`website`) means a bot: nothing is stored,
 * but the caller replies exactly as for a real message so the bot learns nothing.
 */
export async function saveContactMessage(
  db: Database,
  form: ContactForm,
  sender: SenderDetails,
  ipHashKey: string,
): Promise<'saved' | 'ignored_as_spam'> {
  if (form.website !== '') return 'ignored_as_spam';

  await db.insert(contactFormMessages).values({
    senderName: form.senderName,
    senderEmail: form.senderEmail,
    reasonForContact: form.reasonForContact,
    interestedIn: form.interestedIn,
    messageText: form.messageText,
    senderIpHash: hashIp(sender.ip, ipHashKey),
    senderBrowser: sender.userAgent?.slice(0, 300) ?? null,
  });
  return 'saved';
}
