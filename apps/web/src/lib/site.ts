import type { PublicContent, PublicFile, SectionName, View } from '@portfolio/shared';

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

/** Page order per side (DESIGN.md §3); `id` is the anchor, `navLabel` the nav link. */
export const pageSections: Record<
  View,
  { name: SectionName; id: string; navLabel: string | null }[]
> = {
  developer: [
    { name: 'about', id: 'about', navLabel: 'About' },
    { name: 'experience', id: 'experience', navLabel: 'Experience' },
    { name: 'projects', id: 'projects', navLabel: 'Projects' },
    { name: 'skills', id: 'skills', navLabel: 'Skills' },
    { name: 'contact', id: 'contact', navLabel: 'Contact' },
  ],
  creator: [
    { name: 'about', id: 'about', navLabel: 'About' },
    { name: 'experience', id: 'experience', navLabel: 'Journey' },
    { name: 'selected_work', id: 'work', navLabel: 'Work' },
    { name: 'before_after', id: 'before-after', navLabel: null },
    { name: 'skills', id: 'skills', navLabel: 'Toolkit' },
    { name: 'contact', id: 'contact', navLabel: 'Contact' },
  ],
};

/** Sections that need rows to make sense stay out until there is something to show. */
function hasContent(content: PublicContent, view: View, section: SectionName): boolean {
  const side = content.views[view];
  if (section === 'projects') return side.devProjects.length > 0;
  if (section === 'before_after') return side.beforeAfterShowcase !== null;
  return true;
}

/** The sections a side's page shows, in order: switched on in Settings and with content. */
export function shownSections(content: PublicContent, view: View) {
  return pageSections[view].filter(
    (section) =>
      isSectionVisible(content, view, section.name) && hasContent(content, view, section.name),
  );
}

export function navLinks(content: PublicContent, view: View): NavLink[] {
  return [
    { label: 'Home', href: '#top' },
    ...shownSections(content, view).flatMap((section) =>
      section.navLabel ? [{ label: section.navLabel, href: `#${section.id}` }] : [],
    ),
  ];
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
