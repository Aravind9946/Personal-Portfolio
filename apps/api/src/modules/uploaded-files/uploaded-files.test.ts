import { existsSync } from 'node:fs';
import path from 'node:path';
import { eq } from 'drizzle-orm';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import * as t from '../../db/schema';
import { makePng, samplePng } from '../../storage/test-files';
import { createTestApp, signInAsAdmin, testAdminOrigin, testMediaBaseUrl } from '../../test/app';
import { truncateAllTables } from '../../test/database';

const ctx = createTestApp();
let cookie: string;

beforeAll(async () => {
  await truncateAllTables(ctx.db);
  cookie = await signInAsAdmin(ctx);
});
beforeEach(async () => {
  await ctx.db.delete(t.devProjects);
  await ctx.db.delete(t.uploadedFiles);
});
afterAll(() => ctx.close());

const admin = (method: 'get' | 'post' | 'put' | 'patch' | 'delete', url: string) =>
  request(ctx.app)[method](`/api/admin/uploaded-files${url}`).set('Cookie', cookie);

async function start(file: { fileFormat: string; fileSizeBytes: number; name?: string }) {
  const res = await admin('post', '').send({
    originalFileName: file.name ?? 'photo.png',
    fileFormat: file.fileFormat,
    fileSizeBytes: file.fileSizeBytes,
  });
  expect(res.status).toBe(201);
  return res.body as { fileId: string; uploadUrl: string; method: string; headers: object };
}

/** The PUT the browser makes to the upload URL. */
const sendBytes = (fileId: string, bytes: Buffer, contentType: string) =>
  admin('put', `/${fileId}/content`).set('Content-Type', contentType).send(bytes);

/** Start → PUT → finish, as the admin app does. */
async function upload(bytes: Buffer, fileFormat = 'image/png', name = 'photo.png') {
  const { fileId } = await start({ fileFormat, fileSizeBytes: bytes.length, name });
  expect((await sendBytes(fileId, bytes, fileFormat)).status).toBe(204);
  return { fileId, finish: await admin('post', `/${fileId}/finish`) };
}

const savedPath = async (fileId: string) => {
  const [row] = await ctx.db.select().from(t.uploadedFiles).where(eq(t.uploadedFiles.id, fileId));
  return { row: row!, onDisk: path.join(ctx.uploadsFolder, row!.storagePath) };
};

describe('uploading a file', () => {
  it('starts with a PUT target for the local driver', async () => {
    const body = await start({ fileFormat: 'image/png', fileSizeBytes: samplePng.length });
    expect(body).toMatchObject({
      method: 'PUT',
      uploadUrl: `http://localhost:4000/api/admin/uploaded-files/${body.fileId}/content`,
      headers: { 'Content-Type': 'image/png' },
    });
    const { row } = await savedPath(body.fileId);
    expect(row).toMatchObject({
      uploadStatus: 'uploading',
      storedIn: 'local_disk',
      fileType: 'image',
    });
    expect(row.storagePath).toMatch(new RegExp(`^media/\\d{4}/\\d{2}/${body.fileId}\\.png$`));
  });

  it('refuses SVG, unknown formats and files over the limit', async () => {
    for (const body of [
      { originalFileName: 'logo.svg', fileFormat: 'image/svg+xml', fileSizeBytes: 100 },
      { originalFileName: 'page.html', fileFormat: 'text/html', fileSizeBytes: 100 },
      { originalFileName: 'big.png', fileFormat: 'image/png', fileSizeBytes: 11 * 1024 * 1024 },
    ]) {
      const res = await admin('post', '').send(body);
      expect(res.status, body.fileFormat).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_FAILED');
    }
  });

  it('accepts a real image, records its size and serves it from /media', async () => {
    const png = makePng(4, 5);
    const { fileId, finish } = await upload(png, 'image/png', '../../hero portrait.png');
    expect(finish.status).toBe(200);
    expect(finish.body).toMatchObject({
      id: fileId,
      uploadStatus: 'ready',
      fileType: 'image',
      widthPx: 4,
      heightPx: 5,
      fileSizeBytes: png.length,
      originalFileName: 'hero portrait.png',
    });
    const { row } = await savedPath(fileId);
    expect(finish.body.url).toBe(`${testMediaBaseUrl}/${row.storagePath}`);

    const served = await request(ctx.app).get(`/${row.storagePath}`);
    expect(served.status).toBe(200);
    expect(served.headers['content-type']).toBe('image/png');
    expect(served.headers['x-content-type-options']).toBe('nosniff');
    expect(served.headers['cross-origin-resource-policy']).toBe('cross-origin');
    expect(Buffer.from(served.body)).toEqual(png);
  });

  it('rejects a spoofed file (HTML sent as a PNG) with 422 and deletes it', async () => {
    const fake = Buffer.from('<!doctype html><script>document.cookie</script>'.padEnd(200, ' '));
    const { fileId, finish } = await upload(fake, 'image/png', 'innocent.png');
    expect(finish.status).toBe(422);
    expect(finish.body.error.code).toBe('FILE_TYPE_MISMATCH');
    const { row, onDisk } = await savedPath(fileId);
    expect(row.uploadStatus).toBe('rejected');
    expect(existsSync(onDisk)).toBe(false);
    expect((await admin('post', `/${fileId}/finish`)).status).toBe(409);
  });

  it('rejects a real image declared as another format', async () => {
    const { finish } = await upload(samplePng, 'image/jpeg', 'photo.jpg');
    expect(finish.status).toBe(422);
    expect(finish.body.error.code).toBe('FILE_TYPE_MISMATCH');
  });

  it('refuses more bytes than declared, and a wrong Content-Type', async () => {
    const { fileId } = await start({ fileFormat: 'image/png', fileSizeBytes: 10 });
    expect((await sendBytes(fileId, samplePng, 'image/png')).status).toBe(413);
    const wrongType = await sendBytes(fileId, samplePng.subarray(0, 10), 'text/html');
    expect(wrongType.status).toBe(415);
  });

  it('rejects fewer bytes than declared', async () => {
    const { fileId } = await start({
      fileFormat: 'image/png',
      fileSizeBytes: samplePng.length + 5,
    });
    await sendBytes(fileId, samplePng, 'image/png');
    const finish = await admin('post', `/${fileId}/finish`);
    expect(finish.status).toBe(422);
    expect(finish.body.error.code).toBe('FILE_SIZE_MISMATCH');
  });

  it('says when nothing was uploaded yet', async () => {
    const { fileId } = await start({ fileFormat: 'image/png', fileSizeBytes: samplePng.length });
    const finish = await admin('post', `/${fileId}/finish`);
    expect(finish.status).toBe(422);
    expect(finish.body.error.code).toBe('FILE_MISSING');
  });

  it('needs a signed-in admin to send bytes', async () => {
    const { fileId } = await start({ fileFormat: 'image/png', fileSizeBytes: samplePng.length });
    const res = await request(ctx.app)
      .put(`/api/admin/uploaded-files/${fileId}/content`)
      .set('Origin', testAdminOrigin)
      .set('Content-Type', 'image/png')
      .send(samplePng);
    expect(res.status).toBe(401);
  });
});

describe('the media library', () => {
  it('lists ready files newest first, filters, searches and pages', async () => {
    const first = await upload(makePng(1, 1), 'image/png', 'first_100%.png');
    const second = await upload(makePng(2, 2), 'image/png', 'second.png');
    await start({ fileFormat: 'image/png', fileSizeBytes: 10 }); // never finished: not listed

    const all = await admin('get', '');
    expect(all.body.items.map((file: { id: string }) => file.id)).toEqual([
      second.fileId,
      first.fileId,
    ]);

    const page1 = await admin('get', '?limit=1');
    expect(page1.body.items).toHaveLength(1);
    const page2 = await admin('get', `?limit=1&cursor=${page1.body.nextCursor}`);
    expect(page2.body.items[0].id).toBe(first.fileId);
    expect(page2.body.nextCursor).toBeNull();

    // `%` and `_` are matched literally, not as wildcards.
    const search = await admin('get', `?search=${encodeURIComponent('_100%')}`);
    expect(search.body.items.map((file: { id: string }) => file.id)).toEqual([first.fileId]);
    expect((await admin('get', '?fileType=video')).body.items).toEqual([]);
    expect((await admin('get', '?cursor=nonsense')).status).toBe(400);
  });

  it('updates the alt text', async () => {
    const { fileId } = await upload(samplePng);
    const res = await admin('patch', `/${fileId}`).send({ altText: '  Aravind at a desk  ' });
    expect(res.status).toBe(200);
    expect(res.body.altText).toBe('Aravind at a desk');
    expect((await admin('get', `/${fileId}`)).body.altText).toBe('Aravind at a desk');
  });

  it('will not delete a file the website uses, and says where', async () => {
    const { fileId } = await upload(samplePng);
    await ctx.db.insert(t.devProjects).values({
      projectTitle: 'Portfolio',
      urlName: 'portfolio',
      coverImageId: fileId,
    });
    const res = await admin('delete', `/${fileId}`);
    expect(res.status).toBe(409);
    expect(res.body.error).toMatchObject({
      code: 'FILE_IN_USE',
      fields: { usedIn: ['Project "Portfolio": cover image'] },
    });

    await ctx.db.delete(t.devProjects);
    const { onDisk } = await savedPath(fileId);
    expect((await admin('delete', `/${fileId}`)).status).toBe(204);
    expect(existsSync(onDisk)).toBe(false);
    expect((await admin('get', `/${fileId}`)).status).toBe(404);
  });

  it('counts ready files on the overview', async () => {
    await upload(samplePng);
    await start({ fileFormat: 'image/png', fileSizeBytes: 10 });
    const overview = await request(ctx.app).get('/api/admin/overview').set('Cookie', cookie);
    expect(overview.body.numberOfFiles).toBe(1);
  });
});
