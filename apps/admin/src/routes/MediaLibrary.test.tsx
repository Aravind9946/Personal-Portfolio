import { screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { callsTo } from '../test/calls';
import { renderApp } from '../test/render-app';
import { addReadyFile, fakeApi } from '../test/server';

beforeEach(() => {
  fakeApi.signedIn = true;
});

async function openPage() {
  const view = renderApp('/media-library');
  await screen.findByRole('heading', { level: 1, name: 'Media library' });
  return { ...view, files: within(screen.getByRole('list', { name: 'Files' })) };
}

describe('Media library page', () => {
  it('filters by type and searches by name', async () => {
    addReadyFile('portrait.png');
    addReadyFile('reel.mp4', 'video');
    addReadyFile('cover-song.mp3', 'audio');
    const { user, files } = await openPage();
    expect(await files.findByRole('button', { name: 'Details of reel.mp4' })).toBeInTheDocument();

    await user.click(screen.getByRole('radio', { name: 'Audio' }));
    await waitFor(() =>
      expect(files.queryByRole('button', { name: 'Details of reel.mp4' })).not.toBeInTheDocument(),
    );
    expect(files.getByRole('button', { name: 'Details of cover-song.mp3' })).toBeInTheDocument();

    await user.click(screen.getByRole('radio', { name: 'All' }));
    await user.type(screen.getByLabelText('Search by file name'), 'PORT');
    await waitFor(() =>
      expect(
        files.getAllByRole('button', { name: /^Details of/ }).map((b) => b.textContent),
      ).toEqual([expect.stringContaining('portrait.png')]),
    );
    await user.clear(screen.getByLabelText('Search by file name'));
    await user.type(screen.getByLabelText('Search by file name'), 'nothing');
    expect(await screen.findByText('No files match “nothing”.')).toBeInTheDocument();
  });

  it('loads more files page by page', async () => {
    for (let n = 1; n <= 32; n += 1) addReadyFile(`photo-${n}.png`);
    const { user, files } = await openPage();
    await files.findByRole('button', { name: 'Details of photo-32.png' });
    expect(files.getAllByRole('button', { name: /^Details of/ })).toHaveLength(30);

    await user.click(screen.getByRole('button', { name: 'Load more' }));
    expect(
      await files.findByRole('button', { name: 'Details of photo-1.png' }),
    ).toBeInTheDocument();
    expect(files.getAllByRole('button', { name: /^Details of/ })).toHaveLength(32);
    expect(screen.queryByRole('button', { name: 'Load more' })).not.toBeInTheDocument();
  });

  it('shows a file and saves its alt text', async () => {
    const photo = addReadyFile('portrait.png');
    const { user, files } = await openPage();
    await user.click(await files.findByRole('button', { name: 'Details of portrait.png' }));

    const dialog = within(await screen.findByRole('dialog', { name: 'File details' }));
    expect(dialog.getByText('1200 × 800 px')).toBeInTheDocument();
    expect(dialog.getByText('2 KB')).toBeInTheDocument();
    await user.type(dialog.getByLabelText('Alt text'), 'Aravind smiling');
    await user.click(dialog.getByRole('button', { name: 'Save alt text' }));

    await screen.findByText('Saved.');
    expect(callsTo('PATCH', `/uploaded-files/${photo.id}`)[0]?.body).toEqual({
      altText: 'Aravind smiling',
    });
  });

  it('says where a file is used instead of deleting it', async () => {
    const photo = addReadyFile('portrait.png');
    fakeApi.content.fileUsage[photo.id] = ['My profile: photo'];
    const { user, files } = await openPage();
    await user.click(await files.findByRole('button', { name: 'Details of portrait.png' }));
    const dialog = within(await screen.findByRole('dialog', { name: 'File details' }));
    await user.click(dialog.getByRole('button', { name: 'Delete file' }));
    await user.click(
      within(await screen.findByRole('alertdialog', { name: 'Delete this file?' })).getByRole(
        'button',
        {
          name: 'Delete',
        },
      ),
    );

    expect(await dialog.findByText('My profile: photo')).toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: 'File details' })).toBeInTheDocument();
  });

  it('deletes a file nothing uses', async () => {
    addReadyFile('old.png');
    const { user, files } = await openPage();
    await user.click(await files.findByRole('button', { name: 'Details of old.png' }));
    const dialog = within(await screen.findByRole('dialog', { name: 'File details' }));
    await user.click(dialog.getByRole('button', { name: 'Delete file' }));
    await user.click(
      within(await screen.findByRole('alertdialog', { name: 'Delete this file?' })).getByRole(
        'button',
        {
          name: 'Delete',
        },
      ),
    );

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await waitFor(() =>
      expect(files.queryByRole('button', { name: 'Details of old.png' })).not.toBeInTheDocument(),
    );
    expect(screen.getByText('No files yet. Drop some above.')).toBeInTheDocument();
  });

  it('uploads dropped or browsed files', async () => {
    const { user, files } = await openPage();
    const png = new File([new Uint8Array([137, 80, 78, 71])], 'new.png', { type: 'image/png' });
    await user.upload(screen.getByLabelText('Upload files'), png);
    expect(await files.findByRole('button', { name: 'Details of new.png' })).toBeInTheDocument();
  });
});
