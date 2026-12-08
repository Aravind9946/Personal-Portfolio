import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderApp } from '../../test/render-app';
import { fakeApi } from '../../test/server';

describe('admin shell', () => {
  it('shows the sidebar, the greeting and the new-messages badge', async () => {
    fakeApi.signedIn = true;
    fakeApi.newMessages = 3;
    renderApp('/');
    expect(await screen.findByRole('heading', { name: 'Overview' })).toBeInTheDocument();
    expect(
      screen.getByText(/, Aravind\. Everything here updates your public site\./),
    ).toBeInTheDocument();

    const nav = screen.getAllByRole('navigation', { name: 'Studio' })[0]!;
    expect(within(nav).getByRole('link', { name: 'Overview' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(await within(nav).findByLabelText('3 new messages')).toHaveTextContent('3');
    expect(
      within(nav)
        .getAllByRole('link')
        .map((link) => link.textContent?.replace(/\d+$/, '')),
    ).toEqual([
      'Overview',
      'Profile & hero',
      'About',
      'Experience',
      'Skills',
      'Projects',
      'Creative & media',
      'Messages',
      'Settings',
    ]);
  });

  it('switches the theme and remembers it', async () => {
    fakeApi.signedIn = true;
    const { user } = renderApp('/');
    await user.click(await screen.findByRole('button', { name: 'Switch to light theme' }));
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(localStorage.getItem('studio-theme')).toBe('light');
    expect(screen.getByRole('button', { name: 'Switch to dark theme' })).toBeInTheDocument();
  });

  it('signs out back to the sign-in page', async () => {
    fakeApi.signedIn = true;
    const { user, location } = renderApp('/skills');
    await user.click((await screen.findAllByRole('button', { name: 'Sign out' }))[0]!);
    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
    await waitFor(() => expect(location().pathname).toBe('/sign-in'));
    expect(fakeApi.signedIn).toBe(false);
  });

  it('opens and closes the menu drawer', async () => {
    fakeApi.signedIn = true;
    const { user } = renderApp('/');
    await user.click(await screen.findByRole('button', { name: 'Open menu' }));
    const drawer = screen.getByRole('dialog', { name: 'Menu' });
    await user.click(within(drawer).getByRole('link', { name: 'Skills' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Skills' })).toBeInTheDocument();
    expect(screen.queryByRole('dialog', { name: 'Menu' })).not.toBeInTheDocument();
  });
});
