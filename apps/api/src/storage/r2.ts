import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import type { StorageDriver } from './driver';

/** How long a signed upload URL works. */
export const uploadUrlSeconds = 300;

export interface R2Options {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucket: string;
}

/**
 * Production storage on Cloudflare R2 (S3-compatible). The browser uploads straight to R2 with a
 * short-lived signed PUT; the file type and exact size are part of the signature.
 */
export function createR2Storage(options: R2Options): StorageDriver {
  const client = new S3Client({
    region: 'auto',
    endpoint: `https://${options.accountId}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId: options.accessKeyId, secretAccessKey: options.secretAccessKey },
  });
  const Bucket = options.bucket;

  return {
    storedIn: 'cloudflare_r2',

    async createUploadTarget({ key, fileFormat, fileSizeBytes }) {
      const uploadUrl = await getSignedUrl(
        client,
        new PutObjectCommand({
          Bucket,
          Key: key,
          ContentType: fileFormat,
          ContentLength: fileSizeBytes,
        }),
        {
          expiresIn: uploadUrlSeconds,
          signableHeaders: new Set(['content-type', 'content-length']),
        },
      );
      return { uploadUrl, headers: { 'Content-Type': fileFormat } };
    },

    async getSize(key) {
      try {
        const head = await client.send(new HeadObjectCommand({ Bucket, Key: key }));
        return head.ContentLength ?? null;
      } catch (error) {
        if ((error as { name?: string }).name === 'NotFound') return null;
        throw error;
      }
    },

    async readStart(key, bytes) {
      const object = await client.send(
        new GetObjectCommand({ Bucket, Key: key, Range: `bytes=0-${bytes - 1}` }),
      );
      const body = await object.Body?.transformToByteArray();
      return Buffer.from(body ?? []);
    },

    async delete(key) {
      await client.send(new DeleteObjectCommand({ Bucket, Key: key }));
    },
  };
}
