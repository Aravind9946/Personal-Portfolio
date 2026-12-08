import { screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { callsTo } from '../test/calls';
import { renderApp } from '../test/render-app';
import { addMessage, fakeApi } from '../test/server';

beforeEach(() => {
  fakeApi.signedIn = true;
});

async function openInbox() {
  const view = renderApp('/messages');
  await screen.findByRole('heading', { level: 1, name: 'Messages' });
  return view;
}

describe('Messages inbox', () => {
  it('lists messages with reason, side and status', async () => {
    addMessage();
    addMessage({
      senderName: 'Studio Nova',
      reasonForContact: 'freelance_project',
      interestedIn: 'creator',
      readStatus: 'read',
      receivedAt: '2026-11-20T10:00:00.000Z',
    });
    await openInbox();
    const table = await screen.findByRole('table');
    const rows = within(table).getAllByRole('row').slice(1);
    expect(rows.map((row) => within(row).getByRole('button').textContent)).toEqual([
      'New: Priya',
      'Studio Nova',
    ]);
    expect(within(rows[0]!).getByText('Job opportunity')).toBeInTheDocument();
    expect(within(rows[1]!).getByText('Creative / Media')).toBeInTheDocument();
    expect(within(rows[1]!).getByText('Read')).toBeInTheDocument();
    expect(screen.getByText('1 new message.')).toBeInTheDocument();
  });

  it('filters by status and says when a filter is empty', async () => {
    addMessage();
    const { user } = await openInbox();
    await screen.findByRole('button', { name: 'New: Priya' });
    await user.click(screen.getByRole('radio', { name: 'Archived' }));
    expect(await screen.findByText('Nothing archived.')).toBeInTheDocument();
    expect(callsTo('GET', '/contact-form-messages').at(-1)).toBeDefined();
  });

  it('says so when there are no messages', async () => {
    await openInbox();
    expect(await screen.findByText('No messages yet.')).toBeInTheDocument();
  });

  it('loads older messages page by page', async () => {
    for (let n = 0; n < 22; n += 1) {
      addMessage({
        senderName: `Sender ${n}`,
        receivedAt: `2026-11-${String(n + 1).padStart(2, '0')}T08:00:00.000Z`,
      });
    }
    const { user } = await openInbox();
    await screen.findByRole('button', { name: /Sender 21/ });
    expect(screen.queryByRole('button', { name: /Sender 0$/ })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Load more' }));
    expect(await screen.findByRole('button', { name: /Sender 0$/ })).toBeInTheDocument();
  });
});

describe('Message drawer', () => {
  it('opens a new message, marks it read and updates the badge', async () => {
    const message = addMessage();
    const { user } = await openInbox();
    expect(await screen.findByLabelText('1 new messages')).toBeInTheDocument();
    await user.click(await screen.findByRole('button', { name: 'New: Priya' }));

    const drawer = within(await screen.findByRole('dialog', { name: 'Message' }));
    expect(drawer.getByText(/We are hiring a Node.js developer/)).toBeInTheDocument();
    expect(drawer.getByText('Firefox on Windows')).toBeInTheDocument();
    expect(drawer.getByRole('link', { name: 'Reply by email' })).toHaveAttribute(
      'href',
      'mailto:priya@example.com?subject=Re%3A%20Job%20opportunity',
    );
    await waitFor(() =>
      expect(callsTo('PATCH', `/contact-form-messages/${message.id}`)[0]?.body).toEqual({
        readStatus: 'read',
      }),
    );
    expect(await drawer.findByRole('button', { name: 'Mark as unread' })).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByLabelText('1 new messages')).not.toBeInTheDocument());
  });

  it('archives and moves back to the inbox', async () => {
    const message = addMessage({ readStatus: 'read' });
    const { user } = await openInbox();
    await user.click(await screen.findByRole('button', { name: 'Priya' }));
    const drawer = within(await screen.findByRole('dialog', { name: 'Message' }));
    expect(callsTo('PATCH', `/contact-form-messages/${message.id}`)).toHaveLength(0);

    await user.click(drawer.getByRole('button', { name: 'Archive' }));
    expect(await screen.findByText('Archived.')).toBeInTheDocument();
    await user.click(drawer.getByRole('button', { name: 'Move to inbox' }));
    expect(await screen.findByText('Moved to the inbox.')).toBeInTheDocument();
    expect(callsTo('PATCH', `/contact-form-messages/${message.id}`).map((c) => c.body)).toEqual([
      { readStatus: 'archived' },
      { readStatus: 'read' },
    ]);
  });

  it('deletes after confirming', async () => {
    const message = addMessage({ readStatus: 'read' });
    const { user } = await openInbox();
    await user.click(await screen.findByRole('button', { name: 'Priya' }));
    const drawer = within(await screen.findByRole('dialog', { name: 'Message' }));
    await user.click(drawer.getByRole('button', { name: 'Delete' }));
    const confirm = within(
      await screen.findByRole('alertdialog', { name: 'Delete this message?' }),
    );
    await user.click(confirm.getByRole('button', { name: 'Delete' }));

    expect(await screen.findByText('No messages yet.')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(callsTo('DELETE', `/contact-form-messages/${message.id}`)).toHaveLength(1);
  });
});
