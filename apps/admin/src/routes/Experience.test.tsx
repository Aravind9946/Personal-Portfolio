import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { callsTo } from '../test/calls';
import { renderApp } from '../test/render-app';
import { fakeApi } from '../test/server';

const jobId = '00000000-0000-4000-8000-000000000010';

beforeEach(() => {
  fakeApi.signedIn = true;
});

describe('Experience list', () => {
  it('lists the entries of the side picked, with their status', async () => {
    const { user } = renderApp('/experience');
    const list = within(await screen.findByRole('list', { name: 'Entries' }));
    expect(await list.findByRole('link', { name: 'Software Developer' })).toBeInTheDocument();
    expect(list.getByText('○ Draft')).toBeInTheDocument();
    expect(list.getByRole('button', { name: 'Move Independent builder' })).toBeInTheDocument();

    await user.click(screen.getByRole('radio', { name: '✦ Creator' }));
    expect(await screen.findByText('No entries yet.')).toBeInTheDocument();
  });

  it('opens an entry to edit it', async () => {
    const { user, location } = renderApp('/experience');
    await user.click(await screen.findByRole('link', { name: 'Software Developer' }));
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Edit entry' }),
    ).toBeInTheDocument();
    expect(location().pathname).toBe(`/experience/${jobId}`);
  });
});

describe('New entry', () => {
  it('needs a role', async () => {
    const { user } = renderApp('/experience/new');
    await user.click(await screen.findByRole('button', { name: 'Add entry' }));
    expect(await screen.findByText('Role is required.')).toBeInTheDocument();
    expect(callsTo('POST', '/work-experience')).toHaveLength(0);
  });

  it('checks that the end month is after the start month', async () => {
    const { user } = renderApp('/experience/new');
    await user.type(await screen.findByLabelText('Role'), 'Intern');
    fireEvent.change(screen.getByLabelText('Start month'), { target: { value: '2023-04' } });
    fireEvent.change(screen.getByLabelText('End month'), { target: { value: '2022-01' } });
    await user.click(screen.getByRole('button', { name: 'Add entry' }));

    expect(
      await screen.findByText('The end date must be after the start date.'),
    ).toBeInTheDocument();
    expect(callsTo('POST', '/work-experience')).toHaveLength(0);
  });

  it('adds a Creator entry with highlights and goes back to the list', async () => {
    const { user, location } = renderApp('/experience/new?view=creator');
    await user.type(await screen.findByLabelText('Role'), 'AI filmmaker & VFX');
    fireEvent.change(screen.getByLabelText('Start month'), { target: { value: '2024-02' } });
    fireEvent.change(screen.getByLabelText('End month'), { target: { value: '2024-06' } });
    await user.click(screen.getByLabelText("I'm here now (shows “Present”)"));
    expect(screen.getByLabelText('End month')).toBeDisabled();
    await user.type(screen.getByLabelText('Badge'), 'Now');
    await user.selectOptions(screen.getByLabelText('Status'), 'Live');
    await user.click(screen.getByRole('button', { name: 'Add highlight' }));
    await user.type(screen.getByLabelText('Highlight 1 title'), 'Cinematic VFX');
    await user.type(screen.getByLabelText('Highlight 1 text'), 'AI shots in real footage.');
    await user.click(screen.getByRole('button', { name: 'Add entry' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Experience' }),
    ).toBeInTheDocument();
    expect(location().search).toBe('?view=creator');
    expect(await screen.findByRole('link', { name: 'AI filmmaker & VFX' })).toBeInTheDocument();
    expect(callsTo('POST', '/work-experience')[0]?.body).toMatchObject({
      view: 'creator',
      jobTitle: 'AI filmmaker & VFX',
      startDate: '2024-02-01',
      endDate: null,
      isCurrentJob: true,
      badgeText: 'Now',
      publishStatus: 'live',
      highlights: [{ title: 'Cinematic VFX', description: 'AI shots in real footage.' }],
    });
  });

  it('needs a title on every highlight', async () => {
    const { user } = renderApp('/experience/new');
    await user.type(await screen.findByLabelText('Role'), 'Intern');
    await user.click(screen.getByRole('button', { name: 'Add highlight' }));
    await user.click(screen.getByRole('button', { name: 'Add entry' }));
    expect(await screen.findByText('Title is required.')).toBeInTheDocument();
  });
});

describe('Edit entry', () => {
  it('saves changes and stays on the entry', async () => {
    const { user, location } = renderApp(`/experience/${jobId}`);
    const role = await screen.findByLabelText('Role');
    expect(role).toHaveValue('Software Developer');
    await user.clear(role);
    await user.type(role, 'Senior Software Developer');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    await screen.findByText('Saved.');
    expect(location().pathname).toBe(`/experience/${jobId}`);
    expect(callsTo('PATCH', `/work-experience/${jobId}`)[0]?.body).toMatchObject({
      jobTitle: 'Senior Software Developer',
      endDate: null,
    });
  });

  it('deletes after confirming', async () => {
    const { user, location } = renderApp(`/experience/${jobId}`);
    await screen.findByLabelText('Role');
    await user.click(screen.getByRole('button', { name: 'Delete' }));
    const dialog = within(await screen.findByRole('alertdialog', { name: 'Delete this entry?' }));
    await user.click(dialog.getByRole('button', { name: 'Delete' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Experience' }),
    ).toBeInTheDocument();
    expect(location().pathname).toBe('/experience');
    expect(callsTo('DELETE', `/work-experience/${jobId}`)).toHaveLength(1);
    await waitFor(() =>
      expect(screen.queryByRole('link', { name: 'Software Developer' })).not.toBeInTheDocument(),
    );
  });

  it('says so when the entry no longer exists', async () => {
    renderApp('/experience/00000000-0000-4000-8000-000000000999');
    expect(await screen.findByText(/This entry doesn't exist any more/)).toBeInTheDocument();
  });
});
