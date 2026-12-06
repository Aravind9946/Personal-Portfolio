import type { ReadStatus } from '@portfolio/shared';
import { and, desc, eq, lt, or, type SQL } from 'drizzle-orm';
import type { Database } from '../../db/client';
import { contactFormMessages } from '../../db/schema';
import { HttpError } from '../../middleware/errors';

/** The fields the admin sees: everything except the IP hash, which is only for spam limits. */
const visibleColumns = {
  id: contactFormMessages.id,
  senderName: contactFormMessages.senderName,
  senderEmail: contactFormMessages.senderEmail,
  reasonForContact: contactFormMessages.reasonForContact,
  interestedIn: contactFormMessages.interestedIn,
  messageText: contactFormMessages.messageText,
  readStatus: contactFormMessages.readStatus,
  senderBrowser: contactFormMessages.senderBrowser,
  receivedAt: contactFormMessages.receivedAt,
};

/** Cursor = the last item's received time and id, so pages stay stable while new mail arrives. */
export function encodeCursor(receivedAt: Date, id: string): string {
  return Buffer.from(`${receivedAt.toISOString()}|${id}`).toString('base64url');
}

export function decodeCursor(cursor: string): { receivedAt: Date; id: string } {
  const [time, id] = Buffer.from(cursor, 'base64url').toString('utf8').split('|');
  const receivedAt = new Date(time ?? '');
  if (!id || Number.isNaN(receivedAt.getTime()) || !/^[0-9a-f-]{36}$/.test(id)) {
    throw new HttpError(400, 'VALIDATION_FAILED', 'Invalid cursor.', {
      'query.cursor': ['Invalid cursor.'],
    });
  }
  return { receivedAt, id };
}

/** Newest first, `limit` per page (default 20, max 50). */
export async function listMessages(
  db: Database,
  options: { readStatus?: ReadStatus; cursor?: string; limit?: number },
) {
  const limit = options.limit ?? 20;
  const conditions: SQL[] = [];
  if (options.readStatus) conditions.push(eq(contactFormMessages.readStatus, options.readStatus));
  if (options.cursor) {
    const after = decodeCursor(options.cursor);
    const older = or(
      lt(contactFormMessages.receivedAt, after.receivedAt),
      and(
        eq(contactFormMessages.receivedAt, after.receivedAt),
        lt(contactFormMessages.id, after.id),
      ),
    );
    if (older) conditions.push(older);
  }

  const rows = await db
    .select(visibleColumns)
    .from(contactFormMessages)
    .where(and(...conditions))
    .orderBy(desc(contactFormMessages.receivedAt), desc(contactFormMessages.id))
    .limit(limit + 1);

  const items = rows.slice(0, limit);
  const last = items.at(-1);
  return {
    items,
    nextCursor: rows.length > limit && last ? encodeCursor(last.receivedAt, last.id) : null,
  };
}

const notFound = () => new HttpError(404, 'NOT_FOUND', 'Message not found.');

export async function getMessage(db: Database, id: string) {
  const [row] = await db
    .select(visibleColumns)
    .from(contactFormMessages)
    .where(eq(contactFormMessages.id, id));
  if (!row) throw notFound();
  return row;
}

export async function setMessageReadStatus(db: Database, id: string, readStatus: ReadStatus) {
  const [row] = await db
    .update(contactFormMessages)
    .set({ readStatus })
    .where(eq(contactFormMessages.id, id))
    .returning(visibleColumns);
  if (!row) throw notFound();
  return row;
}

export async function deleteMessage(db: Database, id: string) {
  const deleted = await db
    .delete(contactFormMessages)
    .where(eq(contactFormMessages.id, id))
    .returning({ id: contactFormMessages.id });
  if (deleted.length === 0) throw notFound();
}
