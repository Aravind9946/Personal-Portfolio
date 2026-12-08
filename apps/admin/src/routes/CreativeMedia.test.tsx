import { screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { callsTo } from '../test/calls';
import { renderApp } from '../test/render-app';
import { addReadyFile, fakeApi } from '../test/server';

const oldCoverId = '00000000-0000-4000-8000-000000000050';

beforeEach(() => {
  fakeApi.signedIn = true;
});

async function openPage() {
  const view = renderApp('/creative-and-media');
  await screen.findByRole('heading', { level: 1, name: 'Creative & media' });
  const works = within(await screen.findByRole('region', { name: 'Works' }));
  await works.findByRole('button', { name: 'Edit Old cover' });
  return { ...view, works };
}

describe('Works', () => {
  it('moves "Now singing" to a newly added song', async () => {
    const { user, works } = await openPage();
    expect(works.getByText('♪ Now singing')).toBeInTheDocument();

    await user.click(works.getByRole('button', { name: 'Add work' }));
    const draft = within(works.getByRole('form', { name: 'New work' }));
    expect(draft.queryByLabelText('Play in the “Now singing” card')).not.toBeInTheDocument();
    await user.selectOptions(draft.getByLabelText('Type'), 'Song');
    await user.type(draft.getByLabelText('Title'), 'New cover');
    await user.click(draft.getByLabelText('Play in the “Now singing” card'));
    await user.click(draft.getByRole('button', { name: 'Add' }));

    expect(await works.findByRole('button', { name: 'Edit New cover' })).toBeInTheDocument();
    await waitFor(() => expect(works.getAllByText('♪ Now singing')).toHaveLength(1));
    expect(callsTo('POST', '/creative-works')[0]?.body).toMatchObject({
      workType: 'song',
      title: 'New cover',
      isNowSinging: true,
      audioFileId: null,
    });
  });

  it('checks the placeholder colours', async () => {
    const { user, works } = await openPage();
    await user.click(works.getByRole('button', { name: 'Edit Old cover' }));
    const form = within(works.getByRole('form', { name: 'Work Old cover' }));
    await user.type(form.getByLabelText('Placeholder colour (from)'), '#12');
    await user.click(form.getByRole('button', { name: 'Save' }));

    expect(await form.findByText('Use a colour like #7839E8.')).toBeInTheDocument();
    expect(callsTo('PATCH', `/creative-works/${oldCoverId}`)).toHaveLength(0);
  });

  it('picks a thumbnail from the media library', async () => {
    const still = addReadyFile('still.png');
    addReadyFile('clip.mp4', 'video');
    const { user, works } = await openPage();
    await user.click(works.getByRole('button', { name: 'Edit Old cover' }));
    const form = within(works.getByRole('form', { name: 'Work Old cover' }));
    const thumbnail = within(form.getByRole('group', { name: 'Thumbnail' }));
    await user.click(thumbnail.getByRole('button', { name: 'Choose from library' }));

    const dialog = within(await screen.findByRole('dialog', { name: 'Choose thumbnail' }));
    await user.click(await dialog.findByRole('button', { name: 'Choose still.png' }));
    expect(dialog.queryByRole('button', { name: 'Choose clip.mp4' })).not.toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    expect(await thumbnail.findByRole('img')).toHaveAttribute('src', still.url);
    await user.click(form.getByRole('button', { name: 'Save' }));
    await screen.findByText('Saved.');
    expect(callsTo('PATCH', `/creative-works/${oldCoverId}`)[0]?.body).toMatchObject({
      thumbnailImageId: still.id,
    });
  });
});

describe('Before / after', () => {
  it('saves the compare card', async () => {
    const { user } = await openPage();
    const form = within(screen.getByRole('form', { name: 'Before / after' }));
    await user.type(form.getByLabelText('Heading'), 'Real footage → cinematic AI + VFX');
    await user.type(form.getByLabelText('Before caption'), 'Raw footage');
    await user.click(form.getByRole('button', { name: 'Save changes' }));

    await screen.findByText('Saved.');
    expect(callsTo('PUT', '/before-after-showcase')[0]?.body).toMatchObject({
      mainHeading: 'Real footage → cinematic AI + VFX',
      beforeCaption: 'Raw footage',
      beforeImageId: null,
    });
  });
});
