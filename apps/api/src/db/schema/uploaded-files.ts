import { sql } from 'drizzle-orm';
import { bigint, check, integer, numeric, pgTable, text } from 'drizzle-orm/pg-core';
import { plainText, standardColumns } from './columns';
import { fileType, storedIn, uploadStatus } from './enums';

/** The media library. Other tables point here with `*_image_id` / `*_file_id` (on delete set null). */
export const uploadedFiles = pgTable(
  'uploaded_files',
  {
    ...standardColumns,
    fileType: fileType('file_type').notNull(),
    storedIn: storedIn('stored_in').notNull(),
    /** Path/key inside the storage, e.g. `media/2026/12/<uuid>.jpg`. */
    storagePath: text('storage_path').notNull().unique(),
    originalFileName: text('original_file_name').notNull(),
    /** MIME type, e.g. `image/jpeg`. */
    fileFormat: text('file_format').notNull(),
    fileSizeBytes: bigint('file_size_bytes', { mode: 'number' }).notNull(),
    widthPx: integer('width_px'),
    heightPx: integer('height_px'),
    durationSeconds: numeric('duration_seconds', { precision: 10, scale: 3, mode: 'number' }),
    altText: plainText('alt_text'),
    uploadStatus: uploadStatus('upload_status').notNull().default('uploading'),
  },
  (table) => [
    check('uploaded_files_file_size_bytes_not_negative', sql`${table.fileSizeBytes} >= 0`),
    check(
      'uploaded_files_size_px_positive',
      sql`(${table.widthPx} IS NULL OR ${table.widthPx} > 0) AND (${table.heightPx} IS NULL OR ${table.heightPx} > 0)`,
    ),
  ],
);
