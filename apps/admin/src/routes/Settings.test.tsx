import { screen, waitFor, within } from '@testing-library/react';
import { delay, http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';
import { callsTo } from '../test/calls';
import { renderApp } from '../test/render-app';
import { fakeApi, server } from '../test/server';

beforeEach(() => {
  fakeApi.signedIn = true;
});

async function openSettings() {
  const view = renderApp('/settings');
  await screen.findByRole('heading', { level: 1, name: 'Settings' });
  return view;
}

const authCalls = (path: string) =>
  fakeApi.calls.filter((call) => call.path === `/api/auth${path}`);

describe('Site settings', () => {
  it('saves the site fields and leaves the other settings as they were', async () => {
    const { user } = await openSettings();
    const site = within(await screen.findByRole('form', { name: 'Site' }));
    const title = site.getByLabelText('Site title');
    await waitFor(() => expect(title).toHaveValue('Aravind'));

    await user.clear(title);
    await user.type(title, 'Aravind K');
    await user.selectOptions(
      site.getByLabelText('Theme on first visit'),
      "Follow the visitor's device",
    );
    await user.selectOptions(site.getByLabelText('Side on first visit'), 'Creator');
    await user.click(site.getByRole('button', { name: 'Save changes' }));

    await screen.findByText('Saved.');
    expect(callsTo('PUT', '/website-settings')[0]?.body).toMatchObject({
      websiteTitle: 'Aravind K',
      defaultTheme: 'system',
      defaultView: 'creator',
      openToWorkBadgeText: 'Open to developer roles',
    });
  });

  it('shows a placeholder while the settings load', async () => {
    server.use(http.get('*/api/admin/website-settings', () => delay('infinite')));
    await openSettings();
    expect(await screen.findByRole('status', { name: 'Loading Site' })).toBeInTheDocument();
  });
});

describe('Sections', () => {
  it('hides a section and keeps the other keys', async () => {
    fakeApi.content.websiteSettings.visibleSections = {
      'creator.before_after': true,
      'developer.about': true,
      'future.section': false,
    };
    const { user } = await openSettings();
    const sections = within(await screen.findByRole('form', { name: 'Sections' }));
    const beforeAfter = within(
      sections.getByRole('group', { name: 'Creator side' }),
    ).getByLabelText('Before / after');
    await waitFor(() => expect(beforeAfter).toBeChecked());

    await user.click(beforeAfter);
    await user.click(sections.getByRole('button', { name: 'Save changes' }));

    await screen.findByText('Saved.');
    const body = callsTo('PUT', '/website-settings')[0]?.body as {
      visibleSections: Record<string, boolean>;
    };
    expect(body.visibleSections).toMatchObject({
      'creator.before_after': false,
      'developer.about': true,
      'developer.contact': true,
      'future.section': false,
    });
  });
});

describe('Password', () => {
  it('checks the new password before sending it', async () => {
    const { user } = await openSettings();
    const form = within(await screen.findByRole('form', { name: 'Password' }));
    await user.type(form.getByLabelText('Current password'), 'current-test-value');
    await user.type(form.getByLabelText('New password'), 'short');
    await user.type(form.getByLabelText('New password again'), 'other');
    await user.click(form.getByRole('button', { name: 'Change password' }));

    expect(await form.findByText('Use at least 12 characters.')).toBeInTheDocument();
    expect(form.getByText("The passwords don't match.")).toBeInTheDocument();
    expect(authCalls('/change-password')).toHaveLength(0);
  });

  it('says when the current password is wrong', async () => {
    const { user } = await openSettings();
    const form = within(await screen.findByRole('form', { name: 'Password' }));
    await user.type(form.getByLabelText('Current password'), 'not-the-current-one');
    await user.type(form.getByLabelText('New password'), 'brand-new-test-value');
    await user.type(form.getByLabelText('New password again'), 'brand-new-test-value');
    await user.click(form.getByRole('button', { name: 'Change password' }));

    expect(await form.findByText("That isn't your current password.")).toBeInTheDocument();
    expect(form.getByLabelText('Current password')).toHaveAttribute('aria-invalid', 'true');
  });

  it('changes the password, signs out other browsers and clears the fields', async () => {
    const { user } = await openSettings();
    const form = within(await screen.findByRole('form', { name: 'Password' }));
    await user.type(form.getByLabelText('Current password'), 'current-test-value');
    await user.type(form.getByLabelText('New password'), 'brand-new-test-value');
    await user.type(form.getByLabelText('New password again'), 'brand-new-test-value');
    await user.click(form.getByRole('button', { name: 'Change password' }));

    expect(await screen.findByText('Password changed.')).toBeInTheDocument();
    expect(authCalls('/change-password')[0]?.body).toEqual({
      currentPassword: 'current-test-value',
      newPassword: 'brand-new-test-value',
      revokeOtherSessions: true,
    });
    expect(form.getByLabelText('Current password')).toHaveValue('');
    expect(form.getByLabelText('New password')).toHaveValue('');
  });
});

describe('Signed-in browsers', () => {
  it('signs out every other browser after confirming', async () => {
    const { user } = await openSettings();
    await user.click(await screen.findByRole('button', { name: 'Sign out everywhere else' }));
    const dialog = within(
      await screen.findByRole('alertdialog', { name: 'Sign out everywhere else?' }),
    );
    await user.click(dialog.getByRole('button', { name: 'Sign out' }));

    expect(await screen.findByText('Signed out of every other browser.')).toBeInTheDocument();
    expect(authCalls('/revoke-other-sessions')).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1, name: 'Settings' })).toBeInTheDocument();
  });
});

describe('Page errors', () => {
  it('shows an error screen inside the Studio when a page cannot load', async () => {
    server.use(
      http.get('*/api/admin/website-settings', () =>
        HttpResponse.json(
          { error: { code: 'NOT_FOUND', message: 'Settings are missing.' } },
          { status: 404 },
        ),
      ),
    );
    renderApp('/settings');
    const alert = await screen.findByRole('alert');
    expect(
      within(alert).getByRole('heading', { name: "This page couldn't load" }),
    ).toBeInTheDocument();
    expect(within(alert).getByText('Settings are missing.')).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: 'Overview' }).length).toBeGreaterThan(0);
  });
});
