import { describe, expect, it } from 'vitest';
import { fixtureContent } from './content';
import { galleryItem, workPlayback, youTubeId } from './media';

describe('youTubeId', () => {
  it('reads the id from the usual YouTube links', () => {
    expect(youTubeId('https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=10')).toBe('dQw4w9WgXcQ');
    expect(youTubeId('https://youtu.be/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
    expect(youTubeId('https://youtube.com/shorts/abcDEF12345')).toBe('abcDEF12345');
    expect(youTubeId('https://m.youtube.com/embed/abcDEF12345')).toBe('abcDEF12345');
  });

  it('ignores other links and broken ids', () => {
    expect(youTubeId('https://www.instagram.com/reel/xyz/')).toBeNull();
    expect(youTubeId('https://www.youtube.com/watch?v=<script>')).toBeNull();
    expect(youTubeId('not a url')).toBeNull();
  });
});

describe('workPlayback', () => {
  const content = fixtureContent();
  const work = content.views.creator.creativeWorks[0]!;
  const videoId = '00000000-0000-4000-8000-00000000bb01';
  const audioId = '00000000-0000-4000-8000-00000000bb02';
  content.uploadedFiles[videoId] = {
    url: 'http://localhost:4000/media/film.mp4',
    fileType: 'video',
    fileFormat: 'video/mp4',
    altText: '',
    widthPx: 1920,
    heightPx: 1080,
    durationSeconds: 60,
  };
  content.uploadedFiles[audioId] = {
    url: 'http://localhost:4000/media/song.mp3',
    fileType: 'audio',
    fileFormat: 'audio/mpeg',
    altText: '',
    widthPx: null,
    heightPx: null,
    durationSeconds: 200,
  };

  it('prefers an uploaded video, then YouTube, then other links, then audio', () => {
    expect(workPlayback(content, { ...work, videoFileId: videoId })).toMatchObject({
      kind: 'video',
      url: 'http://localhost:4000/media/film.mp4',
    });
    expect(
      workPlayback(content, { ...work, externalVideoUrl: 'https://youtu.be/dQw4w9WgXcQ' }),
    ).toEqual({
      kind: 'youtube',
      embedUrl: 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1&rel=0',
    });
    expect(
      workPlayback(content, { ...work, externalVideoUrl: 'https://www.instagram.com/reel/x/' }),
    ).toEqual({ kind: 'link', url: 'https://www.instagram.com/reel/x/' });
    expect(workPlayback(content, { ...work, audioFileId: audioId })).toEqual({
      kind: 'audio',
      url: 'http://localhost:4000/media/song.mp3',
    });
    expect(workPlayback(content, work)).toEqual({ kind: 'none' });
  });

  it('keeps the placeholder colours for cards without a thumbnail', () => {
    expect(galleryItem(content, work)).toMatchObject({
      thumbnail: null,
      colours: ['#141F4D', '#7839E8'],
      playback: { kind: 'none' },
    });
  });
});
