import { describe, expect, it } from 'vitest';
import { cleanFileName, startUploadSchema } from './uploads';

describe('startUploadSchema', () => {
  const valid = {
    originalFileName: 'portrait-hero.jpg',
    fileFormat: 'image/jpeg',
    fileSizeBytes: 1000,
  };

  it('accepts an allowed format within its size limit', () => {
    expect(startUploadSchema.parse(valid)).toMatchObject(valid);
  });

  it('refuses SVG and other formats', () => {
    for (const fileFormat of ['image/svg+xml', 'text/html', 'application/pdf']) {
      expect(startUploadSchema.safeParse({ ...valid, fileFormat }).success, fileFormat).toBe(false);
    }
  });

  it('refuses files over the limit for their kind', () => {
    const tooBig = { ...valid, fileSizeBytes: 10 * 1024 * 1024 + 1 };
    expect(startUploadSchema.safeParse(tooBig).success).toBe(false);
    const bigVideo = { ...valid, fileFormat: 'video/mp4', fileSizeBytes: 150 * 1024 * 1024 };
    expect(startUploadSchema.safeParse(bigVideo).success).toBe(true);
  });
});

describe('cleanFileName', () => {
  it('drops folders and control characters', () => {
    expect(cleanFileName('../../etc/pass\u0000wd.jpg')).toBe('passwd.jpg');
    expect(cleanFileName('C:\\Users\\me\\photo.png')).toBe('photo.png');
    expect(cleanFileName('   ')).toBe('file');
  });
});
