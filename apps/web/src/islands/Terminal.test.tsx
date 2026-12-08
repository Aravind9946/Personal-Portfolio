// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { Terminal } from './Terminal';

const commands = [
  { id: 'a', commandText: 'whoami', outputLines: ['Aravind — software developer'] },
  { id: 'b', commandText: 'ls stack', outputLines: ['node', 'postgres'] },
];

describe('Terminal', () => {
  it('prints the first command, then the one picked', async () => {
    const user = userEvent.setup();
    render(<Terminal title="aravind@portfolio: ~ (click a command)" commands={commands} />);
    expect(screen.getByText('Aravind — software developer')).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'whoami' })).toBeChecked();

    await user.click(screen.getByRole('radio', { name: 'ls stack' }));
    expect(screen.getByText('postgres')).toBeInTheDocument();
    expect(screen.queryByText('Aravind — software developer')).not.toBeInTheDocument();
  });

  it('moves between commands with the arrow keys', async () => {
    const user = userEvent.setup();
    render(<Terminal title="t" commands={commands} firstCommandId="b" />);
    expect(screen.getByRole('radio', { name: 'ls stack' })).toBeChecked();
    screen.getByRole('radio', { name: 'ls stack' }).focus();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('radio', { name: 'whoami' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'whoami' })).toHaveFocus();
  });
});
