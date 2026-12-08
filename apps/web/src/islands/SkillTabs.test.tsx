// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { fixtureContent } from '../lib/content';
import { SkillTabs } from './SkillTabs';

const groups = fixtureContent().views.developer.skills.skillGroups;

describe('SkillTabs', () => {
  it('shows the first group with its cards and chips', () => {
    render(<SkillTabs groups={groups} label="Skill groups" />);
    expect(screen.getByRole('tab', { name: 'Backend' })).toHaveAttribute('aria-selected', 'true');
    const panel = screen.getByRole('tabpanel', { name: 'Backend' });
    expect(panel).toHaveTextContent('Where I want to go deepest');
    expect(screen.getByRole('heading', { name: 'Node.js' })).toBeInTheDocument();
    expect(screen.getByText('REST APIs')).toBeInTheDocument();
  });

  it('follows the ARIA tabs keys', async () => {
    const user = userEvent.setup();
    render(<SkillTabs groups={groups} label="Skill groups" />);
    await user.click(screen.getByRole('tab', { name: 'Databases' }));
    expect(screen.getByRole('tabpanel', { name: 'Databases' })).toHaveTextContent('PostgreSQL');
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'DevOps' })).toHaveFocus();
    await user.keyboard('{End}');
    expect(screen.getByRole('tab', { name: 'AI tools' })).toHaveAttribute('aria-selected', 'true');
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'Backend' })).toHaveAttribute('aria-selected', 'true');
  });
});
