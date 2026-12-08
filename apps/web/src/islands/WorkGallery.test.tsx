// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeAll, describe, expect, it } from 'vitest';
import { fixtureContent } from '../lib/content';
import { galleryItem } from '../lib/media';
import { WorkGallery } from './WorkGallery';

beforeAll(() => {
  // jsdom has <dialog> but not its modal methods.
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.setAttribute('open', '');
  };
  HTMLDialogElement.prototype.close = function close() {
    this.removeAttribute('open');
    this.dispatchEvent(new Event('close'));
  };
});

function items() {
  const content = fixtureContent();
  const works = content.views.creator.creativeWorks;
  works[2] = { ...works[2]!, externalVideoUrl: 'https://youtu.be/dQw4w9WgXcQ' };
  works[3] = { ...works[3]!, externalVideoUrl: 'https://www.instagram.com/reel/abc/' };
  return works.map((work) => galleryItem(content, work));
}

describe('WorkGallery', () => {
  it('filters the cards by type', async () => {
    const user = userEvent.setup();
    render(<WorkGallery items={items()} />);
    const list = screen.getByRole('list', { name: 'Selected work' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(6);
    expect(screen.getByRole('radio', { name: 'All' })).toBeChecked();

    await user.click(screen.getByRole('radio', { name: 'Films' }));
    expect(
      within(list)
        .getAllByRole('listitem')
        .map((li) => li.textContent),
    ).toEqual([
      expect.stringContaining('[SHORT FILM TITLE]'),
      expect.stringContaining('[AI FILM TITLE]'),
    ]);
    await user.click(screen.getByRole('radio', { name: 'Music' }));
    expect(within(list).getByText('[SONG TITLE] — cover')).toBeInTheDocument();
  });

  it('plays YouTube in the lightbox and opens other links in a new tab', async () => {
    const user = userEvent.setup();
    render(<WorkGallery items={items()} />);
    expect(screen.getByRole('link', { name: /\[SHORT FILM TITLE\]/ })).toHaveAttribute(
      'href',
      'https://www.instagram.com/reel/abc/',
    );
    // Works with nothing to play are plain cards.
    expect(screen.queryByRole('button', { name: /\[BRAND\] product video/ })).toBeNull();

    await user.click(screen.getByRole('button', { name: /\[REEL TITLE\]/ }));
    const dialog = screen.getByRole('dialog', { name: '[REEL TITLE]' });
    expect(within(dialog).getByTitle('[REEL TITLE]')).toHaveAttribute(
      'src',
      'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1&rel=0',
    );
    await user.click(within(dialog).getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
