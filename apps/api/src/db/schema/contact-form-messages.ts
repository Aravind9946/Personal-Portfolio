import { index, pgTable, text, timestamp } from 'drizzle-orm/pg-core';
import { standardColumns } from './columns';
import { readStatus, reasonForContact, viewType } from './enums';

/** Messages from the Contact form (admin "Messages"). */
export const contactFormMessages = pgTable(
  'contact_form_messages',
  {
    ...standardColumns,
    senderName: text('sender_name').notNull(),
    senderEmail: text('sender_email').notNull(),
    reasonForContact: reasonForContact('reason_for_contact').notNull(),
    /** "Development / Tech" (developer) or "Creative / Media" (creator). */
    interestedIn: viewType('interested_in').notNull(),
    messageText: text('message_text').notNull(),
    readStatus: readStatus('read_status').notNull().default('new'),
    /** Salted hash of the sender's IP, for spam limits. The real IP is never stored. */
    senderIpHash: text('sender_ip_hash'),
    /** Browser user-agent. */
    senderBrowser: text('sender_browser'),
    receivedAt: timestamp('received_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('contact_form_messages_received').on(table.receivedAt),
    index('contact_form_messages_status').on(table.readStatus),
  ],
);
