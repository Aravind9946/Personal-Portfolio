import { randomUUID } from 'node:crypto';
import {
  allowedFileFormats,
  type AllowedFileFormat,
  type FileType,
  type StartUpload,
  type StartUploadResponse,
} from '@portfolio/shared';
import { and, desc, eq, ilike, isNotNull, lt, or, type SQL } from 'drizzle-orm';
import type { AnyPgColumn, PgTable } from 'drizzle-orm/pg-core';
import type { Readable } from 'node:stream';
import type { Database } from '../../db/client';
import * as t from '../../db/schema';
import { HttpError } from '../../middleware/errors';
import type { LocalStorageDriver, StorageDriver } from '../../storage/driver';
import { checkFileContent, sniffBytes } from '../../storage/sniff';

export interface MediaOptions {
  storage: StorageDriver;
  /** MEDIA_PUBLIC_BASE_URL: file URL = `${base}/${storagePath}`. */
  mediaPublicBaseUrl: string;
}

const files = t.uploadedFiles;
type FileRow = typeof files.$inferSelect;

const notFound = () => new HttpError(404, 'NOT_FOUND', 'File not found.');

/** What the admin sees for a file (the storage path stays internal). */
function toView(row: FileRow, mediaPublicBaseUrl: string) {
  return {
    id: row.id,
    fileType: row.fileType,
    fileFormat: row.fileFormat,
    originalFileName: row.originalFileName,
    fileSizeBytes: row.fileSizeBytes,
    widthPx: row.widthPx,
    heightPx: row.heightPx,
    durationSeconds: row.durationSeconds,
    altText: row.altText,
    uploadStatus: row.uploadStatus,
    url: `${mediaPublicBaseUrl}/${row.storagePath}`,
    createdAt: row.createdAt,
  };
}

/** `media/2026/12/<uuid>.jpg` */
export function storageKey(fileId: string, fileFormat: AllowedFileFormat, now = new Date()) {
  const year = now.getUTCFullYear();
  const month = String(now.getUTCMonth() + 1).padStart(2, '0');
  return `media/${year}/${month}/${fileId}.${allowedFileFormats[fileFormat].extension}`;
}

/** Step 1: record the file as "uploading" and say where to send the bytes. */
export async function startUpload(
  db: Database,
  { storage }: MediaOptions,
  input: StartUpload,
): Promise<StartUploadResponse> {
  const fileId = randomUUID();
  const key = storageKey(fileId, input.fileFormat);
  await db.insert(files).values({
    id: fileId,
    fileType: allowedFileFormats[input.fileFormat].fileType,
    storedIn: storage.storedIn,
    storagePath: key,
    originalFileName: input.originalFileName,
    fileFormat: input.fileFormat,
    fileSizeBytes: input.fileSizeBytes,
    altText: input.altText ?? '',
  });
  const target = await storage.createUploadTarget({
    fileId,
    key,
    fileFormat: input.fileFormat,
    fileSizeBytes: input.fileSizeBytes,
  });
  return { fileId, method: 'PUT', ...target };
}

async function findUploading(db: Database, id: string) {
  const [row] = await db.select().from(files).where(eq(files.id, id));
  if (!row) throw notFound();
  if (row.uploadStatus !== 'uploading') {
    throw new HttpError(409, 'UPLOAD_CLOSED', 'This upload is already finished.');
  }
  return row;
}

/** Local driver only: receives the bytes the browser PUTs (R2 receives them directly). */
export async function receiveLocalContent(
  db: Database,
  storage: LocalStorageDriver,
  id: string,
  content: Readable,
  contentType: string | undefined,
) {
  const row = await findUploading(db, id);
  if (row.storedIn !== 'local_disk') throw notFound();
  if (contentType?.split(';')[0]?.trim() !== row.fileFormat) {
    throw new HttpError(415, 'UNSUPPORTED_MEDIA_TYPE', `Send the file as ${row.fileFormat}.`);
  }
  await storage.write(row.storagePath, content, row.fileSizeBytes);
}

async function reject(db: Database, storage: StorageDriver, row: FileRow, error: HttpError) {
  await storage.delete(row.storagePath);
  await db.update(files).set({ uploadStatus: 'rejected' }).where(eq(files.id, row.id));
  return error;
}

/**
 * Step 3: check what actually arrived. The size must match what was declared and the first bytes
 * must really be the declared format; otherwise the file is deleted and the upload is rejected (422).
 */
export async function finishUpload(db: Database, options: MediaOptions, id: string) {
  const { storage } = options;
  const row = await findUploading(db, id);
  const size = await storage.getSize(row.storagePath);
  if (size === null) {
    throw new HttpError(422, 'FILE_MISSING', 'The file has not been uploaded yet.');
  }
  if (size !== row.fileSizeBytes) {
    throw await reject(
      db,
      storage,
      row,
      new HttpError(422, 'FILE_SIZE_MISMATCH', 'The uploaded file is not the declared size.'),
    );
  }
  const start = await storage.readStart(row.storagePath, Math.min(size, sniffBytes));
  const check = await checkFileContent(start, row.fileFormat as AllowedFileFormat);
  if (!check.ok) {
    throw await reject(
      db,
      storage,
      row,
      new HttpError(422, 'FILE_TYPE_MISMATCH', `The file is not a real ${row.fileFormat} file.`),
    );
  }
  const [ready] = await db
    .update(files)
    .set({ uploadStatus: 'ready', widthPx: check.widthPx, heightPx: check.heightPx })
    .where(eq(files.id, id))
    .returning();
  return toView(ready!, options.mediaPublicBaseUrl);
}

/** Cursor = the last item's created time and id. */
function encodeCursor(createdAt: Date, id: string) {
  return Buffer.from(`${createdAt.toISOString()}|${id}`).toString('base64url');
}

function decodeCursor(cursor: string) {
  const [time, id] = Buffer.from(cursor, 'base64url').toString('utf8').split('|');
  const createdAt = new Date(time ?? '');
  if (!id || Number.isNaN(createdAt.getTime()) || !/^[0-9a-f-]{36}$/.test(id)) {
    throw new HttpError(400, 'VALIDATION_FAILED', 'Invalid cursor.', {
      'query.cursor': ['Invalid cursor.'],
    });
  }
  return { createdAt, id };
}

/** `%`, `_` and `\` are wildcards in LIKE: search for them literally. */
const escapeLike = (text: string) => text.replace(/[\\%_]/g, (match) => `\\${match}`);

/** The media library: ready files, newest first, `limit` per page (default 30, max 50). */
export async function listFiles(
  db: Database,
  { mediaPublicBaseUrl }: MediaOptions,
  options: { fileType?: FileType; search?: string; cursor?: string; limit?: number },
) {
  const limit = options.limit ?? 30;
  const conditions: (SQL | undefined)[] = [eq(files.uploadStatus, 'ready')];
  if (options.fileType) conditions.push(eq(files.fileType, options.fileType));
  if (options.search) {
    const pattern = `%${escapeLike(options.search)}%`;
    conditions.push(or(ilike(files.originalFileName, pattern), ilike(files.altText, pattern)));
  }
  if (options.cursor) {
    const after = decodeCursor(options.cursor);
    conditions.push(
      or(
        lt(files.createdAt, after.createdAt),
        and(eq(files.createdAt, after.createdAt), lt(files.id, after.id)),
      ),
    );
  }
  const rows = await db
    .select()
    .from(files)
    .where(and(...conditions))
    .orderBy(desc(files.createdAt), desc(files.id))
    .limit(limit + 1);
  const items = rows.slice(0, limit);
  const last = items.at(-1);
  return {
    items: items.map((row) => toView(row, mediaPublicBaseUrl)),
    nextCursor: rows.length > limit && last ? encodeCursor(last.createdAt, last.id) : null,
  };
}

export async function getFile(db: Database, { mediaPublicBaseUrl }: MediaOptions, id: string) {
  const [row] = await db.select().from(files).where(eq(files.id, id));
  if (!row) throw notFound();
  return toView(row, mediaPublicBaseUrl);
}

export async function setAltText(
  db: Database,
  { mediaPublicBaseUrl }: MediaOptions,
  id: string,
  altText: string,
) {
  const [row] = await db.update(files).set({ altText }).where(eq(files.id, id)).returning();
  if (!row) throw notFound();
  return toView(row, mediaPublicBaseUrl);
}

/** Every column that points at a file, with how to describe the place to the admin. */
const fileLinks: {
  table: PgTable;
  column: AnyPgColumn;
  describe: (row: Record<string, unknown>) => string;
  label?: AnyPgColumn;
}[] = [
  {
    table: t.websiteSettings,
    column: t.websiteSettings.shareImageId,
    describe: () => 'Website settings: share image',
  },
  { table: t.myProfile, column: t.myProfile.profilePhotoId, describe: () => 'My profile: photo' },
  {
    table: t.heroSection,
    column: t.heroSection.shareImageId,
    label: t.heroSection.view,
    describe: (row) => `Hero (${String(row.label)}): share image`,
  },
  {
    table: t.devProjects,
    column: t.devProjects.coverImageId,
    label: t.devProjects.projectTitle,
    describe: (row) => `Project "${String(row.label)}": cover image`,
  },
  ...(['videoFileId', 'thumbnailImageId', 'audioFileId'] as const).map((key) => ({
    table: t.creativeWorks,
    column: t.creativeWorks[key],
    label: t.creativeWorks.title,
    describe: (row: Record<string, unknown>) =>
      `Creative work "${String(row.label)}": ${{ videoFileId: 'video', thumbnailImageId: 'thumbnail', audioFileId: 'audio' }[key]}`,
  })),
  ...(['beforeImageId', 'afterImageId'] as const).map((key) => ({
    table: t.beforeAfterShowcase,
    column: t.beforeAfterShowcase[key],
    describe: () => `Before/after showcase: ${key === 'beforeImageId' ? 'before' : 'after'} image`,
  })),
];

/** Where on the website a file is used (empty when it is free to delete). */
export async function findFileUsage(db: Database, id: string): Promise<string[]> {
  const places = await Promise.all(
    fileLinks.map(async ({ table, column, label, describe }) => {
      const rows = await db
        .select({ label: label ?? column })
        .from(table)
        .where(and(isNotNull(column), eq(column, id)));
      return rows.map((row) => describe(row));
    }),
  );
  return places.flat();
}

/** Deletes a file unless the website still uses it (409 with the list of places). */
export async function deleteFile(db: Database, { storage }: MediaOptions, id: string) {
  const usedIn = await findFileUsage(db, id);
  if (usedIn.length > 0) {
    throw new HttpError(409, 'FILE_IN_USE', 'This file is used on the website.', { usedIn });
  }
  const [row] = await db.delete(files).where(eq(files.id, id)).returning();
  if (!row) throw notFound();
  await storage.delete(row.storagePath);
}
