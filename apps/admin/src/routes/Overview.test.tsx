import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';
import { renderApp } from '../test/render-app';
import { fakeApi, server } from '../test/server';

beforeEach(() => {
  fakeApi.signedIn = true;
});

const callsTo = (method: string, path: string) =>
  fakeApi.calls.filter((call) => call.method === method && call.path === `/api/admin${path}`);

async function openOverview() {
  const view = renderApp('/');
  await screen.findByRole('heading', { name: 'Overview' });
  return view;
}

describe('Overview stats', () => {
  it('shows the four numbers', async () => {
    fakeApi.newMessages = 3;
    await openOverview();
    const stats = await screen.findByText('Skills listed');
    const list = stats.closest('dl')!;
    await waitFor(() =>
      expect(
        within(list)
          .getAllByRole('definition')
          .map((d) => d.textContent),
      ).toEqual(['2', '0', '3', 'Never']),
    );
  });
});

describe('Skills card', () => {
  it('adds a Developer skill to the first scrolling row', async () => {
    const { user } = await openOverview();
    const skills = await screen.findByRole('list', { name: 'Developer skills' });
    await within(skills).findByText('Node.js');

    const input = screen.getByPlaceholderText('Add a skill, e.g. Docker');
    await user.type(input, 'Docker{Enter}');

    expect(await within(skills).findByText('Docker')).toBeInTheDocument();
    expect(input).toHaveValue('');
    expect(callsTo('POST', '/skills')[0]?.body).toEqual({
      view: 'developer',
      skillName: 'Docker',
      scrollingRow: 1,
    });
  });

  it('asks for a name before adding', async () => {
    const { user } = await openOverview();
    await user.click(await screen.findByRole('button', { name: 'Add' }));
    expect(await screen.findByText('Skill is required.')).toBeInTheDocument();
    expect(callsTo('POST', '/skills')).toHaveLength(0);
  });

  it('shows the API message when a skill already exists', async () => {
    server.use(
      http.post('*/api/admin/skills', () =>
        HttpResponse.json(
          {
            error: { code: 'ALREADY_EXISTS', message: 'Something with this value already exists.' },
          },
          { status: 409 },
        ),
      ),
    );
    const { user } = await openOverview();
    await user.type(
      await screen.findByPlaceholderText('Add a skill, e.g. Docker'),
      'Node.js{Enter}',
    );
    expect(
      await screen.findByText('Something with this value already exists.'),
    ).toBeInTheDocument();
  });

  it('removes a skill', async () => {
    const { user } = await openOverview();
    await user.click(await screen.findByRole('button', { name: 'Remove Express' }));
    const skills = screen.getByRole('list', { name: 'Developer skills' });
    await waitFor(() => expect(within(skills).queryByText('Express')).not.toBeInTheDocument());
    expect(
      fakeApi.calls.some((c) => c.method === 'DELETE' && c.path.startsWith('/api/admin/skills/')),
    ).toBe(true);
    expect(fakeApi.content.skills.map((s) => s.skillName)).toEqual(['Node.js']);
  });

  it('puts the skill back if removing fails', async () => {
    server.use(
      http.delete('*/api/admin/skills/:id', () =>
        HttpResponse.json(
          { error: { code: 'INTERNAL_ERROR', message: 'Server error.' } },
          { status: 500 },
        ),
      ),
    );
    const { user } = await openOverview();
    await user.click(await screen.findByRole('button', { name: 'Remove Express' }));
    expect(await screen.findByText('Server error.')).toBeInTheDocument();
    const skills = screen.getByRole('list', { name: 'Developer skills' });
    expect(within(skills).getByText('Express')).toBeInTheDocument();
  });
});

describe('Profile & hero card', () => {
  it('saves the greeting when leaving the field', async () => {
    const { user } = await openOverview();
    const greeting = await screen.findByLabelText('Greeting');
    await waitFor(() => expect(greeting).toHaveValue("Hi, I'm Aravind."));
    await user.clear(greeting);
    await user.type(greeting, 'Hello there.');
    await user.tab();
    expect(await screen.findByText('Saved')).toBeInTheDocument();
    expect(callsTo('PUT', '/my-profile')[0]?.body).toEqual({
      fullName: 'Aravind',
      greetingText: 'Hello there.',
      profilePhotoId: null,
    });
  });

  it('does not save when nothing changed', async () => {
    const { user } = await openOverview();
    const greeting = await screen.findByLabelText('Greeting');
    await waitFor(() => expect(greeting).toHaveValue("Hi, I'm Aravind."));
    await user.click(greeting);
    await user.tab();
    expect(callsTo('PUT', '/my-profile')).toHaveLength(0);
  });

  it('saves each side’s tagline and keeps the rest of the hero', async () => {
    const { user } = await openOverview();
    const tagline = await screen.findByLabelText('Developer tagline');
    await waitFor(() => expect(tagline).toHaveValue('I build with code.'));
    await user.clear(tagline);
    await user.type(tagline, 'I build with care.{Enter}');
    await waitFor(() => expect(callsTo('PUT', '/hero-section/developer')).toHaveLength(1));
    expect(callsTo('PUT', '/hero-section/developer')[0]?.body).toMatchObject({
      headlineText: 'I build with care.',
      introParagraph: 'Intro',
      rotatingWords: ['Developer'],
    });
    expect(screen.getByLabelText('Creator tagline')).toHaveValue('I tell stories.');
  });

  it('switches the open-to-work badge', async () => {
    const { user } = await openOverview();
    const badge = await screen.findByLabelText('Show “Open to developer roles” badge');
    await waitFor(() => expect(badge).toBeChecked());
    await user.click(badge);
    await waitFor(() => expect(badge).not.toBeChecked());
    expect(callsTo('PUT', '/website-settings')[0]?.body).toMatchObject({
      showOpenToWorkBadge: false,
      websiteTitle: 'Aravind',
    });
  });
});

describe('Media library card', () => {
  const png = (name: string) =>
    new File([new Uint8Array([137, 80, 78, 71])], name, { type: 'image/png' });

  it('uploads a file: start, send the bytes, finish, then lists it', async () => {
    const { user } = await openOverview();
    await user.upload(await screen.findByLabelText('Upload files'), png('portrait-hero.png'));
        expect(
      await screen.findByText('portrait-hero.png', { selector: 'figcaption' }),
    ).toBeInTheDocument();
    expect(callsTo('POST', '/uploaded-files')[0]?.body).toEqual({
      originalFileName: 'portrait-hero.png',
      fileFormat: 'image/png',
      fileSizeBytes: 4,
    });
    expect(fakeApi.calls.some((c) => c.method === 'PUT' && c.path.endsWith('/content'))).toBe(true);
    expect(fakeApi.calls.some((c) => c.method === 'POST' && c.path.endsWith('/finish'))).toBe(true);
  });

  it('shows why the API rejected a file', async () => {
    const { user } = await openOverview();
    await user.upload(await screen.findByLabelText('Upload files'), png('fake.png'));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'fake.png: The file is not a real image/png file.',
    );
  });

  it('refuses SVG before uploading', async () => {
    await openOverview();
    const svg = new File(['<svg/>'], 'logo.svg', { type: 'image/svg+xml' });
    // Bypasses the picker's accept filter, like a drag and drop would.
    fireEvent.change(await screen.findByLabelText('Upload files'), { target: { files: [svg] } });
    expect(await screen.findByRole('alert')).toHaveTextContent(
      "logo.svg: this file type can't be uploaded.",
    );
    expect(callsTo('POST', '/uploaded-files')).toHaveLength(0);
  });

  it('filters by type with arrow keys', async () => {
    const { user } = await openOverview();
    const all = await screen.findByRole('radio', { name: 'All' });
    expect(all).toHaveAttribute('aria-checked', 'true');
    all.focus();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('radio', { name: 'Images' })).toHaveAttribute('aria-checked', 'true');
    await waitFor(() =>
      expect(
        fakeApi.calls.some((c) => c.path === '/api/admin/uploaded-files' && c.method === 'GET'),
      ).toBe(true),
    );
  });
});

describe('Experience card', () => {
  it('lists the Developer jobs', async () => {
    await openOverview();
    const table = await screen.findByRole('table');
    await within(table).findByText('Software Developer');
    expect(
      within(table).getByText('RealSoft (formerly Coral Business Solution)'),
    ).toBeInTheDocument();
    expect(within(table).getAllByText('Ongoing')).toHaveLength(2);
    expect(within(table).getByText('● Live')).toBeInTheDocument();
    expect(within(table).getByText('○ Draft')).toBeInTheDocument();
  });
});

describe('Publish changes', () => {
  it('publishes and updates "Last published"', async () => {
    const { user } = await openOverview();
    await user.click(await screen.findByRole('button', { name: 'Publish changes' }));
    expect(
      await screen.findByText('Publishing started. Your site updates in about a minute.'),
    ).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText('Today')).toBeInTheDocument());
  });

  it('shows why publishing is unavailable', async () => {
    server.use(
      http.post('*/api/admin/publish', () =>
        HttpResponse.json(
          {
            error: {
              code: 'PUBLISH_NOT_SET_UP',
              message: 'Publishing is not set up yet: set DEPLOY_HOOK_URL on the API.',
            },
          },
          { status: 503 },
        ),
      ),
    );
    const { user } = await openOverview();
    await user.click(await screen.findByRole('button', { name: 'Publish changes' }));
    expect(
      await screen.findByText('Publishing is not set up yet: set DEPLOY_HOOK_URL on the API.'),
    ).toBeInTheDocument();
  });
});
