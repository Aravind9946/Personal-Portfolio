import { createWriteStream } from 'node:fs';
import { mkdir, open, rm, stat } from 'node:fs/promises';
import path from 'node:path';
import { Transform, type Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { HttpError } from '../middleware/errors';
import type { LocalStorageDriver } from './driver';

/**
 * Development storage: files are saved under `folder` (apps/api/uploads, git-ignored) and the API
 * receives the upload itself at `PUT /api/admin/uploaded-files/:id/content`.
 */
export function createLocalStorage(options: {
  folder: string;
  /** Public URL of the API (BETTER_AUTH_URL); upload URLs point here. */
  apiBaseUrl: string;
}): LocalStorageDriver {
  const root = path.resolve(options.folder);

  /** Turns a key into a path inside `root`; refuses anything that would leave it. */
  const pathFor = (key: string) => {
    const full = path.resolve(root, key);
    if (!full.startsWith(root + path.sep)) {
      throw new HttpError(400, 'INVALID_VALUE', 'Invalid storage key.');
    }
    return full;
  };

  return {
    storedIn: 'local_disk',
    mediaFolder: path.join(root, 'media'),

    async createUploadTarget({ fileId, fileFormat }) {
      return {
        uploadUrl: `${options.apiBaseUrl}/api/admin/uploaded-files/${fileId}/content`,
        headers: { 'Content-Type': fileFormat },
      };
    },

    async getSize(key) {
      try {
        return (await stat(pathFor(key))).size;
      } catch {
        return null;
      }
    },

    async readStart(key, bytes) {
      const handle = await open(pathFor(key), 'r');
      try {
        const buffer = Buffer.alloc(bytes);
        const { bytesRead } = await handle.read(buffer, 0, bytes, 0);
        return buffer.subarray(0, bytesRead);
      } finally {
        await handle.close();
      }
    },

    async delete(key) {
      await rm(pathFor(key), { force: true });
    },

    async write(key, content: Readable, maxBytes) {
      const target = pathFor(key);
      await mkdir(path.dirname(target), { recursive: true });
      let written = 0;
      const limit = new Transform({
        transform(chunk: Buffer, _encoding, callback) {
          written += chunk.length;
          if (written > maxBytes) {
            callback(new HttpError(413, 'FILE_TOO_LARGE', 'The file is larger than declared.'));
            return;
          }
          callback(null, chunk);
        },
      });
      try {
        await pipeline(content, limit, createWriteStream(target));
      } catch (error) {
        await rm(target, { force: true });
        throw error;
      }
      return written;
    },
  };
}
