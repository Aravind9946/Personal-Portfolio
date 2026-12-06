import { type AllowedFileFormat, allowedFileFormats } from '@portfolio/shared';
import { fileTypeFromBuffer } from 'file-type';
import { imageSize } from 'image-size';

/** How much of a file is read to check its type and image size. */
export const sniffBytes = 512 * 1024;

export type FileCheck =
  | { ok: true; widthPx: number | null; heightPx: number | null }
  | { ok: false; detectedAs: string | null };

/**
 * Checks the file's first bytes (its "magic number"), not its name or the type the browser claimed:
 * a renamed HTML or SVG file is refused even if it was sent as `image/png`.
 */
export async function checkFileContent(
  start: Buffer,
  fileFormat: AllowedFileFormat,
): Promise<FileCheck> {
  const rules = allowedFileFormats[fileFormat];
  const detected = await fileTypeFromBuffer(start);
  if (!detected || !(rules.detectedAs as readonly string[]).includes(detected.mime)) {
    return { ok: false, detectedAs: detected?.mime ?? null };
  }
  if (rules.fileType !== 'image') return { ok: true, widthPx: null, heightPx: null };
  try {
    const { width, height } = imageSize(start);
    return { ok: true, widthPx: width || null, heightPx: height || null };
  } catch {
    // Size data beyond the bytes read: the image is still valid, just without stored dimensions.
    return { ok: true, widthPx: null, heightPx: null };
  }
}
