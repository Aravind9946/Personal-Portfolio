import type { StoredIn } from '@portfolio/shared';
import type { Readable } from 'node:stream';

/** Where the browser sends a file's bytes. */
export interface UploadTarget {
  uploadUrl: string;
  /** Headers the browser must send with the PUT (they are part of the signature on R2). */
  headers: Record<string, string>;
}

/**
 * One place uploaded files live: Cloudflare R2 in production, a local folder in development.
 * Keys look like `media/2026/12/<uuid>.jpg`.
 */
export interface StorageDriver {
  readonly storedIn: StoredIn;
  createUploadTarget(file: {
    fileId: string;
    key: string;
    fileFormat: string;
    fileSizeBytes: number;
  }): Promise<UploadTarget>;
  /** Size in bytes, or null when nothing was uploaded under this key. */
  getSize(key: string): Promise<number | null>;
  /** The first `bytes` bytes (fewer if the file is smaller). */
  readStart(key: string, bytes: number): Promise<Buffer>;
  delete(key: string): Promise<void>;
}

/** The local driver also receives the bytes itself (R2 receives them directly from the browser). */
export interface LocalStorageDriver extends StorageDriver {
  readonly storedIn: 'local_disk';
  /** Folder the `/media` route serves (`<uploads folder>/media`). */
  readonly mediaFolder: string;
  /** Saves the stream; fails with 413 once it goes past `maxBytes`. Returns the bytes written. */
  write(key: string, content: Readable, maxBytes: number): Promise<number>;
}

export function isLocalDriver(storage: StorageDriver): storage is LocalStorageDriver {
  return storage.storedIn === 'local_disk';
}
