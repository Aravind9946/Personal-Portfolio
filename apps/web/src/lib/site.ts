import type { PublicContent, PublicFile, View } from '@portfolio/shared';

export const views = ['developer', 'creator'] as const satisfies readonly View[];

export const viewLabels: Record<View, string> = { developer: 'Developer', creator: 'Creator' };

export const otherView = (view: View): View => (view === 'developer' ? 'creator' : 'developer');

/** `/` is the side chosen in Settings ("Side on first visit"); the other side has its own path. */
export function viewPath(view: View, defaultView: View): string {
  return view === defaultView ? '/' : `/${view}`;
}

export function defaultViewOf(content: PublicContent): View {
  return content.websiteSettings?.defaultView ?? 'developer';
}

/** A file referenced by id, if it is in the bundle. */
export function fileOf(content: PublicContent, id: string | null | undefined): PublicFile | null {
  return (id && content.uploadedFiles[id]) || null;
}

/** Sections can be switched off in Settings (`visible_sections`, e.g. `creator.before_after`). */
export function isSectionVisible(content: PublicContent, view: View, section: string): boolean {
  return content.websiteSettings?.visibleSections[`${view}.${section}`] !== false;
}

export interface NavLink {
  label: string;
  href: string;
}

/** Nav links per side (DESIGN.md §3.1); hidden sections are left out. */
const navSections: Record<View, { label: string; section: string | null; id: string }[]> = {
  developer: [
    { label: 'Home', section: null, id: 'top' },
    { label: 'About', section: 'about', id: 'about' },
    { label: 'Experience', section: 'experience', id: 'experience' },
    { label: 'Skills', section: 'skills', id: 'skills' },
    { label: 'Contact', section: 'contact', id: 'contact' },
  ],
  creator: [
    { label: 'Home', section: null, id: 'top' },
    { label: 'About', section: 'about', id: 'about' },
    { label: 'Journey', section: 'experience', id: 'experience' },
    { label: 'Work', section: 'selected_work', id: 'work' },
    { label: 'Toolkit', section: 'skills', id: 'skills' },
    { label: 'Contact', section: 'contact', id: 'contact' },
  ],
};

export function navLinks(content: PublicContent, view: View): NavLink[] {
  return navSections[view]
    .filter((link) => link.section === null || isSectionVisible(content, view, link.section))
    .map((link) => ({ label: link.label, href: `#${link.id}` }));
}

export interface PageMeta {
  title: string;
  description: string;
  canonical: string;
  siteName: string;
  image: { url: string; alt: string; width: number | null; height: number | null } | null;
}

/**
 * `<head>` values for one side: the hero's search title/description, else the site's; share image
 * from the hero, else the site, else the profile photo (docs/PLAN.md §8).
 */
export function pageMeta(content: PublicContent, view: View, siteUrl: string): PageMeta {
  const settings = content.websiteSettings;
  const hero = content.views[view].heroSection;
  const siteName = settings?.websiteTitle || content.myProfile?.fullName || 'Aravind';
  const isHome = view === defaultViewOf(content);
  const image = [hero?.shareImageId, settings?.shareImageId, content.myProfile?.profilePhotoId]
    .map((id) => fileOf(content, id))
    .find((file) => file?.fileType === 'image');
  return {
    title: hero?.seoPageTitle || (isHome ? siteName : `${siteName} · ${viewLabels[view]}`),
    description: hero?.seoPageDescription || settings?.seoDescription || hero?.introParagraph || '',
    canonical: new URL(viewPath(view, defaultViewOf(content)), siteUrl).href,
    siteName,
    image: image
      ? {
          url: new URL(image.url, siteUrl).href,
          alt: image.altText || siteName,
          width: image.widthPx,
          height: image.heightPx,
        }
      : null,
  };
}

const looksLikeEmail = (value: string) => /^[^\s@[\]]+@[^\s@[\]]+\.[^\s@[\]]+$/.test(value);
const isLink = (value: string) => /^https?:\/\//.test(value);

/** schema.org `Person` for search engines. Placeholders like `[YOUR EMAIL]` are left out. */
export function personJsonLd(content: PublicContent, siteUrl: string, meta: PageMeta) {
  const email = content.websiteSettings?.contactEmail ?? '';
  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: content.myProfile?.fullName || meta.siteName,
    url: new URL('/', siteUrl).href,
    ...(meta.image && { image: meta.image.url }),
    ...(looksLikeEmail(email) && { email: `mailto:${email}` }),
    sameAs: content.socialMediaLinks.map((link) => link.linkUrl).filter(isLink),
  };
}

/** For `<script type="application/ld+json">`: `<` can't close the script tag. */
export const jsonForScript = (value: unknown) => JSON.stringify(value).replace(/</g, '\\u003c');
