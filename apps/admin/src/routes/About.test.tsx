import { screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { callsTo } from '../test/calls';
import { renderApp } from '../test/render-app';
import { fakeApi } from '../test/server';

const commandId = '00000000-0000-4000-8000-000000000031';

beforeEach(() => {
  fakeApi.signedIn = true;
});

async function openPage(path = '/about') {
  const view = renderApp(path);
  await screen.findByRole('heading', { level: 1, name: 'About' });
  return view;
}

describe('About texts', () => {
  it('saves the texts and keeps extra details the form does not show', async () => {
    const { user } = await openPage();
    const texts = within(await screen.findByRole('form', { name: 'Developer about' }));
    const heading = texts.getByLabelText('Heading');
    await waitFor(() => expect(heading).toHaveValue('Developer by profession.'));

    await user.type(heading, ' Curious by nature.');
    await user.click(texts.getByRole('button', { name: 'Add paragraph' }));
    await user.type(texts.getByLabelText('Paragraph 2'), 'Second paragraph.');
    await user.click(texts.getByRole('button', { name: 'Save changes' }));

    await screen.findByText('Saved.');
    expect(callsTo('PUT', '/section-texts/developer/about')[0]?.body).toEqual({
      smallHeading: 'About the developer',
      mainHeading: 'Developer by profession. Curious by nature.',
      paragraphs: ['First paragraph.', 'Second paragraph.'],
      extraDetails: { terminalTitle: 'aravind@portfolio: ~', keptKey: 'kept' },
    });
  });

  it('starts empty for a side with no texts yet', async () => {
    const { user } = await openPage('/about?view=creator');
    const texts = within(await screen.findByRole('form', { name: 'Creator about' }));
    expect(texts.getByLabelText('Small heading')).toHaveValue('');
    await user.type(texts.getByLabelText('Passions card title'), 'Tap a passion');
    await user.click(texts.getByRole('button', { name: 'Save changes' }));

    await screen.findByText('Saved.');
    expect(callsTo('PUT', '/section-texts/creator/about')[0]?.body).toMatchObject({
      extraDetails: { nowSingingLabel: '', nowSingingCredits: '', passionsTitle: 'Tap a passion' },
    });
  });
});

describe('Terminal commands', () => {
  it('adds a command once it has a name', async () => {
    const { user } = await openPage();
    const card = within(await screen.findByRole('region', { name: 'Terminal commands' }));
    await card.findByRole('form', { name: 'Command whoami' });

    await user.click(card.getByRole('button', { name: 'Add command' }));
    const draft = within(card.getByRole('form', { name: 'New command' }));
    await user.click(draft.getByRole('button', { name: 'Add' }));
    expect(await draft.findByText('Command is required.')).toBeInTheDocument();
    expect(callsTo('POST', '/about-terminal-commands')).toHaveLength(0);

    await user.type(draft.getByLabelText('Command'), 'cat goals');
    await user.type(draft.getByLabelText('Line 1'), 'Grow with Node.js');
    await user.click(draft.getByRole('button', { name: 'Add' }));

    expect(await card.findByRole('form', { name: 'Command cat goals' })).toBeInTheDocument();
    expect(card.queryByRole('form', { name: 'New command' })).not.toBeInTheDocument();
    expect(callsTo('POST', '/about-terminal-commands')[0]?.body).toEqual({
      commandText: 'cat goals',
      outputLines: ['Grow with Node.js'],
      isShownFirst: false,
    });
  });

  it('saves a change to one command', async () => {
    const { user } = await openPage();
    const command = within(await screen.findByRole('form', { name: 'Command ls stack' }));
    await user.click(command.getByRole('button', { name: 'Add line' }));
    await user.type(command.getByLabelText('Line 2'), 'sql');
    await user.click(command.getByRole('button', { name: 'Save' }));

    await screen.findByText('Saved.');
    expect(callsTo('PATCH', `/about-terminal-commands/${commandId}`)[0]?.body).toMatchObject({
      outputLines: ['node', 'sql'],
    });
  });

  it('deletes a command after confirming', async () => {
    const { user } = await openPage();
    const command = within(await screen.findByRole('form', { name: 'Command ls stack' }));
    await user.click(command.getByRole('button', { name: 'Delete' }));

    const dialog = within(await screen.findByRole('alertdialog', { name: 'Delete this command?' }));
    await user.click(dialog.getByRole('button', { name: 'Delete' }));

    await waitFor(() =>
      expect(screen.queryByRole('form', { name: 'Command ls stack' })).not.toBeInTheDocument(),
    );
    expect(callsTo('DELETE', `/about-terminal-commands/${commandId}`)).toHaveLength(1);
  });
});

describe('Creator lists', () => {
  it('shows links and passions on the Creator side', async () => {
    await openPage('/about?view=creator');
    expect(await screen.findByRole('region', { name: 'Channel & blog' })).toBeInTheDocument();
    const passions = within(await screen.findByRole('region', { name: 'Passions' }));
    expect(await passions.findByText('Nothing here yet.')).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Terminal commands' })).not.toBeInTheDocument();
  });

  it('checks a link before adding it', async () => {
    const { user } = await openPage('/about?view=creator');
    const card = within(await screen.findByRole('region', { name: 'Channel & blog' }));
    await user.click(await card.findByRole('button', { name: 'Add link' }));
    const draft = within(card.getByRole('form', { name: 'New link' }));
    await user.type(draft.getByLabelText('Link'), 'youtube.com/example');
    await user.click(draft.getByRole('button', { name: 'Add' }));

    await waitFor(() =>
      expect(draft.getByLabelText('Link')).toHaveAttribute('aria-invalid', 'true'),
    );
    expect(callsTo('POST', '/creator-links')).toHaveLength(0);
  });
});
