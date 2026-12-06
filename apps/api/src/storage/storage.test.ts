import { randomBytes } from 'node:crypto';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { Readable } from 'node:stream';
import { describe, expect, it } from 'vitest';
import { createLocalStorage } from './local';
import { createR2Storage } from './r2';
import { checkFileContent } from './sniff';
import { samplePng } from './test-files';

describe('local storage', () => {
  const folder = mkdtempSync(path.join(tmpdir(), 'portfolio-storage-'));
  const storage = createLocalStorage({ folder, apiBaseUrl: 'http://localhost:4000' });

  it('writes, measures, reads and deletes a file', async () => {
    const key = 'media/2026/12/a.png';
    await storage.write(key, Readable.from([samplePng]), samplePng.length);
    expect(readFileSync(path.join(folder, key))).toEqual(samplePng);
    expect(await storage.getSize(key)).toBe(samplePng.length);
    expect(await storage.readStart(key, 8)).toEqual(samplePng.subarray(0, 8));
    await storage.delete(key);
    expect(await storage.getSize(key)).toBeNull();
  });

  it('stops a write that goes past the limit and leaves nothing behind', async () => {
    const key = 'media/2026/12/big.png';
    await expect(storage.write(key, Readable.from([randomBytes(100)]), 50)).rejects.toMatchObject({
      status: 413,
    });
    expect(await storage.getSize(key)).toBeNull();
  });

  it('refuses keys that leave the uploads folder', async () => {
    await expect(storage.getSize('../outside.txt')).resolves.toBeNull();
    await expect(storage.delete('../../outside.txt')).rejects.toMatchObject({ status: 400 });
  });

  it('points uploads at the API', async () => {
    const target = await storage.createUploadTarget({
      fileId: 'abc',
      key: 'media/x.png',
      fileFormat: 'image/png',
      fileSizeBytes: 10,
    });
    expect(target.uploadUrl).toBe('http://localhost:4000/api/admin/uploaded-files/abc/content');
    expect(target.headers).toEqual({ 'Content-Type': 'image/png' });
  });
});

describe('R2 storage', () => {
  it('signs a short-lived PUT that fixes the type and size (no network needed)', async () => {
    // Random throwaway credentials: signing happens locally.
    const storage = createR2Storage({
      accountId: randomBytes(16).toString('hex'),
      accessKeyId: randomBytes(10).toString('hex'),
      secretAccessKey: randomBytes(20).toString('hex'),
      bucket: 'portfolio-media',
    });
    const { uploadUrl, headers } = await storage.createUploadTarget({
      fileId: 'abc',
      key: 'media/2026/12/abc.jpg',
      fileFormat: 'image/jpeg',
      fileSizeBytes: 1234,
    });
    const url = new URL(uploadUrl);
    expect(url.hostname).toMatch(/\.r2\.cloudflarestorage\.com$/);
    expect(url.pathname).toContain('media/2026/12/abc.jpg');
    expect(url.searchParams.get('X-Amz-Expires')).toBe('300');
    expect(url.searchParams.get('X-Amz-SignedHeaders')?.split(';')).toEqual(
      expect.arrayContaining(['content-length', 'content-type', 'host']),
    );
    expect(headers).toEqual({ 'Content-Type': 'image/jpeg' });
  });
});

describe('checkFileContent', () => {
  it('accepts a real PNG and reads its size', async () => {
    expect(await checkFileContent(samplePng, 'image/png')).toEqual({
      ok: true,
      widthPx: 2,
      heightPx: 3,
    });
  });

  it('refuses HTML and SVG dressed up as images', async () => {
    const html = Buffer.from('<!doctype html><script>alert(1)</script>');
    const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script/></svg>');
    expect((await checkFileContent(html, 'image/png')).ok).toBe(false);
    expect((await checkFileContent(svg, 'image/jpeg')).ok).toBe(false);
  });

  it('refuses a real image declared as another format', async () => {
    expect(await checkFileContent(samplePng, 'image/jpeg')).toEqual({
      ok: false,
      detectedAs: 'image/png',
    });
  });
});
