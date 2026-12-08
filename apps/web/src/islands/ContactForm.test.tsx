// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ContactForm } from './ContactForm';

const placeholders = {
  developer: 'Tell me about the role, the stack and your team…',
  creator: 'Tell me about the creative role and your team…',
};

function setup(response: () => Promise<Response>) {
  const fetchMock = vi.fn((_url: string, _init?: RequestInit) => response());
  vi.stubGlobal('fetch', fetchMock);
  const user = userEvent.setup();
  render(
    <ContactForm apiUrl="http://api.test/" defaultSide="developer" placeholders={placeholders} />,
  );
  return { user, fetchMock };
}

async function fillIn(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText('Name'), 'Test Visitor');
  await user.type(screen.getByLabelText('Email'), 'visitor@example.test');
  await user.type(screen.getByLabelText('Message'), 'Hello, I have a role for you.');
}

const json = (status: number, body: unknown) =>
  Promise.resolve(
    new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } }),
  );

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('ContactForm', () => {
  it('starts on Job opportunity and the current side, and follows the chips', async () => {
    const { user } = setup(() => json(201, { ok: true }));
    expect(screen.getByRole('radio', { name: 'Job opportunity' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Development / Tech' })).toBeChecked();
    expect(screen.getByLabelText('Message')).toHaveAttribute('placeholder', placeholders.developer);

    await user.click(screen.getByRole('radio', { name: 'Collaboration' }));
    await user.click(screen.getByRole('radio', { name: 'Creative / Media' }));
    expect(screen.getByRole('button', { name: 'Send · Collaboration →' })).toBeInTheDocument();
    expect(screen.getByLabelText('Message')).toHaveAttribute('placeholder', placeholders.creator);
  });

  it('checks the fields with the shared rules before sending', async () => {
    const { user, fetchMock } = setup(() => json(201, { ok: true }));
    await user.click(screen.getByRole('button', { name: /^Send/ }));
    expect(await screen.findByText('Please enter your name.')).toBeInTheDocument();
    expect(screen.getByText('Please enter a valid email address.')).toBeInTheDocument();
    expect(screen.getByText('Please write at least 10 characters.')).toBeInTheDocument();
    expect(screen.getByLabelText('Name')).toHaveAttribute('aria-invalid', 'true');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('posts to the API and shows the thank-you message', async () => {
    const { user, fetchMock } = setup(() => json(201, { ok: true }));
    await fillIn(user);
    await user.click(screen.getByRole('button', { name: 'Send · Job opportunity →' }));

    expect(await screen.findByText('Thanks, your message is on its way.')).toBeInTheDocument();
    expect(screen.getByText("I'll reply to visitor@example.test soon.")).toBeInTheDocument();
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe('http://api.test/api/public/contact');
    expect(JSON.parse(String(init?.body))).toEqual({
      senderName: 'Test Visitor',
      senderEmail: 'visitor@example.test',
      reasonForContact: 'job_opportunity',
      interestedIn: 'developer',
      messageText: 'Hello, I have a role for you.',
      website: '',
    });

    await user.click(screen.getByRole('button', { name: 'Send another message' }));
    expect(screen.getByLabelText('Name')).toHaveValue('');
  });

  it('shows the server’s message and field errors', async () => {
    const { user } = setup(() =>
      json(429, {
        error: {
          code: 'TOO_MANY_REQUESTS',
          message: 'Too many messages from you. Please try again later.',
          fields: { senderEmail: 'That address looks wrong.' },
        },
      }),
    );
    await fillIn(user);
    await user.click(screen.getByRole('button', { name: /^Send/ }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Too many messages from you. Please try again later.',
    );
    expect(screen.getByText('That address looks wrong.')).toBeInTheDocument();
  });

  it('falls back to a general message when the API can’t be reached', async () => {
    const { user } = setup(() => Promise.reject(new TypeError('Failed to fetch')));
    await fillIn(user);
    await user.click(screen.getByRole('button', { name: /^Send/ }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      "Couldn't send your message. Please try again, or email me directly.",
    );
  });
});
