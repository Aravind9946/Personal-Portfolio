import type { PublicContent, PublicViewContent, WorkType } from '@portfolio/shared';
import { fileOf } from './site';

export type CreativeWork = PublicViewContent['creativeWorks'][number];

/** Type badge on a work card (DESIGN.md §3.5). */
export const workTypeLabels: Record<WorkType, string> = {
  ad: 'Ad',
  reel: 'Reel',
  short_film: 'Short film',
  ai_film: 'AI film',
  song: 'Song',
};

/** Gallery filter (DESIGN.md §3.5): All · Ads · Reels · Films · Music. */
export const workFilters = [
  { label: 'Ads', types: ['ad'] },
  { label: 'Reels', types: ['reel'] },
  { label: 'Films', types: ['short_film', 'ai_film'] },
  { label: 'Music', types: ['song'] },
] as const satisfies readonly { label: string; types: readonly WorkType[] }[];

/** `https://www.youtube.com/watch?v=ID`, `youtu.be/ID`, `/shorts/ID`, `/embed/ID` → the video id. */
export function youTubeId(url: string): string | null {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }
  const host = parsed.hostname.replace(/^(www\.|m\.)/, '');
  const valid = (id: string | null | undefined) => (id && /^[\w-]{6,20}$/.test(id) ? id : null);
  if (host === 'youtu.be') return valid(parsed.pathname.split('/')[1]);
  if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    const [first, second] = parsed.pathname.split('/').filter(Boolean);
    if (first === 'watch') return valid(parsed.searchParams.get('v'));
    if (first === 'shorts' || first === 'embed' || first === 'live') return valid(second);
  }
  return null;
}

/** How a work plays (agreed for design question 10). */
export type WorkPlayback =
  | { kind: 'video'; url: string; poster: string | null }
  | { kind: 'audio'; url: string }
  | { kind: 'youtube'; embedUrl: string }
  | { kind: 'link'; url: string }
  | { kind: 'none' };

export function workPlayback(content: PublicContent, work: CreativeWork): WorkPlayback {
  const thumbnail = fileOf(content, work.thumbnailImageId);
  const video = fileOf(content, work.videoFileId);
  if (video) return { kind: 'video', url: video.url, poster: thumbnail?.url ?? null };
  const id = youTubeId(work.externalVideoUrl);
  if (id) {
    return {
      kind: 'youtube',
      embedUrl: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`,
    };
  }
  if (/^https?:\/\//i.test(work.externalVideoUrl))
    return { kind: 'link', url: work.externalVideoUrl };
  const audio = fileOf(content, work.audioFileId);
  if (audio) return { kind: 'audio', url: audio.url };
  return { kind: 'none' };
}

/** What a gallery card needs, ready for the island. */
export function galleryItem(content: PublicContent, work: CreativeWork) {
  const thumbnail = fileOf(content, work.thumbnailImageId);
  return {
    id: work.id,
    workType: work.workType,
    title: work.title,
    creditsText: work.creditsText,
    thumbnail: thumbnail ? { url: thumbnail.url, alt: thumbnail.altText } : null,
    colours: [work.placeholderColourStart, work.placeholderColourEnd] as const,
    playback: workPlayback(content, work),
  };
}
export type GalleryItem = ReturnType<typeof galleryItem>;
