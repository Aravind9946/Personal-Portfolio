import { screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { callsTo } from '../test/calls';
import { renderApp } from '../test/render-app';
import { fakeApi } from '../test/server';

const nodeId = '00000000-0000-4000-8000-000000000001';
const backendId = '00000000-0000-4000-8000-000000000040';

beforeEach(() => {
  fakeApi.signedIn = true;
});

async function openPage(path = '/skills') {
  const view = renderApp(path);
  await screen.findByRole('heading', { level: 1, name: 'Skills' });
  return view;
}

describe('Skills page', () => {
  it('lists the groups and skills of the side picked', async () => {
    const { user } = await openPage();
    const groups = within(await screen.findByRole('region', { name: 'Groups' }));
    expect(await groups.findByRole('form', { name: 'Group Backend' })).toBeInTheDocument();
    const skills = within(screen.getByRole('region', { name: 'Skills' }));
    expect(await skills.findByRole('button', { name: 'Edit Node.js' })).toBeInTheDocument();

    await user.click(screen.getByRole('radio', { name: '✦ Creator' }));
    expect(
      await screen.findByRole('form', { name: 'Creative toolkit section' }),
    ).toBeInTheDocument();
    const creatorSkills = within(screen.getByRole('region', { name: 'Skills' }));
    expect(await creatorSkills.findByText('Nothing here yet.')).toBeInTheDocument();
  });

  it('adds a skill to a group, a moving row and the cards', async () => {
    const { user } = await openPage();
    const skills = within(await screen.findByRole('region', { name: 'Skills' }));
    await skills.findByRole('button', { name: 'Edit Node.js' });
    await user.click(skills.getByRole('button', { name: 'Add skill' }));

    const draft = within(skills.getByRole('form', { name: 'New skill' }));
    await user.click(draft.getByRole('button', { name: 'Add' }));
    expect(await draft.findByText('Skill is required.')).toBeInTheDocument();

    await user.type(draft.getByLabelText('Name'), 'Bun.js');
    await waitFor(() =>
      expect(
        within(draft.getByLabelText('Group')).getByRole('option', { name: 'Backend' }),
      ).toBeInTheDocument(),
    );
    await user.selectOptions(draft.getByLabelText('Group'), 'Backend');
    await user.selectOptions(draft.getByLabelText('Moving row'), 'Row 2 (moves right)');
    await user.type(draft.getByLabelText('Card text'), 'A fast runtime.');
    await user.click(draft.getByLabelText('Show as a card under its group'));
    await user.click(draft.getByRole('button', { name: 'Add' }));

    expect(await skills.findByRole('button', { name: 'Edit Bun.js' })).toBeInTheDocument();
    expect(callsTo('POST', '/skills')[0]?.body).toEqual({
      view: 'developer',
      skillName: 'Bun.js',
      description: 'A fast runtime.',
      skillGroupId: backendId,
      scrollingRow: 2,
      showAsCard: true,
      chipColour: 'normal',
    });
    expect(skills.getByText(/Backend · Row 2 · Card/)).toBeInTheDocument();
  });

  it('opens a skill to edit it', async () => {
    const { user } = await openPage();
    const edit = await screen.findByRole('button', { name: 'Edit Node.js' });
    expect(edit).toHaveAttribute('aria-expanded', 'false');
    await user.click(edit);
    expect(edit).toHaveAttribute('aria-expanded', 'true');

    const form = within(screen.getByRole('form', { name: 'Skill Node.js' }));
    await user.selectOptions(form.getByLabelText('Chip colour'), 'Tinted');
    await user.selectOptions(form.getByLabelText('Moving row'), 'Not in the moving rows');
    await user.click(form.getByRole('button', { name: 'Save' }));

    await screen.findByText('Saved.');
    expect(callsTo('PATCH', `/skills/${nodeId}`)[0]?.body).toMatchObject({
      chipColour: 'tinted',
      scrollingRow: null,
    });
  });

  it('adds a group tab for the side picked', async () => {
    const { user } = await openPage('/skills?view=creator');
    const groups = within(await screen.findByRole('region', { name: 'Groups' }));
    await user.click(await groups.findByRole('button', { name: 'Add group' }));
    const draft = within(groups.getByRole('form', { name: 'New group' }));
    await user.type(draft.getByLabelText('Tab name'), 'Voice & music');
    await user.click(draft.getByRole('button', { name: 'Add' }));

    expect(await groups.findByRole('form', { name: 'Group Voice & music' })).toBeInTheDocument();
    expect(callsTo('POST', '/skill-groups')[0]?.body).toEqual({
      view: 'creator',
      groupName: 'Voice & music',
      introText: '',
    });
  });
});
