import { describe, expect, it } from 'vitest';
import { fixtureContent } from './content';
import {
  isSectionVisible,
  jsonForScript,
  navLinks,
  pageMeta,
  personJsonLd,
  shownSections,
  viewPath,
} from './site';

const site = 'https://aravind.example';

function withSettings(change: object) {
  const content = fixtureContent();
  content.websiteSettings = { ...content.websiteSettings!, ...change };
  return content;
}

describe('viewPath', () => {
  it('puts the default side at / and the other at its own path', () => {
    expect(viewPath('developer', 'developer')).toBe('/');
    expect(viewPath('creator', 'developer')).toBe('/creator');
    expect(viewPath('developer', 'creator')).toBe('/developer');
  });
});

describe('navLinks', () => {
  it('lists each side’s sections', () => {
    const content = fixtureContent();
    expect(navLinks(content, 'developer').map((link) => link.label)).toEqual([
      'Home',
      'About',
      'Experience',
      'Skills',
      'Contact',
    ]);
    expect(navLinks(content, 'creator').map((link) => `${link.label} ${link.href}`)).toEqual([
      'Home #top',
      'About #about',
      'Journey #experience',
      'Work #work',
      'Toolkit #skills',
      'Contact #contact',
    ]);
  });

  it('adds Projects once there is a project, and keeps before/after out of the nav', () => {
    const content = fixtureContent();
    content.views.developer.devProjects = [
      {
        id: '00000000-0000-4000-8000-00000000aa01',
        projectTitle: 'Invoice API',
        urlName: 'invoice-api',
        shortSummary: '',
        fullDetails: '',
        technologiesUsed: [],
        sourceCodeUrl: '',
        liveDemoUrl: '',
        coverImageId: null,
        isFeatured: false,
      },
    ];
    expect(navLinks(content, 'developer').map((link) => link.href)).toEqual([
      '#top',
      '#about',
      '#experience',
      '#projects',
      '#skills',
      '#contact',
    ]);
    content.views.creator.beforeAfterShowcase = {
      smallHeading: 'Drag to compare',
      mainHeading: 'Real footage → cinematic AI + VFX',
      description: '',
      beforeImageId: null,
      afterImageId: null,
      beforeCaption: '',
      afterCaption: '',
    };
    expect(shownSections(content, 'creator').map((section) => section.id)).toContain(
      'before-after',
    );
    expect(navLinks(content, 'creator').map((link) => link.href)).not.toContain('#before-after');
  });

  it('leaves out sections that have nothing to show', () => {
    const ids = shownSections(fixtureContent(), 'developer').map((section) => section.id);
    expect(ids).toEqual(['about', 'experience', 'skills', 'contact']);
  });

  it('leaves out hidden sections', () => {
    const content = withSettings({
      visibleSections: { 'creator.selected_work': false, 'creator.skills': true },
    });
    expect(isSectionVisible(content, 'creator', 'selected_work')).toBe(false);
    expect(isSectionVisible(content, 'creator', 'about')).toBe(true);
    expect(navLinks(content, 'creator').map((link) => link.label)).not.toContain('Work');
  });
});

describe('pageMeta', () => {
  it('falls back to the site title and lead text when no search texts are set', () => {
    const content = fixtureContent();
    const dev = pageMeta(content, 'developer', site);
    expect(dev).toMatchObject({ title: 'Aravind', canonical: `${site}/`, image: null });
    expect(dev.description).toMatch(/^A software developer/);
    expect(pageMeta(content, 'creator', site)).toMatchObject({
      title: 'Aravind · Creator',
      canonical: `${site}/creator`,
    });
  });

  it('uses the hero’s search texts and the first image it finds', () => {
    const content = fixtureContent();
    const photoId = '00000000-0000-4000-8000-00000000ff01';
    content.myProfile = { ...content.myProfile!, profilePhotoId: photoId };
    content.uploadedFiles[photoId] = {
      url: 'http://localhost:4000/media/photo.jpg',
      fileType: 'image',
      fileFormat: 'image/jpeg',
      altText: 'Aravind on stage',
      widthPx: 1200,
      heightPx: 630,
      durationSeconds: null,
    };
    content.views.creator.heroSection = {
      ...content.views.creator.heroSection!,
      seoPageTitle: 'Aravind · Singer & filmmaker',
      seoPageDescription: 'Reels, ads and short films.',
    };
    expect(pageMeta(content, 'creator', site)).toMatchObject({
      title: 'Aravind · Singer & filmmaker',
      description: 'Reels, ads and short films.',
      image: { url: 'http://localhost:4000/media/photo.jpg', alt: 'Aravind on stage', width: 1200 },
    });
  });
});

describe('personJsonLd', () => {
  it('skips placeholder email and empty links', () => {
    const content = fixtureContent();
    const json = personJsonLd(content, site, pageMeta(content, 'developer', site));
    expect(json).toEqual({
      '@context': 'https://schema.org',
      '@type': 'Person',
      name: 'Aravind',
      url: `${site}/`,
      sameAs: [],
    });
  });

  it('includes a real email and filled-in links', () => {
    const content = withSettings({ contactEmail: 'hello@example.com' });
    content.socialMediaLinks[0]!.linkUrl = 'https://github.com/example';
    const json = personJsonLd(content, site, pageMeta(content, 'developer', site));
    expect(json).toMatchObject({
      email: 'mailto:hello@example.com',
      sameAs: ['https://github.com/example'],
    });
  });

  it('is safe inside a script tag', () => {
    expect(jsonForScript({ name: '</script><script>alert(1)</script>' })).not.toContain(
      '</script>',
    );
  });
});
