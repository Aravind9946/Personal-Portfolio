import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';
import { callsTo } from '../test/calls';
import { renderApp } from '../test/render-app';
import { fakeApi, server } from '../test/server';

beforeEach(() => {
  fakeApi.signedIn = true;
});

async function openPage(path = '/profile-and-hero') {
  const view = renderApp(path);
  await screen.findByRole('heading', { level: 1, name: 'Profile & hero' });
  return view;
}

const form = (name: string) => screen.findByRole('form', { name });

describe('Profile', () => {
  it('saves the name and greeting', async () => {
    const { user } = await openPage();
    const profile = within(await form('Profile'));
    const name = await profile.findByLabelText('Name');
    await waitFor(() => expect(name).toHaveValue('Aravind'));

    await user.clear(name);
    await user.type(name, 'Aravind K');
    await user.click(profile.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByText('Saved.')).toBeInTheDocument();
    expect(callsTo('PUT', '/my-profile')[0]?.body).toEqual({
      fullName: 'Aravind K',
      greetingText: "Hi, I'm Aravind.",
      profilePhotoId: null,
    });
    expect(profile.getByRole('button', { name: 'Save changes' })).toBeDisabled();
  });

  it('puts back the saved values on Discard', async () => {
    const { user } = await openPage();
    const profile = within(await form('Profile'));
    const name = await profile.findByLabelText('Name');
    await waitFor(() => expect(name).toHaveValue('Aravind'));
    await user.type(name, ' typo');
    await user.click(profile.getByRole('button', { name: 'Discard' }));
    expect(name).toHaveValue('Aravind');
    expect(callsTo('PUT', '/my-profile')).toHaveLength(0);
  });
});

describe('Hero', () => {
  it('edits the hero of the side picked in the tabs', async () => {
    const { user, location } = await openPage();
    await user.click(screen.getByRole('radio', { name: '✦ Creator' }));
    expect(location().search).toBe('?view=creator');

    const hero = within(await form('Creator hero'));
    const tagline = hero.getByLabelText('Tagline');
    await waitFor(() => expect(tagline).toHaveValue('I tell stories.'));
    await user.clear(tagline);
    await user.type(tagline, 'Stories on screen.');
    await user.click(hero.getByRole('button', { name: 'Save changes' }));

    await screen.findByText('Saved.');
    expect(callsTo('PUT', '/hero-section/creator')[0]?.body).toMatchObject({
      headlineText: 'Stories on screen.',
      rotatingWords: [],
    });
  });

  it('checks rotating roles and stats before saving', async () => {
    const { user } = await openPage();
    const hero = within(await form('Developer hero'));
    await waitFor(() => expect(hero.getByLabelText('Role 1')).toHaveValue('Developer'));

    await user.click(hero.getByRole('button', { name: 'Add role' }));
    await user.click(hero.getByRole('button', { name: 'Add stat' }));
    await user.click(hero.getByRole('button', { name: 'Save changes' }));

    expect(await hero.findByText('Word is required.')).toBeInTheDocument();
    expect(hero.getByLabelText('Role 2')).toHaveAttribute('aria-invalid', 'true');
    expect(callsTo('PUT', '/hero-section/developer')).toHaveLength(0);
  });

  it('saves a stat that is worked out from the data', async () => {
    const { user } = await openPage();
    const hero = within(await form('Developer hero'));
    await waitFor(() => expect(hero.getByLabelText('Tagline')).toHaveValue('I build with code.'));

    await user.click(hero.getByRole('button', { name: 'Add stat' }));
    await user.type(hero.getByLabelText('Value'), '0');
    await user.type(hero.getByLabelText('Suffix'), '+');
    await user.type(hero.getByLabelText('Label'), 'Years');
    await user.selectOptions(hero.getByLabelText('Value from'), 'Years of experience');
    await user.click(hero.getByRole('button', { name: 'Save changes' }));

    await screen.findByText('Saved.');
    expect(callsTo('PUT', '/hero-section/developer')[0]?.body).toMatchObject({
      heroNumbers: [
        {
          numberValue: '0',
          numberSuffix: '+',
          labelText: 'Years',
          autoCalculateFrom: 'years_of_experience',
        },
      ],
    });
  });

  it('shows the errors the API sends next to their fields', async () => {
    server.use(
      http.put('*/api/admin/hero-section/:view', () =>
        HttpResponse.json(
          {
            error: {
              code: 'VALIDATION_FAILED',
              message: 'Check the highlighted fields.',
              fields: { 'body.headlineText': ['Too long for the hero.'] },
            },
          },
          { status: 400 },
        ),
      ),
    );
    const { user } = await openPage();
    const hero = within(await form('Developer hero'));
    const tagline = hero.getByLabelText('Tagline');
    await waitFor(() => expect(tagline).toHaveValue('I build with code.'));
    await user.type(tagline, '!');
    await user.click(hero.getByRole('button', { name: 'Save changes' }));

    expect(await hero.findByText('Too long for the hero.')).toBeInTheDocument();
    expect(tagline).toHaveAttribute('aria-invalid', 'true');
  });
});

describe('Contact & badge', () => {
  it('saves the email with the other site settings left as they were', async () => {
    const { user } = await openPage();
    const contact = within(await form('Contact & badge'));
    const email = contact.getByLabelText('Contact email');
    await waitFor(() =>
      expect(contact.getByLabelText('Badge text')).toHaveValue('Open to developer roles'),
    );

    await user.type(email, 'hello@example.com');
    await user.click(contact.getByLabelText('Show the badge on the site'));
    await user.click(contact.getByRole('button', { name: 'Save changes' }));

    await screen.findByText('Saved.');
    expect(callsTo('PUT', '/website-settings')[0]?.body).toMatchObject({
      websiteTitle: 'Aravind',
      contactEmail: 'hello@example.com',
      showOpenToWorkBadge: false,
      openToWorkBadgeText: 'Open to developer roles',
    });
  });
});

describe('Social links', () => {
  it('needs button text and a full link', async () => {
    const { user } = await openPage();
    const links = within(await form('Social links'));
    await waitFor(() => expect(links.getByLabelText('Button text')).toHaveValue('GitHub'));

    await user.click(links.getByRole('button', { name: 'Add link' }));
    await user.type(links.getAllByLabelText('Link')[1]!, 'not a link');
    await user.click(links.getByRole('button', { name: 'Save changes' }));

    expect(await links.findByText('Button text is required.')).toBeInTheDocument();
    expect(links.getAllByLabelText('Link')[1]).toHaveAttribute('aria-invalid', 'true');
    expect(callsTo('PUT', '/social-media-links')).toHaveLength(0);
  });

  it('saves the links in their new order', async () => {
    const { user } = await openPage();
    const links = within(await form('Social links'));
    await waitFor(() => expect(links.getByLabelText('Button text')).toHaveValue('GitHub'));

    await user.click(links.getByRole('button', { name: 'Add link' }));
    await user.selectOptions(links.getAllByLabelText('Platform')[1]!, 'LinkedIn');
    await user.type(links.getAllByLabelText('Button text')[1]!, 'LinkedIn');
    await user.type(links.getAllByLabelText('Link')[1]!, 'https://www.linkedin.com/in/example');
    await user.click(links.getByRole('button', { name: 'Move link 2 up' }));
    await user.click(links.getByRole('button', { name: 'Save changes' }));

    await screen.findByText('Saved.');
    const body = callsTo('PUT', '/social-media-links')[0]?.body as {
      links: { platformName: string }[];
    };
    expect(body.links.map((link) => link.platformName)).toEqual(['linkedin', 'github']);
  });
});

describe('Unsaved changes', () => {
  it('asks before leaving the page', async () => {
    const { user, location } = await openPage();
    const profile = within(await form('Profile'));
    const name = await profile.findByLabelText('Name');
    await waitFor(() => expect(name).toHaveValue('Aravind'));
    await user.type(name, '!');

    await user.click(screen.getAllByRole('link', { name: 'About' })[0]!);
    const dialog = await screen.findByRole('alertdialog', { name: 'Leave without saving?' });
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(location().pathname).toBe('/profile-and-hero');

    await user.click(screen.getAllByRole('link', { name: 'About' })[0]!);
    await user.click(await screen.findByRole('button', { name: 'Leave page' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'About' })).toBeInTheDocument();
  });

  it('asks before switching sides with an unsaved hero', async () => {
    const { user, location } = await openPage();
    const hero = within(await form('Developer hero'));
    await waitFor(() => expect(hero.getByLabelText('Tagline')).toHaveValue('I build with code.'));
    await user.type(hero.getByLabelText('Tagline'), '!');

    await user.click(screen.getByRole('radio', { name: '✦ Creator' }));
    expect(await screen.findByRole('alertdialog')).toBeInTheDocument();
    expect(location().search).toBe('');
  });
});
