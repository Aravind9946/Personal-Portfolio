import { screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { renderApp } from '../test/render-app';
import { fakeApi, server } from '../test/server';

async function fillAndSubmit(user: ReturnType<typeof renderApp>['user']) {
  await user.type(await screen.findByLabelText('Email'), 'admin@example.com');
  // A made-up value for the form only; the API is faked.
  await user.type(screen.getByLabelText('Password'), 'not-a-real-password');
  await user.click(screen.getByRole('button', { name: 'Sign in' }));
}

describe('sign in', () => {
  it('sends visitors to sign-in and remembers where they were going', async () => {
    const { location } = renderApp('/experience');
    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
    expect(location().pathname).toBe('/sign-in');
    expect(location().search).toBe('?next=%2Fexperience');
    expect(screen.queryByText('Forgot password?')).not.toBeInTheDocument();
  });

  it('checks the fields before sending anything', async () => {
    const { user } = renderApp('/sign-in');
    await user.click(await screen.findByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText('Enter your email address.')).toBeInTheDocument();
    expect(screen.getByText('Enter your password.')).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true');
  });

  it('shows the wrong-password message from the API', async () => {
    server.use(
      http.post('*/api/auth/sign-in/email', () =>
        HttpResponse.json(
          { code: 'INVALID_EMAIL_OR_PASSWORD', message: 'Invalid email or password' },
          { status: 401 },
        ),
      ),
    );
    const { user, location } = renderApp('/sign-in');
    await fillAndSubmit(user);
    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
    expect(location().pathname).toBe('/sign-in');
  });

  it('shows the rate-limit message', async () => {
    server.use(
      http.post('*/api/auth/sign-in/email', () =>
        HttpResponse.json(
          {
            error: {
              code: 'TOO_MANY_REQUESTS',
              message: 'Too many sign-in attempts. Try again in 15 minutes.',
            },
          },
          { status: 429 },
        ),
      ),
    );
    const { user } = renderApp('/sign-in');
    await fillAndSubmit(user);
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Too many sign-in attempts. Try again in 15 minutes.',
    );
  });

  it('shows a general message when the API cannot be reached', async () => {
    server.use(http.post('*/api/auth/sign-in/email', () => HttpResponse.error()));
    const { user } = renderApp('/sign-in');
    await fillAndSubmit(user);
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Something went wrong. Please try again.',
    );
  });

  it('signs in, sends "Keep me signed in", and continues to the page asked for', async () => {
    let sentBody: unknown;
    server.use(
      http.post('*/api/auth/sign-in/email', async ({ request }) => {
        sentBody = await request.json();
        fakeApi.signedIn = true;
        return HttpResponse.json({ redirect: false, token: 't', user: fakeApi.admin });
      }),
    );
    const { user, location } = renderApp('/sign-in?next=%2Fexperience');
    await user.click(await screen.findByLabelText('Keep me signed in'));
    await fillAndSubmit(user);
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Experience' }),
    ).toBeInTheDocument();
    expect(location().pathname).toBe('/experience');
    expect(sentBody).toMatchObject({ email: 'admin@example.com', rememberMe: true });
  });

  it('never follows a next link to another site', async () => {
    fakeApi.signedIn = true;
    const { location } = renderApp('/sign-in?next=%2F%2Fevil.example');
    await waitFor(() => expect(location().pathname).toBe('/'));
  });
});
