import { screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { callsTo } from '../test/calls';
import { renderApp } from '../test/render-app';
import { fakeApi } from '../test/server';

beforeEach(() => {
  fakeApi.signedIn = true;
});

async function newProject() {
  const view = renderApp('/projects');
  const card = within(await screen.findByRole('region', { name: 'Developer projects' }));
  await card.findByText('No projects yet.');
  await view.user.click(card.getByRole('button', { name: 'Add project' }));
  return { ...view, card, draft: within(card.getByRole('form', { name: 'New project' })) };
}

describe('Projects', () => {
  it('fills the page address from the title until it is edited', async () => {
    const { user, draft } = await newProject();
    await user.type(draft.getByLabelText('Title'), 'My API Project');
    expect(draft.getByLabelText('Page address')).toHaveValue('my-api-project');

    await user.clear(draft.getByLabelText('Page address'));
    await user.type(draft.getByLabelText('Page address'), 'api');
    await user.type(draft.getByLabelText('Title'), ' v2');
    expect(draft.getByLabelText('Page address')).toHaveValue('api');
  });

  it('checks the title, address and links', async () => {
    const { user, draft } = await newProject();
    await user.type(draft.getByLabelText('Page address'), 'Not OK');
    await user.type(draft.getByLabelText('Source code link'), 'github.com/x');
    await user.click(draft.getByRole('button', { name: 'Add' }));

    expect(await draft.findByText('Title is required.')).toBeInTheDocument();
    expect(draft.getByText('Use lowercase letters, numbers and dashes.')).toBeInTheDocument();
    expect(draft.getByLabelText('Source code link')).toHaveAttribute('aria-invalid', 'true');
    expect(callsTo('POST', '/dev-projects')).toHaveLength(0);
  });

  it('adds a project and shows it in the list', async () => {
    const { user, card, draft } = await newProject();
    await user.type(draft.getByLabelText('Title'), 'Portfolio API');
    await user.type(draft.getByLabelText('Summary'), 'The API behind this site.');
    await user.click(draft.getByRole('button', { name: 'Add technology' }));
    await user.type(draft.getByLabelText('Technology 1'), 'Express');
    await user.type(draft.getByLabelText('Live demo link'), 'https://example.com');
    await user.selectOptions(draft.getByLabelText('Status'), 'Live');
    await user.click(draft.getByLabelText('Featured'));
    await user.click(draft.getByRole('button', { name: 'Add' }));

    expect(await card.findByRole('button', { name: 'Edit Portfolio API' })).toBeInTheDocument();
    expect(card.getByText('Featured')).toBeInTheDocument();
    expect(callsTo('POST', '/dev-projects')[0]?.body).toEqual({
      projectTitle: 'Portfolio API',
      urlName: 'portfolio-api',
      shortSummary: 'The API behind this site.',
      fullDetails: '',
      technologiesUsed: ['Express'],
      sourceCodeUrl: '',
      liveDemoUrl: 'https://example.com',
      coverImageId: null,
      isFeatured: true,
      publishStatus: 'live',
    });
  });
});
