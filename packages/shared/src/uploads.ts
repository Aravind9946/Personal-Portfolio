import { z } from 'zod';
import { type FileType, fileTypeValues } from './enums';

const MB = 1024 * 1024;

/**
 * The only file formats the media library accepts (docs/PLAN.md §7). No SVG: it can carry scripts.
 * `detectedAs`: what magic-byte sniffing may report for a genuine file of this format.
 */
export const allowedFileFormats = {
  'image/jpeg': {
    fileType: 'image',
    extension: 'jpg',
    maxBytes: 10 * MB,
    detectedAs: ['image/jpeg'],
  },
  'image/png': {
    fileType: 'image',
    extension: 'png',
    maxBytes: 10 * MB,
    detectedAs: ['image/png'],
  },
  'image/webp': {
    fileType: 'image',
    extension: 'webp',
    maxBytes: 10 * MB,
    detectedAs: ['image/webp'],
  },
  'image/avif': {
    fileType: 'image',
    extension: 'avif',
    maxBytes: 10 * MB,
    detectedAs: ['image/avif'],
  },
  'video/mp4': {
    fileType: 'video',
    extension: 'mp4',
    maxBytes: 200 * MB,
    detectedAs: ['video/mp4'],
  },
  'video/webm': {
    fileType: 'video',
    extension: 'webm',
    maxBytes: 200 * MB,
    detectedAs: ['video/webm'],
  },
  'audio/mpeg': {
    fileType: 'audio',
    extension: 'mp3',
    maxBytes: 25 * MB,
    detectedAs: ['audio/mpeg'],
  },
  'audio/mp4': {
    fileType: 'audio',
    extension: 'm4a',
    maxBytes: 25 * MB,
    detectedAs: ['audio/mp4', 'audio/x-m4a', 'video/mp4'],
  },
  'audio/wav': {
    fileType: 'audio',
    extension: 'wav',
    maxBytes: 25 * MB,
    detectedAs: ['audio/wav', 'audio/vnd.wave', 'audio/x-wav'],
  },
} as const satisfies Record<
  string,
  { fileType: FileType; extension: string; maxBytes: number; detectedAs: readonly string[] }
>;

export type AllowedFileFormat = keyof typeof allowedFileFormats;
export const allowedFileFormatValues = Object.keys(allowedFileFormats) as [
  AllowedFileFormat,
  ...AllowedFileFormat[],
];

/** For the file picker's `accept` attribute. */
export const acceptAttribute = allowedFileFormatValues.join(',');

/** Strips folders and control characters from a file name; keeps it under 200 characters. */
export function cleanFileName(name: string): string {
  const base = name.split(/[\\/]/).pop() ?? '';
  // eslint-disable-next-line no-control-regex
  const cleaned = base.replace(/[\u0000-\u001f\u007f]/g, '').trim();
  return cleaned.slice(-200) || 'file';
}

/** `POST /api/admin/uploaded-files`: ask to upload one file. */
export const startUploadSchema = z
  .object({
    originalFileName: z.string().min(1).max(500).transform(cleanFileName),
    fileFormat: z.enum(allowedFileFormatValues, {
      error: 'Only JPEG, PNG, WebP, AVIF images, MP4/WebM videos and MP3/M4A/WAV audio.',
    }),
    fileSizeBytes: z.number().int().positive(),
    altText: z.string().trim().max(300).optional(),
  })
  .refine((file) => file.fileSizeBytes <= allowedFileFormats[file.fileFormat].maxBytes, {
    message: 'This file is too large.',
    path: ['fileSizeBytes'],
  });

export type StartUpload = z.output<typeof startUploadSchema>;

/** Response: where the browser sends the file bytes. */
export const startUploadResponseSchema = z.object({
  fileId: z.uuid(),
  uploadUrl: z.string(),
  method: z.literal('PUT'),
  headers: z.record(z.string(), z.string()),
});
export type StartUploadResponse = z.infer<typeof startUploadResponseSchema>;

export const uploadedFilesQuerySchema = z.object({
  fileType: z.enum(fileTypeValues).optional(),
  search: z.string().trim().max(100).optional(),
  cursor: z.string().max(200).optional(),
  limit: z.coerce.number().int().min(1).max(50).optional(),
});

export const uploadedFileUpdateSchema = z.object({ altText: z.string().trim().max(300) });
